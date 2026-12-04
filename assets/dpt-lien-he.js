/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
   Khung "Liên hệ để tham gia" gửi thẳng trên trang (Sư duyệt mẫu 04/12/2026, 06:43), dùng ở /dpt/thu-moi/ và
   /dpt/tinh-nguyen/. Nút là liên kết mailto (còn dùng được khi tắt JavaScript); bấm thì mở khung ngay trong hộp
   chứa nó (phần tử có [data-lien-he-box]), không bật ứng dụng thư. Máy chủ: POST /api/dpt/lien-he.
   Bản xem thử (*.pages.dev hoặc ?thu) không có máy chủ: giả gửi thành công, không gọi đi đâu. */
(() => {
  'use strict';
  const DEMO = /\.pages\.dev$/.test(location.hostname) || new URLSearchParams(location.search).has('thu');
  const T = {
    vi: {
      h: 'Liên hệ để tham gia', name: 'Tên hiển thị muốn dùng', nameS: '(pháp danh hoặc biệt danh)',
      email: 'Email để nhận lời mời', note: 'Đôi lời', noteS: '(không bắt buộc)', send: 'Gửi', sending: 'Đang gửi…', cancel: 'Huỷ',
      priv: 'Email chỉ dùng để gửi lời mời, không công khai. Hoặc gửi thư về ',
      okH: 'Đã gửi.', okP: 'Lời mời sẽ được gửi về email vừa ghi. Xin kiểm cả hộp thư rác.',
      demo: 'Bản xem thử: không gửi đi đâu.',
      err: {
        name_required: 'Xin ghi tên hiển thị.', name_short: 'Tên hiển thị cần ít nhất 2 chữ.', name_long: 'Tên hiển thị tối đa 40 chữ.',
        name_chars: 'Tên hiển thị có ký tự không dùng được.', name_email: 'Tên hiển thị không được là email.',
        name_link: 'Tên hiển thị không được là đường dẫn.', name_phone: 'Tên hiển thị không được là số điện thoại.',
        email_required: 'Xin ghi email.', email_invalid: 'Email chưa đúng.', text_too_long: 'Đôi lời tối đa 1.000 chữ.',
        turnstile_required: 'Xin chờ ô kiểm tra chống máy hiện xong.', turnstile_failed: 'Chưa qua bước kiểm tra chống máy. Xin thử lại.',
        too_many: 'Đã gửi nhiều lần. Xin thử lại sau một giờ.', network: 'Không kết nối được máy chủ. Xin thử lại.',
        _: 'Chưa gửi được. Xin thử lại, hoặc gửi thư về contact@dhammaware.org.',
      },
    },
    en: {
      h: 'Get in touch to join', name: 'Display name you would like', nameS: '(Dhamma name or nickname)',
      email: 'Email for the invitation', note: 'A few words', noteS: '(optional)', send: 'Send', sending: 'Sending…', cancel: 'Cancel',
      priv: 'The email is only used to send the invitation and is never shown publicly. Or write to ',
      okH: 'Sent.', okP: 'The invitation will be sent to the email you gave. Please check the spam folder too.',
      demo: 'Preview build: nothing is sent.',
      err: {
        name_required: 'Please enter a display name.', name_short: 'The display name needs at least 2 characters.', name_long: 'The display name can be at most 40 characters.',
        name_chars: 'The display name has characters that cannot be used.', name_email: 'The display name cannot be an email.',
        name_link: 'The display name cannot be a link.', name_phone: 'The display name cannot be a phone number.',
        email_required: 'Please enter an email.', email_invalid: 'The email does not look right.', text_too_long: 'A few words: at most 1,000 characters.',
        turnstile_required: 'Please wait for the anti-bot check to finish.', turnstile_failed: 'The anti-bot check did not pass. Please try again.',
        too_many: 'Sent too many times. Please try again in an hour.', network: 'Cannot reach the server. Please try again.',
        _: 'Could not send. Please try again, or write to contact@dhammaware.org.',
      },
    },
  };
  const L = () => T[(document.documentElement.lang || 'vi').slice(0, 2) === 'en' ? 'en' : 'vi'];
  const el = (tag, attrs, text) => {
    const e = document.createElement(tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  };

  let siteKeyP = null;
  function siteKey() {
    if (DEMO) return Promise.resolve('');
    if (!siteKeyP) siteKeyP = fetch('/api/dpt/me', { credentials: 'same-origin' }).then(r => r.json())
      .then(d => d.turnstile_site_key || '').catch(() => '');
    return siteKeyP;
  }
  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve();
    return new Promise((ok, bad) => {
      const s = el('script', { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', async: '' });
      s.onload = ok; s.onerror = bad; document.head.appendChild(s);
    });
  }

  function open(btn, box) {
    const t = L();
    const keep = Array.from(box.children);
    keep.forEach(c => { c.hidden = true; });
    const f = el('form', { class: 'lh-form', novalidate: '' });
    f.appendChild(el('b', { class: 'lh-h' }, t.h));
    const field = (key, label, small, node) => {
      const lab = el('label', { for: 'lh-' + key }, label + ' ');
      if (small) lab.appendChild(el('small', null, small));
      node.id = 'lh-' + key; node.name = key;
      f.appendChild(lab); f.appendChild(node);
      return node;
    };
    const nameIn = field('display_name', t.name, t.nameS, el('input', { type: 'text', maxlength: '40', autocomplete: 'nickname', required: '' }));
    const mailIn = field('email', t.email, '', el('input', { type: 'email', maxlength: '254', autocomplete: 'email', required: '' }));
    const noteIn = field('note', t.note, t.noteS, el('textarea', { maxlength: '1000', rows: '3' }));
    const ts = el('div', { class: 'lh-ts' }); f.appendChild(ts);
    const row = el('div', { class: 'lh-row' });
    const send = el('button', { type: 'submit', class: 'pri' }, t.send);
    const cancel = el('button', { type: 'button' }, t.cancel);
    row.append(send, cancel); f.appendChild(row);
    const err = el('p', { class: 'lh-err', role: 'alert', hidden: '' }); f.appendChild(err);
    const note = el('p', { class: 'lh-note' }, t.priv);
    note.appendChild(el('a', { href: 'mailto:contact@dhammaware.org' }, 'contact@dhammaware.org'));
    note.appendChild(document.createTextNode('.'));
    f.appendChild(note);
    if (DEMO) f.appendChild(el('p', { class: 'lh-demo' }, t.demo));
    box.appendChild(f);
    nameIn.focus();

    let token = '', widget = null;
    siteKey().then(k => {
      if (!k) return;
      return loadTurnstile().then(() => {
        widget = window.turnstile.render(ts, { sitekey: k, language: L() === T.en ? 'en' : 'vi', callback: v => { token = v; } });
      });
    }).catch(() => {});

    const close = () => { f.remove(); keep.forEach(c => { c.hidden = false; }); btn.focus(); };
    cancel.addEventListener('click', close);
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      err.hidden = true;
      send.disabled = true; send.textContent = t.sending;
      const body = { display_name: nameIn.value, email: mailIn.value, note: noteIn.value, lang: L() === T.en ? 'en' : 'vi', turnstile: token };
      try {
        // Kiểm sơ bộ như máy chủ (rules.js), để báo ngay; máy chủ vẫn kiểm lại đầy đủ.
        const nm = nameIn.value.replace(/\s+/g, ' ').trim();
        if (nm.length < 2) throw new Error(nm ? 'name_short' : 'name_required');
        const em = mailIn.value.trim();
        if (!em) throw new Error('email_required');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) throw new Error('email_invalid');
        if (DEMO) {
          await new Promise(r => setTimeout(r, 400));
        } else {
          let r;
          try {
            r = await fetch('/api/dpt/lien-he', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
          } catch (e) { throw new Error('network'); }
          const d = await r.json().catch(() => ({ ok: false, error: '_' }));
          if (!r.ok || d.ok === false) throw new Error(d.error || '_');
        }
        f.remove();
        const ok = el('div', { class: 'lh-ok', role: 'status' });
        ok.appendChild(el('span', { class: 'c', 'aria-hidden': 'true' }));
        const txt = el('div'); txt.appendChild(el('b', null, t.okH)); txt.appendChild(document.createTextNode(t.okP));
        ok.appendChild(txt); box.appendChild(ok);
      } catch (e) {
        err.textContent = t.err[e.message] || t.err._; err.hidden = false;
        send.disabled = false; send.textContent = t.send;
        token = '';
        if (widget != null && window.turnstile) { try { window.turnstile.reset(widget); } catch (x) {} }
      }
    });
  }

  document.addEventListener('click', (ev) => {
    const btn = ev.target.closest && ev.target.closest('[data-lien-he]');
    if (!btn) return;
    const box = btn.closest('[data-lien-he-box]');
    if (!box || box.querySelector('.lh-form')) return;
    ev.preventDefault();
    open(btn, box);
  });
})();
