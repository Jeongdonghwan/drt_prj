"""도로시펫 분양·가맹 문의 → 문자 중계 (부산본점·대구점·가맹 사이트 공용, 표준 라이브러리만).

사이트는 172.237.20.244 에 있고, 알리고 발송 IP 로 등록된 곳은 211.45.175.195 라 이 프로그램은 211 에서 돈다.
172 의 nginx 가 두 사이트의 POST /api/inquiry 를 211:PORT 로 넘긴다(Host·X-Real-IP 붙여서). Host 로 매장을 가른다.
ALLOW_FROM(기본 172.237.20.244) 이 아닌 곳에서 온 요청은 거절한다.
문자: 매장마다 알리고 계정이 따로다. SMS_FROM(등록된 발신번호) → SMS_TO(기본 = SMS_FROM) 로 "문의 들어왔다" 알림.
설정은 /etc/dorothypet-inquiry.env (systemd EnvironmentFile). 부산본점은 이름 그대로, 대구점은 끝에 _DAEGU:
  SMS_KEY  SMS_USER  SMS_FROM  SMS_TO        (부산본점, SMS_TO 는 쉼표로 여러 번호 가능 — 알리고 receiver)
  SMS_KEY_DAEGU  SMS_USER_DAEGU  SMS_FROM_DAEGU  SMS_TO_DAEGU   (대구점)
  PORT=8311  HOST=0.0.0.0  ALLOW_FROM=172.237.20.244  LOG=/var/log/dorothypet-inquiry.log
알리고 관리 화면에 211.45.175.195 가 발송 IP 로 등록돼 있어야 보내진다.
그 매장의 SMS_KEY 가 비어 있으면 보내지 않고 LOG 파일에만 남긴다.
자체 점검: python3 inquiry.py --test
"""
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

STORES = {  # 주소: (이름, 설정 끝말, 문의 종류). 가맹 사이트는 부산본점 번호·계정
    'dorothypets.co.kr': ('부산본점', '', '분양문의'),
    'dorothypetdaegu.co.kr': ('대구점', '_DAEGU', '분양문의'),
    'dorothypetfc.co.kr': ('가맹', '', '가맹문의'),
}
MAX_BYTES = 500
PER_IP = 3          # IP 하나당 10분에 3건
WINDOW = 600
_hits = {}          # ponytail: 메모리 카운터 — 재시작하면 초기화, 스팸이 심해지면 nginx limit_req 로


def nbytes(s):
    return sum(2 if ord(c) > 127 else 1 for c in s)


def store_of(host):
    host = (host or '').split(':')[0].lower()
    for pre in ('www.', 'blog.'):  # 블로그 서브도메인(blog.<도메인>)도 같은 매장
        host = host[len(pre):] if host.startswith(pre) else host
    return STORES.get(host, ('', '', '문의'))


def check(body):
    """입력 검사. 문제 있으면 오류 문구, 없으면 None."""
    msg = str(body.get('message', '')).strip()
    phone = re.sub(r'\D', '', str(body.get('phone', '')))
    if not msg:
        return '문의 내용 없음'
    if nbytes(msg) > MAX_BYTES:
        return '문의 내용이 너무 김'
    if not re.fullmatch(r'01[016789]\d{7,8}', phone):
        return '휴대폰 번호 형식'
    return None


def build_text(store, body, kind='분양문의', src='홈페이지'):
    phone = re.sub(r'\D', '', str(body['phone']))
    phone = f'{phone[:3]}-{phone[3:-4]}-{phone[-4:]}'
    name = f'도로시펫 {store}' if store else '도로시펫'
    return f"[{name} {src} {kind}]\n연락처 {phone}\n{str(body['message']).strip()}"


def send_sms(text, sfx=''):
    """알리고 문자 발송(sfx = 매장 설정 끝말). 성공하면 True, 실패하면 알리고 오류 문구로 예외."""
    env = os.environ
    if not env.get('SMS_KEY' + sfx):
        return True  # 그 매장 키 없음: 로그만 (log() 가 남김)
    sender = env['SMS_FROM' + sfx]
    form = {
        'key': env['SMS_KEY' + sfx], 'user_id': env['SMS_USER' + sfx], 'sender': sender,
        'receiver': env.get('SMS_TO' + sfx) or sender, 'msg': text,
        'msg_type': 'SMS' if nbytes(text) <= 90 else 'LMS',
    }
    if form['msg_type'] == 'LMS':
        form['title'] = '홈페이지 문의'
    req = urllib.request.Request('https://apis.aligo.in/send/', urllib.parse.urlencode(form).encode())
    with urllib.request.urlopen(req, timeout=10) as r:
        res = json.loads(r.read().decode('utf-8'))
    if str(res.get('result_code')) != '1':
        raise RuntimeError(f"알리고 {res.get('result_code')} {res.get('message')}")
    return True


def log(line):
    path = os.environ.get('LOG', '/var/log/dorothypet-inquiry.log')
    with open(path, 'a', encoding='utf-8') as f:
        f.write(time.strftime('%Y-%m-%d %H:%M:%S ') + line.replace('\n', ' | ') + '\n')


def limited(ip, now=None):
    now = now or time.time()
    recent = [t for t in _hits.get(ip, []) if now - t < WINDOW]
    if len(recent) >= PER_IP:
        _hits[ip] = recent
        return True
    _hits[ip] = recent + [now]
    return False


class H(BaseHTTPRequestHandler):
    def _out(self, code, obj):
        data = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        allow = os.environ.get('ALLOW_FROM', '172.237.20.244').split(',')
        if self.client_address[0] not in allow + ['127.0.0.1']:
            return self._out(403, {'ok': False})
        if self.path.split('?')[0] != '/api/inquiry':
            return self._out(404, {'ok': False})
        try:
            n = int(self.headers.get('Content-Length') or 0)
            body = json.loads(self.rfile.read(min(n, 8192)) or b'{}')
        except (ValueError, json.JSONDecodeError):
            return self._out(400, {'ok': False, 'error': '형식'})
        if body.get('website'):  # 봇이 채우는 숨은 칸
            return self._out(200, {'ok': True})
        err = check(body)
        if err:
            return self._out(400, {'ok': False, 'error': err})
        ip = (self.headers.get('X-Real-IP') or self.client_address[0]).strip()
        if limited(ip):
            return self._out(429, {'ok': False, 'error': '잠시 뒤에'})
        store, sfx, kind = store_of(self.headers.get('Host'))
        src = '블로그' if (self.headers.get('Host') or '').lower().startswith('blog.') else '홈페이지'
        text = build_text(store, body, kind, src)
        try:
            ok = send_sms(text, sfx)
        except Exception as e:  # 문자 실패해도 문의는 로그에 남긴다
            ok = False
            text += f' [전송 실패: {e}]'
        log(f'{ip} {text}')
        return self._out(200 if ok else 502, {'ok': ok})

    def log_message(self, *a):
        pass


def _test():
    assert store_of('www.dorothypetdaegu.co.kr') == ('대구점', '_DAEGU', '분양문의')
    assert build_text('가맹', {'message': 'a', 'phone': '01012345678'}, '가맹문의').startswith('[도로시펫 가맹 홈페이지 가맹문의]')
    assert store_of('blog.dorothypetfc.co.kr') == ('가맹', '', '가맹문의') and store_of('blog.dorothypets.co.kr')[0] == '부산본점'
    assert build_text('부산본점', {'message': 'a', 'phone': '01012345678'}, '분양문의', '블로그').startswith('[도로시펫 부산본점 블로그 분양문의]')
    assert store_of('dorothypets.co.kr:443') == ('부산본점', '', '분양문의') and store_of('x.com')[:2] == ('', '')
    os.environ.pop('SMS_KEY_DAEGU', None)
    assert send_sms('대구 키 없음', '_DAEGU')  # 키 없으면 보내지 않고 True
    assert check({'message': '말티즈 문의', 'phone': '010-1234-5678'}) is None
    assert check({'message': '', 'phone': '01012345678'})
    assert check({'message': '가' * 251, 'phone': '01012345678'})  # 502 byte
    assert check({'message': 'a', 'phone': '0212345678'})
    t = build_text('대구점', {'message': ' 푸들 ', 'phone': '01012345678'})
    assert t.endswith('\n푸들') and '(페이지' not in t, t
    assert '연락처 010-1234-5678' in t and '대구점' in t
    assert not any(limited('1.1.1.1', 100) for _ in range(3)) and limited('1.1.1.1', 100)
    assert not limited('1.1.1.1', 100 + WINDOW)
    print('ok')


if __name__ == '__main__':
    if '--test' in sys.argv:
        _test()
    else:
        ThreadingHTTPServer((os.environ.get('HOST', '127.0.0.1'), int(os.environ.get('PORT', 8311))), H).serve_forever()
