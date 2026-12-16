// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Khung nhận lời mời: gợi ý chọn tên, ô đồng ý kèm bản tóm tắt Điều khoản và Chính sách, nhắc đúng bước còn thiếu
// (Sư duyệt mẫu 05/12/2026). Phần kiểm email dùng cả cho ô email ở cửa vào (13/12/2026).
// Máy chỉ biết bản tóm tắt đã mở, đã cuộn hết và đã hiện đủ SECONDS giây; không gửi và không lưu gì về việc đọc.
// Đổi bản tóm tắt thì đối chiếu với trang Chính sách (T.vi/T.en trong app.js).
(function () {
  const SECONDS = 20;
  const T = {
    vi: {
      agree: 'Tôi đã đọc và đồng ý', terms: 'Điều khoản và Chính sách (tóm tắt)', rules_h: 'Gợi ý chọn tên', rules_n: '(2 đến 40 chữ)',
      rules: ['Quý vị có thể dùng pháp danh, biệt danh hoặc tên thường gọi. Chữ Việt có dấu và chữ Pāli đều được.', 'Mỗi người xin giữ một tên.', 'Xin không dùng email, số điện thoại hay địa chỉ web.',
        'Để tránh hiểu lầm, xin đừng lấy tên người khác, tên tổ chức, hay phẩm vị, chức vụ mình không có; cũng xin tránh quảng cáo và lời dễ làm người khác buồn.',
        'Tên này hiện công khai cạnh chỗ sửa được giữ lại, và vẫn ở đó khi quý vị thôi tham gia. Nếu muốn dùng tên thật, xin cân nhắc trước.'],
      doc_h: 'Điều cần biết trước khi tham gia',
      doc: ['DhammaPāṭha là việc thiện nguyện: không trả công, không xếp hạng.', 'Không dùng mật khẩu. Quý vị vào bằng liên kết trong thư hoặc tài khoản Google, Yahoo, Facebook.',
        'Tên hiển thị của quý vị hiện công khai cùng mỗi chỗ sửa được chấp nhận: bài, dòng, chữ cũ, chữ đề xuất, lý do, ngày.', 'Email không hiện công khai.',
        'Chỉ sửa lỗi chữ và báo lệch hàng. Không đổi lời dịch.', 'Muốn rút lui, gửi thư tới feedback@dhammaware.org. Email được xoá; tên trên các chỗ đã chấp nhận giữ nguyên.'],
      full: 'Đọc toàn văn Chính sách và Điều khoản', scroll: 'Cuộn đến cuối.', wait: (s) => `Còn ${s} giây.`, ok: 'Đủ rồi. Quý vị đánh dấu ô đồng ý được.',
      e_name: 'Bước còn thiếu: gõ tên hiển thị (ít nhất 2 chữ).', e_bad: 'Tên này giống email, số điện thoại hay địa chỉ web. Xin chọn tên khác.', e_email: 'Bước còn thiếu: gõ email đúng dạng, ví dụ ten@thu.com.',
      e_read: 'Xin đọc bản tóm tắt bên dưới ô đồng ý trước: cuộn đến cuối và chờ hết số giây.', e_tick: 'Bước còn thiếu: đánh dấu ô đồng ý.',
      e_typo: (d) => `Có phải quý vị muốn gõ "@${d}"? Sửa lại, hoặc bấm Enter lần nữa nếu địa chỉ đã đúng.`, e_domain: (d) => `Tên miền "${d}" không nhận được thư. Xin xem lại địa chỉ email.`, fix: 'Sửa giúp tôi',
      tip: 'Bấm chữ xanh để mở bản tóm tắt. Đọc xong mới đánh dấu được.',
    },
    en: {
      agree: 'I have read and accept the', terms: 'Terms and Policy (summary)', rules_h: 'Choosing a name', rules_n: '(2 to 40 characters)',
      rules: ['You may use a Dhamma name, a nickname or the name people call you. Vietnamese marks and Pāli letters are welcome.', 'Please keep one name per person.', 'Please leave out an email, phone number or web address.',
        'To avoid misunderstanding, please do not take another person\'s or an organisation\'s name, or a title or office you do not hold; please also avoid advertising and words that may hurt others.',
        'The name is shown publicly beside accepted changes and stays there if you stop taking part. Please think first before using your real name.'],
      doc_h: 'Before you join',
      doc: ['DhammaPāṭha is voluntary work: no pay, no ranking.', 'No password. You sign in with an emailed link or a Google, Yahoo or Facebook account.',
        'Your display name is public with each accepted change: text, line, old words, proposed words, reason, date.', 'Your email is not shown.',
        'Only fix typing errors and report misaligned lines; the translation stays as it is.', 'To leave, write to feedback@dhammaware.org. Your email is deleted; the name on accepted changes stays.'],
      full: 'Read the full Policy and Terms', scroll: 'Scroll to the end.', wait: (s) => `${s} seconds left.`, ok: 'Done. You can now tick the box.',
      e_name: 'Missing step: type a display name (at least 2 characters).', e_bad: 'That looks like an email, phone number or web address. Please choose another.', e_email: 'Missing step: type a valid email, e.g. name@mail.com.',
      e_read: 'Please read the summary below the box first: scroll to the end and let the timer finish.', e_tick: 'Missing step: tick the box.',
      e_typo: (d) => `Did you mean "@${d}"? Correct it, or press Enter again if the address is right.`, e_domain: (d) => `The domain "${d}" cannot receive mail. Please check the address.`, fix: 'Fix it',
      tip: 'Tap the blue words to open the summary. The box can be ticked after reading.',
    },
  };
  const f = document.getElementById('f-register');
  if (!f) return;
  const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'vi');
  const L = () => T[lang()];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  let left = SECONDS, end = false, read = false, built = null, hot = null;

  // Gợi ý chọn tên, thay dòng nhắc ngắn cũ.
  const rules = el('div', 'dy-rules');
  f.querySelector('[data-t="name_hint"]').replaceWith(rules);
  // Ô đồng ý, bản tóm tắt và lời nhắc đặt ngay trên nút gửi.
  const ck = f.elements.ack;
  ck.required = false; ck.id = 'dy-ck'; ck.setAttribute('aria-labelledby', 'dy-label');
  const old = ck.closest('label');
  const row = el('div', 'dy-agree'), label = el('span'), said = el('span'), open = el('button', 'dy-link');
  label.id = 'dy-label'; open.type = 'button'; label.append(said, ' ', open); row.append(ck, label); old.remove();
  const doc = el('div', 'dy-doc'), sc = el('div', 'dy-sc'), st = el('div', 'dy-st'), warn = el('p', 'dy-warn');
  doc.hidden = true; sc.tabIndex = 0; st.setAttribute('aria-live', 'polite'); doc.append(sc, st);
  warn.hidden = true; warn.setAttribute('role', 'alert');
  f.querySelector('[data-ts]').before(row, doc, warn);
  f.noValidate = true;   // lời nhắc của trang thay cho bong bóng của trình duyệt

  function status() {
    read = read || (end && left <= 0);
    st.textContent = read ? '✓ ' + L().ok : [end ? '' : L().scroll, left > 0 ? L().wait(left) : ''].filter(Boolean).join(' ');
  }
  function paint() {
    if (built === lang()) return;
    built = lang();
    const C = L();
    const head = el('p'); head.append(el('b', null, C.rules_h), ' ' + C.rules_n);
    const ul = el('ul'); C.rules.forEach((t) => ul.append(el('li', null, t)));
    rules.replaceChildren(head, ul);
    said.textContent = C.agree; open.textContent = C.terms;
    const h = el('p'); h.append(el('b', null, C.doc_h));
    const ol = el('ol'); C.doc.forEach((t) => ol.append(el('li', null, t)));
    const a = el('a', null, C.full); a.href = '/#privacy'; a.target = '_blank'; a.rel = 'noopener';
    const p = el('p'); p.append(a);
    sc.replaceChildren(h, ol, p);
    warn.hidden = true; status(); tip();
  }
  function tip() {
    const w = window.dptTnv;
    if (!w || !w.info) return;
    w.addTips({ f_agree: T.vi.tip }, { f_agree: T.en.tip });
    if (!row.querySelector('.tnv-i')) row.append(w.info('f_agree'));
  }
  function atEnd() { if (!doc.hidden && sc.clientHeight && sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 8) end = true; status(); }
  function openDoc() { doc.hidden = false; atEnd(); }
  function clear() { warn.hidden = true; document.querySelectorAll('label + .dy-warn').forEach((m) => { m.hidden = true; }); if (hot) hot.classList.remove('dy-hot'); hot = null; }
  function say(key, target) {
    clear(); warn.textContent = L()[key]; warn.hidden = false;
    hot = target; target.classList.add('dy-hot'); target.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return false;
  }
  setInterval(() => {
    if (doc.hidden || document.hidden || left <= 0) return;
    const r = sc.getBoundingClientRect();
    if (r.height && r.top < window.innerHeight && r.bottom > 0) { left--; status(); }
  }, 1000);
  sc.addEventListener('scroll', atEnd);
  open.addEventListener('click', openDoc);
  ck.addEventListener('click', (ev) => { if (!read) { ev.preventDefault(); openDoc(); say('e_read', doc); } else clear(); });
  f.addEventListener('input', (ev) => { if (ev.target !== ck) clear(); });

  // Email (Sư dặn 05/12/2026): sai dạng, gõ nhầm tên miền quen, tên miền không nhận thư; báo ngay khi bấm Enter hay rời ô.
  // Chỉ gửi TÊN MIỀN lên máy chủ. Không biết được hộp thư có thật hay không.
  const TYPO = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.cm': 'gmail.com',
    'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'hotmial.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com', 'icloud.con': 'icloud.com' };
  const FORM = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i;
  const dead = new Set(), kept = new Set();
  // Một bộ kiểm cho mỗi ô email: ô ở cửa vào (#f-login) và ô ở khung lời mời.
  function guardMail(form) {
  const mail = form.elements.email;
  const domainOf = () => mail.value.trim().split('@')[1].toLowerCase();
  const mwarn = el('p', 'dy-warn'); mwarn.hidden = true; mwarn.setAttribute('role', 'alert'); mail.closest('label').after(mwarn);
  function sayText(text) { clear(); mwarn.textContent = text; mwarn.hidden = false; hot = mail; mail.classList.add('dy-hot'); mail.setAttribute('aria-invalid', 'true'); return false; }
  function mailOk() {
    mail.removeAttribute('aria-invalid');
    if (!FORM.test(mail.value.trim())) return sayText(L().e_email);
    const d = domainOf();
    if (dead.has(d)) return sayText(L().e_domain(d));
    if (TYPO[d] && !kept.has(d)) {
      sayText(L().e_typo(TYPO[d]));
      const b = el('button', 'dy-link', L().fix); b.type = 'button';
      b.addEventListener('click', () => { mail.value = mail.value.trim().split('@')[0] + '@' + TYPO[d]; clear(); mail.focus(); });
      mwarn.append(' ', b); kept.add(d); return false;
    }
    return true;
  }
  async function askDomain() {
    const d = domainOf(), w = window.dptTnv;
    if (!w || !w.api) return true;
    try { const r = await w.api('/email-check', { domain: d }); if (r.nhan_thu === false) { dead.add(d); return mailOk(); } } catch (e) {}
    return true;
  }
  mail.addEventListener('keydown', async (ev) => {
    if (ev.key !== 'Enter' || ev.isComposing) return;
    ev.preventDefault();
    if (mailOk() && await askDomain()) form.requestSubmit();
  });
  mail.addEventListener('change', () => { if (mail.value.trim() && FORM.test(mail.value.trim())) { if (mailOk()) askDomain(); } else if (mail.value.trim()) mailOk(); });
  return mailOk;
  }
  const inviteMailOk = guardMail(f), inviteMail = f.elements.email;
  const doorForm = document.getElementById('f-login'), doorMailOk = doorForm ? guardMail(doorForm) : null;

  // Gọi trước khi tạo tài khoản mới. need = { email: true } khi gửi bằng email.
  function check(need) {
    paint();
    const name = f.elements.display_name.value.trim();
    if (name.length < 2) return say('e_name', f.elements.display_name);
    if (/@|^https?:|www\./i.test(name) || name.replace(/\D/g, '').length >= 7) return say('e_bad', f.elements.display_name);
    if (need && need.email && !inviteMailOk()) { inviteMail.scrollIntoView({ block: 'center', behavior: 'smooth' }); return false; }
    if (!ck.checked) { if (!read) { openDoc(); return say('e_read', doc); } return say('e_tick', row); }
    clear(); return true;
  }
  // Ô email ở cửa vào: chỉ cần email đúng dạng.
  function checkEmail() {
    if (doorMailOk && !doorMailOk()) return false;
    clear(); return true;
  }
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  window.addEventListener('load', () => { built = null; paint(); });
  paint();
  window.dptDongY = { check, checkEmail };
})();
