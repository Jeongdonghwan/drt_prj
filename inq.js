// 블로그(blog.<도메인>)용 문의 팝업 — 본 사이트 components/Inquiry.tsx 와 같은 모양·동작(블로그 빌드는 Next 스크립트를 걷어 내서 React 없이).
// webblog_out.py 가 data/webblog-inquiry.json 이 있으면 out/inq.js 로 복사하고 쪽마다 <script src="/inq.js" data-title data-tel> 를 단다.
// 보내면 /api/inquiry(172 nginx → 211 server/inquiry.py) 가 매장 번호로 "[도로시펫 … 블로그 …문의]" 문자를 보낸다.
(function () {
  var d = document, s = d.currentScript, T = s.getAttribute('data-title') || '문의', P = s.getAttribute('data-tel') || '', MAX = 500;
  var KIND = T.replace(/문의$/, '') + ' 문의';
  function bytes(x) { var n = 0; for (var i = 0; i < x.length; i++) n += x.charCodeAt(i) > 127 ? 2 : 1; return n; }
  function el(h) { var t = d.createElement('div'); t.innerHTML = h; return t.firstChild; }
  var btn = el('<button type="button" class="inq-open" aria-expanded="false">' + T + '</button>'), box = null;
  function close() { if (box) { box.parentNode.removeChild(box); box = null; } btn.setAttribute('aria-expanded', 'false'); try { sessionStorage.setItem('inq-closed', '1'); } catch (e) {} }
  function head() {
    return '<div class="inq-head"><i aria-hidden="true"></i><b id="inq-title">' + T + '</b><button type="button" class="inq-x" aria-label="닫기">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>';
  }
  function open() {
    if (box) return;
    box = el('<div class="inq" role="dialog" aria-modal="false" aria-labelledby="inq-title">' + head() + '<form novalidate><div class="inq-body">' +
      '<label for="inq-msg">메세지</label><textarea id="inq-msg" rows="5" placeholder="궁금하신 점을 문자로 남겨 주시면 최대한 빨리 연락드리겠습니다."></textarea>' +
      '<p class="inq-count"><b>0</b>/' + MAX + ' byte</p>' +
      '<label for="inq-phone">연락처</label><input id="inq-phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="예) 01012345678">' +
      '<input name="website" tabindex="-1" autocomplete="off" class="inq-hp" aria-hidden="true">' +
      '<div class="inq-agree"><input id="inq-agree" type="checkbox"><label for="inq-agree"><button type="button" class="inq-terms">개인정보 수집 및 이용</button>에 동의합니다</label></div>' +
      '<dl class="inq-policy" style="display:none"><dt>수집 항목</dt><dd>연락처, 문의 내용</dd><dt>이용 목적</dt><dd>' + KIND + ' 회신</dd><dt>보유 기간</dt><dd>상담이 끝나면 파기</dd></dl>' +
      '<p class="inq-err" role="alert" style="display:none"></p></div><button type="submit" class="inq-send">보내기</button></form></div>');
    d.body.appendChild(box); btn.setAttribute('aria-expanded', 'true');
    var f = box.querySelector('form'), msg = f.querySelector('#inq-msg'), ph = f.querySelector('#inq-phone'), ag = f.querySelector('#inq-agree'),
      cnt = f.querySelector('.inq-count'), err = f.querySelector('.inq-err'), pol = f.querySelector('.inq-policy'), send = f.querySelector('.inq-send');
    function say(t, html) { if (!t) { err.style.display = 'none'; return; } err.style.display = ''; if (html) err.innerHTML = t; else err.textContent = t; }
    box.querySelector('.inq-x').onclick = close;
    f.querySelector('.inq-terms').onclick = function () { pol.style.display = pol.style.display === 'none' ? '' : 'none'; };
    msg.oninput = function () { var n = bytes(msg.value); cnt.firstChild.textContent = n; cnt.className = n > MAX ? 'inq-count over' : 'inq-count'; };
    f.onsubmit = function (e) {
      e.preventDefault();
      var m = msg.value.replace(/^\s+|\s+$/g, ''), digits = ph.value.replace(/[^0-9]/g, '');
      if (!m) return say('문의 내용을 적어 주세요.');
      if (bytes(msg.value) > MAX) return say(MAX + 'byte 까지 보낼 수 있습니다.');
      if (!/^01[016789]\d{7,8}$/.test(digits)) return say('휴대폰 번호를 확인해 주세요.');
      if (!ag.checked) return say('개인정보 수집·이용에 동의해 주세요.');
      say(''); send.disabled = true; send.textContent = '보내는 중';
      fetch('/api/inquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: m, phone: digits, website: f.elements.website.value || '' }) })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          box.innerHTML = head() + '<div class="inq-body inq-done"><p><b>문의가 접수됐습니다.</b><br>남겨 주신 번호로 연락드리겠습니다.</p><button type="button" class="inq-send">닫기</button></div>';
          box.querySelector('.inq-x').onclick = close; box.querySelector('.inq-done .inq-send').onclick = close;
        })
        .catch(function () {
          send.disabled = false; send.textContent = '보내기';
          say('전송이 되지 않았습니다. <a href="tel:' + P.replace(/[^0-9]/g, '') + '">' + P + '</a>로 전화 주세요.', true);
        });
    };
  }
  btn.onclick = open;
  d.body.appendChild(btn);
  try { if (!sessionStorage.getItem('inq-closed')) open(); } catch (e) { open(); }
})();
