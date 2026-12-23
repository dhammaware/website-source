/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
   DhammaPāṭha · hộp thoại xác thực tại chỗ (B4, Sư duyệt mẫu 17/12/2026). MÔ-ĐUN RIÊNG: chưa nối vào chạm sửa chữ trên trang kinh
   (việc của B5). Gọi: window.dptAuth.open({ lang, onDone(), onCancel(), bai }).
   Ba lối: Google một chạm, mã 6 chữ số qua email (kèm Turnstile, hỏi tên hiển thị khi người mới), và lối cũ (Facebook, Yahoo,
   liên kết qua email). Passkey (B6 - P3): nút "Tiếp tục với Passkey" ở đầu "Chọn cách khác" và lời mời lưu sau lần xác nhận đầu
   (ẩn lặng khi cổng chưa mở, máy không hỗ trợ hay đang trong ứng dụng Zalo, Facebook, Messenger). Không localStorage. Mã của Google và Turnstile CHỈ được nạp khi hộp mở (trang kinh
   chưa mở hộp thì không gọi ra ngoài). Mọi chữ vào trang bằng textContent. Máy chủ: /otp/*, /gis/*, /signup (B2); cả nhóm đóng
   (404 not_available) cho tới khi đặt INLINE_AUTH_FROM, khi ấy hộp báo nhẹ và không nạp gì thêm. */
(function (root) {
  'use strict';
  const API = '/api/dpt';
  const GIS_SRC = 'https://accounts.google.com/gsi/client';
  const TS_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  const NAME_MIN = 2, NAME_MAX = 40;

  const T = {
    vi: {
      title: 'Xác nhận để lưu chữ sửa', sub: 'Một lần thôi; sau đó trang lưu ngay.', close: 'Đóng',
      mail_h: 'Nhận mã 6 chữ số qua email', email: 'Email', send: 'Gửi mã', sending: 'Đang gửi…',
      code: 'Mã 6 chữ số', verify: 'Xác nhận', valid: 'Mã có hiệu lực 10 phút.', resend: 'Gửi lại mã', resend_in: (n) => `Gửi lại sau ${n} giây`,
      sent: (e) => `Đã gửi mã tới ${e}. Nếu chưa thấy, xin xem thư mục thư rác.`, change: 'Đổi email', back: 'Quay lại',
      other: 'Chọn cách khác', fb: 'Tiếp tục với Facebook', yh: 'Tiếp tục với Yahoo', link: 'Gửi liên kết đăng nhập qua email',
      link_sent: (e) => `Đã gửi thư tới ${e}. Quý vị bấm liên kết trong thư để vào.`, or: 'hoặc',
      name_h: 'Chọn tên hiển thị', name_l: 'Tên hiển thị', name_hint: 'Từ 2 đến 40 chữ. Có thể là tên thật hoặc biệt danh.',
      name_ack: 'Tôi đồng ý tên này được ghi công khai cạnh các đính chính đã được chấp nhận.', name_go: 'Bắt đầu',
      done: 'Đã xác nhận. Trang đang lưu chữ sửa của quý vị.', loading: 'Đang mở…', closed: 'Cách xác nhận này chưa mở. Xin quý vị thử lại sau.',
      g_fail: 'Chưa nạp được nút Google. Quý vị có thể dùng mã qua email.', ts_fail: 'Chưa nạp được bước chống máy. Xin tải lại trang rồi thử lại.',
      email_bad: 'Địa chỉ email chưa đúng dạng, xin quý vị xem lại giúp.', code_bad: 'Xin nhập đủ 6 chữ số.',
      name_bad: 'Tên hiển thị cần từ 2 đến 40 chữ.', need_ack: 'Xin đánh dấu ô đồng ý về tên hiển thị.', net: 'Chưa kết nối được. Xin thử lại.',
      pk: 'Tiếp tục với Passkey', inv_h: 'Lưu Passkey cho lần sau',
      inv_p: 'Lần sau quý vị có thể vào bằng vân tay, khuôn mặt hoặc mã mở khoá của máy, không cần chờ mã qua email.',
      inv_save: 'Lưu Passkey', inv_later: 'Để sau', saving: 'Đang lưu…',
      pk_saved: 'Đã lưu Passkey. Lần sau quý vị có thể vào bằng vân tay hoặc khuôn mặt.',
      pk_cancel: 'Chưa lưu Passkey. Quý vị có thể thử lại ở lần vào sau.',
      pk_nosave: 'Máy này chưa lưu được Passkey. Quý vị vẫn vào được bằng mã gửi qua email.',
      pk_fail: 'Chưa vào được bằng Passkey. Xin thử lại, hoặc nhận mã qua email.',
      tip: {
        pk: 'Dùng vân tay, khuôn mặt hoặc mã mở khoá của máy; không cần nhập email. Dành cho quý vị đã lưu Passkey ở một lần vào trước. Máy giữ khoá riêng. DhammaPāṭha chỉ giữ khoá công khai, mã nhận dạng của khoá, ngày tạo, lần dùng gần nhất và loại kết nối do trình duyệt gợi ý; không lưu tên máy.',
        other_pk: 'Các cách khác vẫn dùng được: Passkey (nếu quý vị đã lưu), Facebook, Yahoo, hoặc một liên kết gửi qua email (bấm liên kết trong thư là vào).',
        inv: 'Máy của quý vị giữ khoá riêng. Vân tay, khuôn mặt và khoá riêng không rời khỏi máy. DhammaPāṭha chỉ giữ khoá công khai, mã nhận dạng của khoá, ngày tạo, lần dùng gần nhất và loại kết nối do trình duyệt gợi ý; không lưu tên máy. Khi tài khoản đang hoạt động, quý vị có thể xoá Passkey bất cứ lúc nào; đăng nhập bằng mã gửi qua email vẫn luôn dùng được.',
        title: 'Máy chủ cần biết đây là một người thật trước khi lưu chữ sửa. Chỉ làm một lần trên mỗi trình duyệt; mật khẩu không có ở đây.',
        google: 'Dùng tài khoản Google đang đăng nhập trên máy. Khi quý vị bấm nút này, Google nhận thông tin theo chính sách của Google. DhammaPāṭha chỉ giữ bản băm của mã định danh do Google trả về, không lưu email, tên hay ảnh.',
        mail: 'Quý vị nhập email, nhận một mã 6 chữ số, rồi nhập mã vào đây. Mã chỉ dùng một lần và hết hạn sau 10 phút. Email chỉ dùng để gửi mã, liên kết đăng nhập và thư thông báo (nếu quý vị không tắt).',
        code: 'Nhập đủ 6 chữ số trong thư. Nhập sai 5 lần thì mã bị khoá, quý vị cần xin mã mới.',
        other: 'Các cách cũ vẫn dùng được: Facebook, Yahoo, hoặc một liên kết gửi qua email (bấm liên kết trong thư là vào).',
        fb: 'Mở trang đăng nhập của Facebook ngay trong tab này. DhammaPāṭha chỉ giữ bản băm của mã định danh do Facebook trả về, không lưu email, tên hay ảnh.',
        yh: 'Mở trang đăng nhập của Yahoo ngay trong tab này. DhammaPāṭha chỉ giữ bản băm của mã định danh do Yahoo trả về, không lưu email, tên hay ảnh.',
        link: 'Gửi tới email một liên kết đăng nhập. Bấm liên kết trong thư là vào, không cần nhập mã.',
        name: 'Tên này hiện công khai cạnh các đính chính đã được chấp nhận. Quý vị có thể chọn biệt danh; không dùng email hay số điện thoại.',
        ack: 'Tên hiển thị là thông tin công khai duy nhất của quý vị trên DhammaPāṭha. Quý vị đánh dấu để xác nhận đã biết điều này.'
      },
      err: {
        email_invalid: 'Địa chỉ email chưa đúng dạng, xin quý vị xem lại giúp.', otp_invalid: 'Mã chưa đúng. Xin xem lại thư và nhập lại.',
        otp_expired: 'Mã đã hết hạn. Xin bấm gửi lại mã.', otp_locked: 'Nhập sai nhiều lần nên mã đã khoá. Xin bấm gửi lại mã để lấy mã mới.',
        too_many: 'Thử nhiều lần quá. Xin chờ một lúc.', turnstile_failed: 'Chưa qua bước kiểm tra chống máy. Xin thử lại.',
        turnstile_required: 'Xin chờ ô kiểm tra chống máy hiện xong.', locked: 'Tài khoản này đã khoá. Nếu quý vị thấy có nhầm lẫn, xin viết tới feedback@dhammaware.org.',
        invite_required: 'Hiện chỉ nhận người góp sức qua lời mời.', token_expired: 'Phiên đã hết hạn. Xin xác nhận lại từ đầu.',
        state_expired: 'Phiên Google đã hết hạn. Xin bấm lại nút Google.', state_mismatch: 'Lượt này không bắt đầu từ trình duyệt đang dùng. Xin bấm lại; nếu trình duyệt chặn cookie, xin cho phép cookie với dhammaware.org.',
        name_phone: 'Tên hiển thị trông như số điện thoại. Xin chọn tên khác.', ack_required: 'Xin đánh dấu ô đồng ý về tên hiển thị.',
        provider_unavailable: 'Cách này chưa sẵn sàng.', not_available: 'Cách xác nhận này chưa mở. Xin quý vị thử lại sau.',
        email_required: 'Xin nhập địa chỉ email.', name_required: 'Xin nhập tên hiển thị.', name_short: 'Tên hiển thị cần từ 2 đến 40 chữ.', name_long: 'Tên hiển thị cần từ 2 đến 40 chữ.',
        name_chars: 'Tên hiển thị có ký tự chưa dùng được. Xin chọn tên khác.', name_email: 'Tên hiển thị không nên là địa chỉ email. Xin chọn tên khác.', name_link: 'Tên hiển thị không nên có đường dẫn. Xin chọn tên khác.',
        google: 'Google chưa xác nhận được lần này. Xin bấm lại nút Google.', mail: 'Chưa gửi được thư. Xin thử lại sau ít phút.', generic: 'Chưa xử lý được yêu cầu. Xin thử lại sau ít phút.'
      }
    },
    en: {
      title: 'Confirm to save your edit', sub: 'Once only; after that the page saves straight away.', close: 'Close',
      mail_h: 'Get a 6-digit code by email', email: 'Email', send: 'Send code', sending: 'Sending…',
      code: '6-digit code', verify: 'Confirm', valid: 'The code is valid for 10 minutes.', resend: 'Send again', resend_in: (n) => `Send again in ${n} s`,
      sent: (e) => `A code was sent to ${e}. If it does not arrive, please look in the spam folder.`, change: 'Change email', back: 'Back',
      other: 'Choose another way', fb: 'Continue with Facebook', yh: 'Continue with Yahoo', link: 'Send a sign-in link by email',
      link_sent: (e) => `A message was sent to ${e}. Please open the link in it to continue.`, or: 'or',
      name_h: 'Choose a display name', name_l: 'Display name', name_hint: '2 to 40 characters. A real name or a nickname.',
      name_ack: 'I agree that this name is shown publicly next to my accepted corrections.', name_go: 'Start',
      done: 'Confirmed. The page is saving your edit.', loading: 'Opening…', closed: 'This way of confirming is not open yet. Please try again later.',
      g_fail: 'The Google button could not load. You can use a code by email instead.', ts_fail: 'The anti-bot step could not load. Please reload the page and try again.',
      email_bad: 'The email address does not look right; kindly check it.', code_bad: 'Please enter all 6 digits.',
      name_bad: 'The display name needs 2 to 40 characters.', need_ack: 'Please tick the box about the display name.', net: 'Could not connect. Please try again.',
      pk: 'Continue with a passkey', inv_h: 'Save a passkey for next time',
      inv_p: 'Next time you can sign in with your device’s fingerprint, face or unlock code, without waiting for an emailed code.',
      inv_save: 'Save passkey', inv_later: 'Not now', saving: 'Saving…',
      pk_saved: 'Passkey saved. Next time you can sign in with your fingerprint or face.',
      pk_cancel: 'No passkey was saved. You can try again on your next visit.',
      pk_nosave: 'This device could not save a passkey. You can still sign in with an emailed code.',
      pk_fail: 'Could not sign in with a passkey. Please try again, or get a code by email.',
      tip: {
        pk: 'Use your device’s fingerprint, face or unlock code; there is no email to type. This is for those who saved a passkey on an earlier visit. Your device keeps the private key. DhammaPāṭha keeps only the public key, its identifier, the date it was created, the time it was last used and the kind of connection the browser suggests; it stores no device name.',
        other_pk: 'Other ways also work: a passkey (if you have saved one), Facebook, Yahoo, or a link sent by email (opening the link in the message signs you in).',
        inv: 'Your device keeps the private key. Your fingerprint, face and private key never leave it. DhammaPāṭha keeps only the public key, its identifier, the date it was created, the time it was last used and the kind of connection the browser suggests; it stores no device name. While your account is active you can remove a passkey at any time; signing in with an emailed code always remains available.',
        title: 'The server needs to know you are a real person before saving your edit. You do this once per browser; there is no password here.',
        google: 'Use the Google account already signed in on this device. When you press this button, Google receives information under Google’s own policy. DhammaPāṭha keeps only a hash of the identifier Google returns, and stores no email, name or picture.',
        mail: 'Enter your email, receive a 6-digit code, then type it here. The code works once and expires after 10 minutes. The email is used only to send the code, the sign-in link and notification mail (unless you turn it off).',
        code: 'Enter all 6 digits from the message. After 5 wrong tries the code is locked and you need a new one.',
        other: 'The older ways still work: Facebook, Yahoo, or a link sent by email (opening the link in the message signs you in).',
        fb: 'Opens Facebook sign-in in this tab. DhammaPāṭha keeps only a hash of the identifier Facebook returns, and stores no email, name or picture.',
        yh: 'Opens Yahoo sign-in in this tab. DhammaPāṭha keeps only a hash of the identifier Yahoo returns, and stores no email, name or picture.',
        link: 'Sends a sign-in link to your email. Opening the link signs you in; no code to type.',
        name: 'This name is shown publicly next to your accepted corrections. A nickname is fine; please do not use an email or phone number.',
        ack: 'The display name is the only public detail about you on DhammaPāṭha. Tick the box to confirm you know this.'
      },
      err: {
        email_invalid: 'The email address does not look right; kindly check it.', otp_invalid: 'That code is not right. Please check the message and try again.',
        otp_expired: 'The code has expired. Please send a new one.', otp_locked: 'Too many wrong tries, so the code is locked. Please send a new one.',
        too_many: 'Too many tries. Please wait a while.', turnstile_failed: 'The anti-bot check did not pass. Please try again.',
        turnstile_required: 'Please wait for the anti-bot check to finish.', locked: 'This account is locked. If this seems mistaken, please write to feedback@dhammaware.org.',
        invite_required: 'Contributors are currently accepted by invitation only.', token_expired: 'The session expired. Please confirm again from the start.',
        state_expired: 'The Google session expired. Please press the Google button again.', state_mismatch: 'This attempt did not start in the browser you are using. Please try again; if the browser blocks cookies, please allow them for dhammaware.org.',
        name_phone: 'The display name looks like a phone number. Please choose another.', ack_required: 'Please tick the box about the display name.',
        provider_unavailable: 'This way is not ready yet.', not_available: 'This way of confirming is not open yet. Please try again later.',
        email_required: 'Please enter an email address.', name_required: 'Please enter a display name.', name_short: 'The display name needs 2 to 40 characters.', name_long: 'The display name needs 2 to 40 characters.',
        name_chars: 'The display name has characters that cannot be used. Please choose another.', name_email: 'The display name should not be an email address. Please choose another.', name_link: 'The display name should not contain a link. Please choose another.',
        google: 'Google could not confirm this time. Please press the Google button again.', mail: 'The message could not be sent. Please try again in a few minutes.', generic: 'The request could not be completed. Please try again in a few minutes.'
      }
    }
  };

  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; };

  async function call(path, body) {
    const opt = body === undefined ? { method: 'GET', credentials: 'same-origin' }
      : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    let r;
    try { r = await fetch(API + path, opt); } catch (e) { throw new Error('network'); }
    const d = await r.json().catch(() => ({ ok: false, error: 'http_' + r.status }));
    if (!r.ok || d.ok === false) { const er = new Error(d.error || 'http_' + r.status); er.data = d; throw er; }
    return d;
  }

  // ---- Passkey (B6 - P3) ----
  // Trình duyệt trong ứng dụng (Zalo, Facebook, Messenger…) thường không hỗ trợ Passkey: ẩn lặng, không nhắc. Thà ẩn thừa hơn hiện thừa.
  function inApp() {
    const ua = (root.navigator && navigator.userAgent) || '';
    return /Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|MicroMessenger|; wv\)/i.test(ua) || (/iPhone|iPad|iPod/.test(ua) && !/Safari\//.test(ua));
  }
  const pkSupported = () => !!(root.PublicKeyCredential && navigator.credentials && !inApp());
  const b64 = {
    to: (buf) => { let s = ''; new Uint8Array(buf).forEach((x) => { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
    from: (t) => { const x = String(t).replace(/-/g, '+').replace(/_/g, '/'); return Uint8Array.from(atob(x + '='.repeat((4 - x.length % 4) % 4)), (c) => c.charCodeAt(0)).buffer; },
  };
  const credList = (a) => (a || []).map((c) => Object.assign({}, c, { id: b64.from(c.id) }));
  // Lấy Passkey đã lưu để vào: máy chủ không cần email (khoá tự cho biết là của ai)
  async function pkLogin() {
    const o = (await call('/passkey/login/options', {})).options;
    const pub = Object.assign({}, o, { challenge: b64.from(o.challenge), allowCredentials: credList(o.allowCredentials) });
    const c = await navigator.credentials.get({ publicKey: pub });
    const r = c.response;
    await call('/passkey/login/verify', { response: { id: c.id, rawId: b64.to(c.rawId), type: c.type, clientExtensionResults: c.getClientExtensionResults ? c.getClientExtensionResults() : {},
      response: { clientDataJSON: b64.to(r.clientDataJSON), authenticatorData: b64.to(r.authenticatorData), signature: b64.to(r.signature), userHandle: r.userHandle ? b64.to(r.userHandle) : null } } });
  }
  // Lưu Passkey mới (cần đang đăng nhập và tài khoản đang hoạt động)
  async function pkRegister() {
    const o = (await call('/passkey/register/options', {})).options;
    const pub = Object.assign({}, o, { challenge: b64.from(o.challenge), user: Object.assign({}, o.user, { id: b64.from(o.user.id) }), excludeCredentials: credList(o.excludeCredentials) });
    const c = await navigator.credentials.create({ publicKey: pub });
    const r = c.response;
    await call('/passkey/register/verify', { response: { id: c.id, rawId: b64.to(c.rawId), type: c.type, clientExtensionResults: c.getClientExtensionResults ? c.getClientExtensionResults() : {},
      response: { clientDataJSON: b64.to(r.clientDataJSON), attestationObject: b64.to(r.attestationObject), transports: r.getTransports ? r.getTransports() : [] } } });
  }
  // Có nên mời lưu Passkey: máy có xác thực tại máy, và tài khoản chưa có Passkey nào. Lỗi hay quá hạn thì không mời.
  async function pkInviteOk() {
    try {
      if (!pkSupported() || !PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) return false;
      if (!(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())) return false;
      const l = await call('/passkey/list', {});
      return Array.isArray(l.passkeys) && l.passkeys.length === 0;
    } catch (e) { return false; }
  }

  const loaded = {};
  function loadScript(src) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = src; s.async = true; s.defer = true;
      s.onload = () => res(); s.onerror = () => { delete loaded[src]; rej(new Error('script')); };
      document.head.appendChild(s);
    });
    return loaded[src];
  }

  let current = null;
  // Nền tối (Tối, OLED, Chạng vạng, Măng cụt, hay Tự động khi máy để tối): nút Google dùng bản nền đen
  function darkSkin() {
    const k = document.documentElement.getAttribute('data-skin');
    if (k) return k === 'dark' || k === 'oled' || k === 'dusk' || k === 'mangosteen';
    return !!(root.matchMedia && root.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function open(opts) {
    opts = opts || {};
    if (current) return current.api;
    const lang = (opts.lang || document.documentElement.lang || 'vi').slice(0, 2) === 'en' ? 'en' : 'vi';
    const L = T[lang];
    const prevFocus = document.activeElement;
    const bai = opts.bai || ((location.pathname.match(/^\/dpt\/([^\/]+)\/$/) || [])[1] || '');   // bài đang đọc, để quay về đúng bài sau khi đi vòng qua hãng
    const ov = mk('div', 'dpa-ov'), dlg = mk('div', 'dpa-dlg');
    const hid = 'dpa-h-' + Math.random().toString(36).slice(2, 8);
    dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', hid);
    dlg.lang = lang; dlg.tabIndex = -1;
    ov.appendChild(dlg);
    const bodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let finished = false, tsId = null, tsToken = '', tsReady = null, resendTimer = 0, mailCooling = 0, laneClosed = false;
    let me = null;

    // ---- (i): rê chuột hoặc tiêu điểm thì hiện, bấm thì ghim, Esc đóng ----
    // Hộp canh giữa nên mở lời giải thì hộp cao lên và nút trượt khỏi con trỏ, lời giải chớp tắt: giữ yên mép trên khi còn lời giải mở.
    function holdTop() {
      if (dlg.style.marginTop) return;
      const top = Math.max(12, dlg.getBoundingClientRect().top);
      dlg.style.marginTop = (top - 12) + 'px'; dlg.style.marginBottom = 'auto'; dlg.style.maxHeight = 'calc(100vh - ' + (top + 12) + 'px)'; ov.style.alignItems = 'flex-start';
    }
    function freeTop() {
      if (dlg.querySelector('.dpa-i.on')) return;
      dlg.style.marginTop = dlg.style.marginBottom = dlg.style.maxHeight = ov.style.alignItems = '';
    }
    function info(text) {
      const b = mk('button', 'dpa-i', 'i'), tip = mk('p', 'dpa-tip', text);
      b.type = 'button'; b.setAttribute('aria-label', lang === 'en' ? 'Explain' : 'Giải thích'); tip.hidden = true;
      let pinned = false;
      const show = () => { holdTop(); tip.hidden = false; b.classList.add('on'); };
      const hide = () => { if (!pinned) { tip.hidden = true; b.classList.remove('on'); freeTop(); } };
      b.addEventListener('mouseenter', show); b.addEventListener('mouseleave', hide);
      b.addEventListener('focus', show); b.addEventListener('blur', hide);
      b.addEventListener('click', (ev) => { ev.preventDefault(); pinned = !pinned; if (pinned) show(); else { tip.hidden = true; b.classList.remove('on'); freeTop(); } });
      b._unpin = () => { pinned = false; tip.hidden = true; b.classList.remove('on'); freeTop(); };
      return { b, tip };
    }
    const tips = [];   // các nút (i) đang có mặt; đổi bước thì dọn, để Esc ở bước mới không đụng (i) của bước cũ
    function labelRow(text, tipText) { const w = mk('div', 'dpa-l'), i = info(tipText); w.append(mk('span', '', text), i.b); tips.push(i.b); return { row: w, tip: i.tip }; }

    function say(box, text, bad) { box.textContent = text || ''; box.hidden = !text; box.classList.toggle('bad', !!bad); }
    const GOOGLE_ERR = /^(bad_audience|bad_iat|bad_id_token|bad_id_token_alg|bad_issuer|bad_nonce|bad_signature|bad_sub|id_token_expired|jwks_unavailable|token_exchange_failed)$/;
    function errText(e) {
      const c = e && e.message;
      if (c === 'network' || c === 'timeout') return L.net;
      if (L.err[c]) return L.err[c];
      if (c === 'bad_token' || c === 'bad_state') return L.err.token_expired;
      if (GOOGLE_ERR.test(c || '')) return L.err.google;
      if (c === 'mail_failed' || c === 'mail_not_configured') return L.err.mail;
      return L.err.generic;   // mã chưa khai báo (500, bad_origin…): một câu chung, không báo nhầm là mất kết nối
    }

    // ---- Turnstile: nạp khi quý vị chạm vào ô email ----
    function ensureTurnstile(box) {
      if (tsReady) return tsReady;
      const key = me && me.turnstile_site_key;
      if (!key) { tsReady = Promise.reject(new Error('no_key')); tsReady.catch(() => {}); return tsReady; }
      tsReady = loadScript(TS_SRC).then(() => {
        if (!root.turnstile) throw new Error('script');
        const compact = (dlg.clientWidth || 320) < 340;
        tsId = root.turnstile.render(box, { sitekey: key, size: compact ? 'compact' : 'normal', callback: (t) => { tsToken = t; }, 'expired-callback': () => { tsToken = ''; }, 'error-callback': () => { tsToken = ''; } });
      });
      tsReady.catch(() => {});
      return tsReady;
    }
    function resetTurnstile() { tsToken = ''; try { if (tsId != null && root.turnstile) root.turnstile.reset(tsId); } catch (e) { /* bỏ qua */ } }
    // Rời bước: gỡ ô Turnstile cũ (khung chứa sắp bị xoá), để bước sau vẽ ô mới; dừng đồng hồ gửi lại; dọn danh sách (i)
    function dropTurnstile() {
      try { if (tsId != null && root.turnstile) root.turnstile.remove(tsId); } catch (e) { /* bỏ qua */ }
      tsId = null; tsReady = null; tsToken = '';
    }
    function clearStage() {
      clearInterval(resendTimer); dropTurnstile();
      tips.length = 0; tips.push(hi.b);
      stage.textContent = ''; freeTop();
    }
    // Turnstile cấp mã không tức thì: chờ tối đa vài giây thay vì bắt quý vị bấm lần nữa
    async function waitToken(ms) {
      for (let t = 0; !tsToken && t < ms; t += 100) await new Promise((r) => setTimeout(r, 100));
      return tsToken;
    }

    // ---- Khung ----
    const x = mk('button', 'dpa-x', '×'); x.type = 'button'; x.setAttribute('aria-label', L.close);
    const h = mk('h3', 'dpa-h'); h.id = hid;
    const hi = info(L.tip.title); tips.push(hi.b);
    // Chữ cuối của tiêu đề và nút (i) nằm chung một khối không xuống dòng, để (i) luôn bám sát sau chữ cuối
    const tw = L.title.split(' '), last = mk('span', 'dpa-nw', tw.pop()); last.append(hi.b);
    h.append(tw.join(' ') + ' ', last);
    const sub = mk('p', 'dpa-sub', L.sub);
    const stage = mk('div', 'dpa-stage');
    dlg.append(x, h, hi.tip, sub, stage);

    // fresh = vừa xác nhận bằng một cách khác (mã email, Google, đặt tên): đủ điều kiện thì mời lưu Passkey, chữ sửa vẫn đang được lưu
    function finish(fresh) {
      if (finished) return; finished = true;
      clearStage(); sub.hidden = true;
      stage.append(mk('p', 'dpa-msg', L.done));
      if (typeof opts.onDone === 'function') { try { opts.onDone(); } catch (e) { /* bỏ qua */ } }
      const wait = fresh && me && me.passkey_open ? Promise.race([pkInviteOk(), new Promise((r) => setTimeout(() => r(false), 2500))]) : Promise.resolve(false);
      wait.then((yes) => { if (yes && current) viewInvite(); else setTimeout(() => close(true), 700); });
    }
    // Lời mời lưu Passkey: "Để sau" không nhớ gì (không localStorage)
    function viewInvite() {
      const sec = mk('div', 'dpa-sec'), lr = labelRow(L.inv_h, L.tip.inv), p = mk('p', 'dpa-note', L.inv_p), msg = mk('p', 'dpa-msg', ''); msg.hidden = true;
      const row = mk('div', 'dpa-row'), save = mk('button', 'dpa-b', L.inv_save), later = mk('button', 'dpa-b dpa-b2', L.inv_later);
      save.type = later.type = 'button'; row.append(save, later); sec.append(lr.row, lr.tip, p, row, msg); sec.style.marginTop = '14px'; stage.append(sec);
      later.addEventListener('click', () => close(true));
      save.addEventListener('click', async () => {
        save.disabled = later.disabled = true; save.textContent = L.saving; say(msg, '');
        let text = L.pk_saved, bad = false;
        try { await pkRegister(); }
        catch (e) {
          bad = true;
          if (e && e.name === 'NotAllowedError') text = L.pk_cancel;   // quý vị huỷ hoặc hết giờ ở hộp của máy
          else if (e && e.message === 'network') text = L.net;
          else text = L.pk_nosave;   // 403 (tài khoản chưa hoạt động), 409, lỗi máy: báo nhẹ, không thử lại
        }
        row.hidden = true; say(msg, text, bad); setTimeout(() => close(true), bad ? 2600 : 2000);
      });
    }

    // ---- Bước chính ----
    function viewMain(prefill) {
      clearStage(); sub.hidden = false;
      const provs = me && me.providers ? (Array.isArray(me.providers) ? me.providers : Object.keys(me.providers)) : [];
      const has = (p) => provs.indexOf(p) >= 0;

      // Google
      const gs = mk('div', 'dpa-sec'), gl = labelRow('Google', L.tip.google), gbox = mk('div', 'dpa-g'), gmsg = mk('p', 'dpa-msg', ''); gmsg.hidden = true;
      gs.append(gl.row, gl.tip, gbox, gmsg);
      if (has('google')) stage.append(gs, mk('div', 'dpa-or', L.or));
      // Email + mã
      const ms = mk('div', 'dpa-sec'), ml = labelRow(L.mail_h, L.tip.mail);
      const erow = mk('div', 'dpa-row'), email = mk('input', 'dpa-in'), send = mk('button', 'dpa-b', L.send);
      if (prefill) email.value = prefill;
      email.type = 'email'; email.autocomplete = 'email'; email.inputMode = 'email'; email.maxLength = 254; email.setAttribute('aria-label', L.email); email.placeholder = L.email;
      send.type = 'button'; erow.append(email, send);
      const tsBox = mk('div', 'dpa-ts'), msg = mk('p', 'dpa-msg', ''); msg.hidden = true;
      ms.append(ml.row, ml.tip, erow, tsBox, msg);
      stage.append(ms);
      // Cách khác
      const det = mk('details', 'dpa-more'), sm = mk('summary');
      const mkOpt = (label, tipText, fn) => { const r = mk('div', 'dpa-opt'), b = mk('button', 'dpa-b dpa-b2', label), i = info(tipText); b.type = 'button'; r.append(b, i.b); tips.push(i.b); b.addEventListener('click', fn); return [r, i.tip]; };
      det.append(sm);
      const showPk = !!(me && me.passkey_open) && pkSupported();   // ẩn lặng khi cổng đóng, trình duyệt không hỗ trợ hay đang trong ứng dụng
      const oi = info(showPk ? L.tip.other_pk : L.tip.other); tips.push(oi.b);
      // (i) nằm cùng dòng với chữ; lời giải đứng ngoài khung khi khung đóng (để vẫn đọc được), sát dưới dòng chữ khi khung mở
      sm.append(mk('span', '', L.other), oi.b); det.addEventListener('toggle', () => { if (det.open) sm.after(oi.tip); else det.after(oi.tip); });
      const oauth = async (p) => { try { const r = await call('/oauth/start', { provider: p, intent: 'login' }); markReturn(); location.assign(r.url); } catch (e) { say(msg, errText(e), true); } };
      if (showPk) det.append(...mkOpt(L.pk, L.tip.pk, async () => {
        say(msg, '');
        try { await pkLogin(); finish(false); }
        catch (e) { say(msg, e && e.message === 'network' ? L.net : L.pk_fail, true); }   // huỷ, khoá không khớp, hết giờ: một câu, mời thử lại hoặc nhận mã
      }));
      if (has('facebook')) det.append(...mkOpt(L.fb, L.tip.fb, () => oauth('facebook')));
      if (has('yahoo')) det.append(...mkOpt(L.yh, L.tip.yh, () => oauth('yahoo')));
      det.append(...mkOpt(L.link, L.tip.link, async () => {
        const v = email.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { say(msg, L.email_bad, true); email.focus(); return; }
        try { await ensureTurnstile(tsBox); } catch (e) { say(msg, L.ts_fail, true); return; }
        if (!(await waitToken(8000))) { say(msg, L.err.turnstile_required, true); return; }
        try { await call('/login', { email: v, turnstile: tsToken }); say(msg, L.link_sent(v), false); } catch (e) { say(msg, errText(e), true); } finally { resetTurnstile(); }
      }));
      stage.append(det, oi.tip);

      email.addEventListener('focus', () => { if (!laneClosed) ensureTurnstile(tsBox).catch(() => { say(msg, L.ts_fail, true); }); }, { once: true });
      const doSend = async () => {
        const v = email.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { say(msg, L.email_bad, true); email.focus(); return; }
        try { await ensureTurnstile(tsBox); } catch (e) { say(msg, L.ts_fail, true); return; }
        if (!(await waitToken(8000))) { say(msg, L.err.turnstile_required, true); return; }
        send.disabled = true; send.textContent = L.sending; say(msg, '');
        try { await call('/otp/send', { email: v, turnstile: tsToken }); viewCode(v); }
        catch (e) { if (e.message === 'not_available') { showClosed(); } else say(msg, errText(e), true); }
        finally { send.disabled = false; send.textContent = L.send; resetTurnstile(); }
      };
      send.addEventListener('click', doSend);
      email.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); doSend(); } });

      // Nhóm chưa mở (404 not_available): ẩn mọi lối, chỉ còn một câu báo nhẹ; không nạp Google hay Turnstile nữa
      function showClosed() {
        laneClosed = true; dropTurnstile();
        gs.hidden = ms.hidden = det.hidden = true; stage.querySelectorAll('.dpa-or').forEach((e) => { e.hidden = true; });
        if (!stage.querySelector('.dpa-closed')) stage.prepend(mk('p', 'dpa-msg dpa-closed', L.closed));
      }
      if (laneClosed) showClosed(); else if (has('google')) startGoogle(gbox, gmsg, showClosed);
      // Không tự đưa tiêu điểm vào ô email: bước chống máy chỉ nạp khi quý vị chạm vào ô ấy
      setTimeout(() => { try { if (!dlg.contains(document.activeElement)) dlg.focus({ preventScroll: true }); } catch (e) { /* bỏ qua */ } }, 0);
    }

    // Quay lại đúng bài sau khi đi vòng qua hãng (B5 dùng khoá này để trở về đúng hàng)
    function markReturn() { try { if (bai) sessionStorage.setItem('dpt-bai', String(bai).slice(0, 20)); } catch (e) { /* bỏ qua */ } }

    // ---- Google một chạm ----
    async function startGoogle(gbox, gmsg, onClosed) {
      try {
        const n = await call('/gis/nonce', {});
        await loadScript(GIS_SRC);
        if (!current || !gbox.isConnected) return;   // quý vị đã sang bước khác hoặc đóng hộp trong lúc chờ
        const g = root.google && root.google.accounts && root.google.accounts.id;
        if (!g) throw new Error('script');
        g.initialize({
          client_id: n.client_id, nonce: n.nonce, auto_select: false, cancel_on_tap_outside: false, ux_mode: 'popup',
          callback: async (resp) => {
            if (!current || !gbox.isConnected) return;
            try {
              const r = await call('/gis/token', { credential: resp.credential });
              if (r.signed_in) finish(true); else if (r.need_name) viewName(r.token);
            } catch (e) {
              if (!gbox.isConnected) return;
              say(gmsg, errText(e), true);
              if (e.message === 'state_expired' || e.message === 'state_mismatch') { gbox.textContent = ''; startGoogle(gbox, gmsg, onClosed); }
            }
          }
        });
        const w = Math.max(200, Math.min(320, (gbox.clientWidth || 280)));
        g.renderButton(gbox, { type: 'standard', theme: darkSkin() ? 'filled_black' : 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', logo_alignment: 'left', width: w, locale: lang });
      } catch (e) {
        if (!gbox.isConnected) return;
        if (e.message === 'not_available') onClosed(); else say(gmsg, L.g_fail, true);
      }
    }

    // ---- Nhập mã ----
    function viewCode(addr) {
      clearStage(); sub.hidden = false;
      const s = mk('div', 'dpa-sec'), l = labelRow(L.code, L.tip.code);
      const row = mk('div', 'dpa-row'), code = mk('input', 'dpa-in dpa-code'), ok = mk('button', 'dpa-b', L.verify);
      code.type = 'text'; code.inputMode = 'numeric'; code.autocomplete = 'one-time-code'; code.maxLength = 6; code.pattern = '[0-9]{6}'; code.setAttribute('aria-label', L.code); code.placeholder = '······';
      ok.type = 'button'; row.append(code, ok);
      const msg = mk('p', 'dpa-msg', L.sent(addr)); const note = mk('p', 'dpa-note', L.valid);
      const bar = mk('div', 'dpa-row'), rs = mk('button', 'dpa-b dpa-b2', L.resend), ch = mk('button', 'dpa-b dpa-b2', L.change);
      rs.type = 'button'; ch.type = 'button'; rs.disabled = true; bar.append(rs, ch);
      bar.style.marginTop = '10px';
      s.append(l.row, l.tip, row, msg, note, bar);
      stage.append(s);
      mailCooling = 30;
      const tick = () => { if (mailCooling > 0) { rs.disabled = true; rs.textContent = L.resend_in(mailCooling); mailCooling--; } else { rs.disabled = false; rs.textContent = L.resend; clearInterval(resendTimer); } };
      tick(); resendTimer = setInterval(tick, 1000);
      code.addEventListener('input', () => { code.value = code.value.replace(/\D/g, '').slice(0, 6); if (code.value.length === 6) go(); });
      code.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); go(); } });
      let busy = false;
      async function go() {
        if (busy) return;
        if (!/^[0-9]{6}$/.test(code.value)) { say(msg, L.code_bad, true); return; }
        busy = true; ok.disabled = true; say(msg, '');
        try {
          const r = await call('/otp/verify', { email: addr, code: code.value });
          if (r.signed_in) finish(true); else if (r.need_name) viewName(r.token);
        } catch (e) {
          say(msg, errText(e), true);
          if (e.message === 'otp_invalid') { code.value = ''; code.focus(); }
        } finally { busy = false; ok.disabled = false; }
      }
      ok.addEventListener('click', go);
      rs.addEventListener('click', async () => {
        // Gửi lại cần Turnstile mới: quay về bước email (giữ sẵn email) để quý vị qua kiểm tra một lần nữa
        viewMain(addr);
      });
      ch.addEventListener('click', () => viewMain());
      setTimeout(() => { try { code.focus({ preventScroll: true }); } catch (e) { /* bỏ qua */ } }, 0);
    }

    // ---- Hỏi tên hiển thị (người mới) ----
    function viewName(token) {
      clearStage(); sub.hidden = true;
      const s = mk('div', 'dpa-sec'), l = labelRow(L.name_h, L.tip.name);
      const name = mk('input', 'dpa-in'), hint = mk('p', 'dpa-note', L.name_hint);
      name.type = 'text'; name.maxLength = NAME_MAX + 10; name.autocomplete = 'nickname'; name.setAttribute('aria-label', L.name_l); name.placeholder = L.name_l;
      const chk = mk('label', 'dpa-chk'), cb = mk('input'), ack = info(L.tip.ack); cb.type = 'checkbox'; tips.push(ack.b);
      chk.append(cb, mk('span', '', L.name_ack), ack.b);
      const go = mk('button', 'dpa-b dpa-full', L.name_go); go.type = 'button'; go.style.marginTop = '12px';
      const msg = mk('p', 'dpa-msg', ''); msg.hidden = true;
      s.append(l.row, l.tip, name, hint, chk, ack.tip, go, msg);
      stage.append(s);
      const submit = async () => {
        const v = name.value.normalize('NFC').trim().replace(/\s+/g, ' ');
        if (v.length < NAME_MIN || v.length > NAME_MAX) { say(msg, L.name_bad, true); name.focus(); return; }
        if (!cb.checked) { say(msg, L.need_ack, true); return; }
        go.disabled = true; say(msg, '');
        try { await call('/signup', { token, display_name: v, public_name_ack: true }); finish(true); }
        catch (e) { say(msg, errText(e), true); go.disabled = false; }
      };
      go.addEventListener('click', submit);
      name.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); submit(); } });
      setTimeout(() => { try { name.focus({ preventScroll: true }); } catch (e) { /* bỏ qua */ } }, 0);
    }

    // ---- Đóng, bẫy tiêu điểm ----
    function close(done) {
      if (!current) return;
      clearInterval(resendTimer); dropTurnstile();
      document.removeEventListener('keydown', onKey, true);
      ov.remove(); document.body.style.overflow = bodyOverflow;
      current = null;
      if (!done && typeof opts.onCancel === 'function') { try { opts.onCancel(); } catch (e) { /* bỏ qua */ } }
      try { if (prevFocus && prevFocus.focus) prevFocus.focus(); } catch (e) { /* bỏ qua */ }
    }
    function onKey(ev) {
      if (ev.key === 'Escape') {
        const on = tips.filter((b) => b.classList.contains('on'));
        if (on.length) { on.forEach((b) => b._unpin && b._unpin()); ev.stopPropagation(); return; }
        ev.preventDefault(); ev.stopPropagation(); close(false); return;
      }
      if (ev.key !== 'Tab') return;
      const f = Array.from(dlg.querySelectorAll('button:not([disabled]),input:not([disabled]),summary,iframe,[tabindex]:not([tabindex="-1"])')).filter((e) => { const d = e.closest('details:not([open])'); return !(d && e.tagName !== 'SUMMARY') && (e.offsetParent !== null || e === document.activeElement); });   // nội dung của khung gập kín không nhận tiêu điểm
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (!dlg.contains(document.activeElement)) { ev.preventDefault(); first.focus(); }
      else if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    }
    x.addEventListener('click', () => close(false));
    ov.addEventListener('mousedown', (ev) => { if (ev.target === ov) close(false); });
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(ov);

    const api = { close: () => close(false), element: dlg };
    current = { api };
    stage.append(mk('p', 'dpa-note', L.loading));
    call('/me').then((m) => {
      if (!current) return;
      me = m;
      if (m.user) { finish(); return; }   // đã đăng nhập rồi: không hỏi lại
      viewMain();
    }).catch((e) => { if (!current) return; clearStage(); stage.append(mk('p', 'dpa-msg bad', errText(e))); });
    return api;
  }

  root.dptAuth = { open, isOpen: () => !!current };
})(window);
