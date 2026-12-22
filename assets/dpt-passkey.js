/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
   DhammaPāṭha · xem danh sách và xoá Passkey (B6 - P4). Chỉ hiện khi tài khoản đang hoạt động và cổng Passkey đã mở
   (/me trả passkey_open). Máy chủ: workers/dpt-api/src/passkey.js (/passkey/list, /passkey/remove), chỉ trả Passkey của
   chính người đăng nhập, không trả khoá. Dùng chung máy gọi, người đăng nhập, ngôn ngữ của assets/dpt-tnv.js (window.dptTnv).
   Quy tắc: mọi chữ đưa vào trang bằng textContent; không localStorage; không tên máy. */
(() => {
  'use strict';
  const H = () => window.dptTnv;
  if (!H()) return;
  const $ = (id) => document.getElementById(id);
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  const T = {
    vi: {
      h: 'Đăng nhập bằng Passkey',
      intro: 'Passkey cho phép quý vị vào bằng vân tay, khuôn mặt hoặc khoá màn hình của thiết bị. Khi tài khoản đang hoạt động, quý vị có thể xoá bất cứ lúc nào.',
      email: 'Đăng nhập bằng mã gửi qua email vẫn luôn dùng được.',
      none: 'Chưa có Passkey nào được lưu.', loading: 'Đang tải danh sách…',
      item: (n) => `Passkey ${n}`, made: (d) => `tạo ngày ${d}`, used: (d) => `dùng gần nhất ngày ${d}`, never: 'chưa dùng lần nào',
      tr: { internal: 'trong máy', usb: 'khoá USB', hybrid: 'điện thoại hoặc máy khác', nfc: 'NFC', ble: 'Bluetooth' },
      rm: 'Xoá', ask: 'Xoá Passkey này?', yes: 'Xoá', no: 'Giữ lại', done: 'Đã xoá Passkey.',
      errList: 'Chưa tải được danh sách Passkey. Xin thử lại sau.', errRm: 'Chưa xoá được Passkey này. Xin thử lại sau.',
      tips: {
        pk_h: 'Passkey là một khoá nằm trên thiết bị của quý vị. DhammaPāṭha chỉ giữ khoá công khai, mã nhận dạng của khoá, ngày tạo, lần dùng gần nhất và loại kết nối do trình duyệt gợi ý; không lưu tên máy. Vân tay, khuôn mặt và khoá riêng không rời khỏi máy.',
        pk_remove: 'Bấm để xoá Passkey này khỏi DhammaPāṭha. Thiết bị của quý vị có thể còn giữ bản của nó; quý vị xoá thêm ở phần Passkey trong cài đặt thiết bị nếu muốn.',
        pk_email: 'Mã gửi qua email vẫn dùng được dù quý vị có hay không có Passkey.'
      }
    },
    en: {
      h: 'Signing in with a passkey',
      intro: 'A passkey lets you sign in with your fingerprint, face or screen lock. While your account is active, you can remove it at any time.',
      email: 'Signing in with a code sent by email is always available.',
      none: 'No passkey has been saved.', loading: 'Loading the list…',
      item: (n) => `Passkey ${n}`, made: (d) => `created ${d}`, used: (d) => `last used ${d}`, never: 'never used',
      tr: { internal: 'built in', usb: 'USB key', hybrid: 'phone or another device', nfc: 'NFC', ble: 'Bluetooth' },
      rm: 'Remove', ask: 'Remove this passkey?', yes: 'Remove', no: 'Keep', done: 'The passkey has been removed.',
      errList: 'The list of passkeys could not be loaded. Please try again later.', errRm: 'This passkey could not be removed. Please try again later.',
      tips: {
        pk_h: 'A passkey is a key that stays on your device. DhammaPāṭha keeps only the public key, its identifier, the date it was created, the time it was last used and the kind of connection the browser suggests; it stores no device name. Your fingerprint, face and private key never leave your device.',
        pk_remove: 'Press to remove this passkey from DhammaPāṭha. Your device may still hold its own copy; you can remove that in the passkey settings of the device.',
        pk_email: 'A code sent by email works whether or not you have a passkey.'
      }
    }
  };
  const L = () => T[H().lang()] || T.vi;
  const lc = () => (H().lang() === 'vi' ? 'vi-VN' : 'en-GB');
  const dstr = (ms) => new Date(ms).toLocaleDateString(lc());
  H().addTips(T.vi.tips, T.en.tips);
  const info = (k) => H().info(k);

  let box = null, note = null, busy = false;

  function build() {
    const card = mk('section', 'tnv-card pk-card'); card.id = 'pk-card'; card.hidden = true; card.setAttribute('aria-labelledby', 'pk-h');
    const h = mk('h3', '', ''); h.id = 'pk-h'; h.append(mk('span', '', ''), info('pk_h'));
    box = mk('div', 'pk-list'); note = mk('p', 'tnv-small pk-note'); note.setAttribute('role', 'status');
    const em = mk('p', 'tnv-small pk-email'); em.append(mk('span', '', ''), info('pk_email'));
    card.append(h, mk('p', 'tnv-small pk-intro'), box, note, em);
    $('v-work').append(card);
    return card;
  }
  const card = () => $('pk-card') || build();

  function label(p, i) {
    const C = L(), t = (p.transports || []).find((x) => C.tr[x]);
    return C.item(i + 1) + (t ? ' · ' + C.tr[t] : '');
  }
  function row(p, i) {
    const C = L(), r = mk('div', 'pk-row'), main = mk('div', 'pk-main');
    main.append(mk('b', '', label(p, i)),
      mk('span', 'tnv-small', [C.made(dstr(p.created_at)), p.last_used_at ? C.used(dstr(p.last_used_at)) : C.never].join(' · ')));
    const act = mk('div', 'pk-act'), rm = mk('button', 'btn btn-2 btn-s', C.rm); rm.type = 'button';
    rm.addEventListener('click', () => {
      const q = mk('span', 'pk-ask', C.ask), y = mk('button', 'btn btn-s', C.yes), n = mk('button', 'btn btn-2 btn-s', C.no);
      y.type = n.type = 'button';
      n.addEventListener('click', () => act.replaceChildren(rm, info('pk_remove')));
      y.addEventListener('click', () => remove(p.id, y));
      act.replaceChildren(q, y, n);
    });
    act.append(rm, info('pk_remove')); r.append(main, act); return r;
  }
  function draw(list) {
    const C = L(), c = card();
    c.querySelector('#pk-h span').textContent = C.h;
    c.querySelector('.pk-intro').textContent = C.intro;
    c.querySelector('.pk-email span').textContent = C.email;
    box.replaceChildren(...(list.length ? list.map(row) : [mk('p', 'tnv-small', C.none)]));
  }
  async function load(keepNote) {
    const c = card(); if (!keepNote) note.textContent = '';
    if (!box.children.length) box.replaceChildren(mk('p', 'tnv-small', L().loading));
    try { draw((await H().api('/passkey/list', {})).passkeys || []); }
    catch (e) { box.replaceChildren(); note.textContent = L().errList; note.classList.add('bad'); }
    c.hidden = false;
  }
  async function remove(id, btn) {
    if (busy) return; busy = true; btn.disabled = true; note.classList.remove('bad');
    try { await H().api('/passkey/remove', { id }); busy = false; note.textContent = L().done; await load(true); }
    catch (e) { busy = false; btn.disabled = false; note.textContent = L().errRm; note.classList.add('bad'); }
  }

  // Hiện khi khung việc hiện, tài khoản đang hoạt động và cổng Passkey mở; ẩn lại khi một điều kiện mất.
  let shown = false;
  function sync() {
    const me = H().me(), on = !$('v-work').hidden && me && me.status === 'active' && H().passkeyOpen();
    if (on && !shown) { shown = true; load(); }
    else if (!on && shown) { shown = false; const c = $('pk-card'); if (c) c.hidden = true; }
  }
  new MutationObserver(sync).observe($('v-work'), { attributes: true, attributeFilter: ['hidden'] });
  sync();
})();
