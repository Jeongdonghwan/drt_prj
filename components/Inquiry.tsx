'use client';
// 문의 팝업(분양문의·가맹문의) — PC 는 처음부터 열림, 닫으면 그 탭에서는 닫힌 채로. 모바일은 버튼만. 보내면 /api/inquiry(서버 중계 server/inquiry.py)가 매장 발신번호 → 같은 번호로 "문의 들어왔다" 문자를 보낸다.
import { useEffect, useState } from 'react';
import { CONTACT, tel } from '../lib/site';

const MAX = 500;
const bytes = (s: string) => [...s].reduce((n, c) => n + (c.charCodeAt(0) > 127 ? 2 : 1), 0); // 문자 바이트(한글 2)

export default function Inquiry({ title = '분양문의' }: { title?: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (window.innerWidth >= 768 && !sessionStorage.getItem('inq-closed')) setOpen(true);
  }, []);
  const close = () => { setOpen(false); sessionStorage.setItem('inq-closed', '1'); };
  const [msg, setMsg] = useState('');
  const [phone, setPhone] = useState('');
  const [agree, setAgree] = useState(false);
  const [terms, setTerms] = useState(false);
  const [state, setState] = useState<'' | 'sending' | 'done' | 'fail'>('');
  const [err, setErr] = useState('');
  const n = bytes(msg);

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const digits = phone.replace(/[^0-9]/g, '');
    if (!msg.trim()) return setErr('문의 내용을 적어 주세요.');
    if (n > MAX) return setErr(`${MAX}byte 까지 보낼 수 있습니다.`);
    if (!/^01[016789]\d{7,8}$/.test(digits)) return setErr('휴대폰 번호를 확인해 주세요.');
    if (!agree) return setErr('개인정보 수집·이용에 동의해 주세요.');
    setErr(''); setState('sending');
    try {
      const hp = (e.currentTarget.elements.namedItem('website') as HTMLInputElement)?.value || '';
      const r = await fetch('/api/inquiry', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg.trim(), phone: digits, website: hp }),
      });
      if (!r.ok) throw new Error(String(r.status));
      setState('done'); setMsg(''); setPhone(''); setAgree(false);
    } catch { setState('fail'); }
  }

  return (
    <>
      <button type="button" className="inq-open" onClick={() => { setOpen(true); setState(''); }} aria-expanded={open}>{title}</button>
      {open && (
        <div className="inq" role="dialog" aria-modal="false" aria-labelledby="inq-title">
          <div className="inq-head">
            <i aria-hidden="true" />
            <b id="inq-title">{title}</b>
            <button type="button" onClick={close} aria-label="닫기">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 5l14 14M19 5L5 19" /></svg>
            </button>
          </div>
          {state === 'done' ? (
            <div className="inq-body inq-done">
              <p><b>문의가 접수됐습니다.</b><br />남겨 주신 번호로 연락드리겠습니다.</p>
              <button type="button" className="inq-send" onClick={close}>닫기</button>
            </div>
          ) : (
            <form onSubmit={send} noValidate>
              <div className="inq-body">
                <label htmlFor="inq-msg">메세지</label>
                <textarea id="inq-msg" value={msg} onChange={(e) => setMsg(e.target.value)} rows={5}
                  placeholder="궁금하신 점을 문자로 남겨 주시면 최대한 빨리 연락드리겠습니다." />
                <p className={n > MAX ? 'inq-count over' : 'inq-count'}><b>{n}</b>/{MAX} byte</p>
                <label htmlFor="inq-phone">연락처</label>
                <input id="inq-phone" type="tel" inputMode="numeric" autoComplete="tel" value={phone}
                  onChange={(e) => setPhone(e.target.value)} placeholder="예) 01012345678" />
                <input name="website" tabIndex={-1} autoComplete="off" className="inq-hp" aria-hidden="true" />
                <div className="inq-agree">
                  <input id="inq-agree" type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                  <label htmlFor="inq-agree"><button type="button" className="inq-terms" onClick={() => setTerms(!terms)}>개인정보 수집 및 이용</button>에 동의합니다</label>
                </div>
                {terms && (
                  <dl className="inq-policy">
                    <dt>수집 항목</dt><dd>연락처, 문의 내용</dd>
                    <dt>이용 목적</dt><dd>분양 문의 회신</dd>
                    <dt>보유 기간</dt><dd>상담이 끝나면 파기</dd>
                  </dl>
                )}
                {err && <p className="inq-err" role="alert">{err}</p>}
                {state === 'fail' && <p className="inq-err" role="alert">전송이 되지 않았습니다. <a href={tel}>{CONTACT.phone}</a>로 전화 주세요.</p>}
              </div>
              <button type="submit" className="inq-send" disabled={state === 'sending'}>{state === 'sending' ? '보내는 중' : '보내기'}</button>
            </form>
          )}
        </div>
      )}
    </>
  );
}
