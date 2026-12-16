/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
   Khung "Góp sức rà soát" gửi thẳng trên trang (Sư duyệt mẫu 04/12/2026, 06:43), dùng ở /dpt/invitation/ và
   /dpt/contribute/. Nút là liên kết mailto (còn dùng được khi tắt JavaScript); bấm thì mở khung ngay trong hộp
   chứa nó (phần tử có [data-lien-he-box]), không bật ứng dụng thư. Máy chủ: POST /api/dpt/lien-he.
   Bản xem thử (*.pages.dev hoặc ?thu) không có máy chủ: giả gửi thành công, không gọi đi đâu. */
(() => {
  'use strict';
  const DEMO = /\.pages\.dev$/.test(location.hostname) || new URLSearchParams(location.search).has('thu');
  const T = {
    vi: {
      h: 'Góp sức rà soát', name: 'Tên hiển thị muốn dùng', nameS: '(pháp danh hoặc biệt danh)',
      email: 'Email', note: 'Đôi lời', noteS: '(không bắt buộc)', send: 'Gửi', sending: 'Đang gửi…', cancel: 'Huỷ',
      priv: 'Email chỉ dùng để trả lời và gửi liên kết vào việc, không công khai. Hoặc gửi thư về ',
      okFail: 'Lời nhắn đã tới, nhưng thư có nút "Vào làm quen" chưa gửi đi được. Máy sẽ tự thử lại trong vòng một giờ; xin quý vị xem giúp hộp thư và mục thư rác sau đó.', okH: 'Đã gửi.', okP: 'Một thư có nút "Vào làm quen" vừa được gửi về email ấy. Bấm nút để làm quen ba hàng mẫu, không chấm điểm, rồi đến hàng thật. Liên kết dùng được trong 7 ngày; nếu chưa thấy thư, xin quý vị xem giúp mục thư rác.',
      demo: 'Bản xem thử: không gửi đi đâu.', info: 'Hướng dẫn',
      tips: {
        join: 'Mở trang Việc cần làm: đăng nhập bằng Google, Yahoo, Facebook hoặc liên kết gửi qua email, không mật khẩu. Người mới làm quen ba hàng mẫu rồi rà hàng thật.',
        ask: 'Mở khung hỏi ngay trên trang này, không mở ứng dụng thư. Thư chuyển tới contact@dhammaware.org; người gửi nhận ngay một thư có nút vào làm quen (7 ngày).',
        open: 'Mở khung ngay trên trang này để ghi tên hiển thị và email. Không mở ứng dụng thư, không cần thiết lập gì. Quản trị sẽ gửi lời mời về email ấy.',
        row: 'Xin mời sang trang Người rà soát: đăng nhập bằng Google, Yahoo, Facebook hoặc email, người mới làm quen ba hàng mẫu, không chấm điểm, rồi rà hàng thật. Người đã tham gia được đưa tới bài này.',
        end: 'Xin mời sang trang Người rà soát để đăng nhập. Người mới làm quen ba hàng mẫu, không chấm điểm, rồi rà hàng thật. Người đã tham gia được đưa tới bài này.',
        work: 'Trang làm việc của người góp sức. Đã có liên kết mời hoặc đã tham gia thì vào thẳng đây để đăng nhập và làm tiếp.',
        letter: 'Thư mời cùng làm: DhammaPāṭha là gì, ai có thể tham gia và cách tham gia.',
        name: 'Tên sẽ hiện cạnh những chỗ sửa được chấp nhận. Dùng pháp danh hoặc biệt danh, 2 đến 40 chữ. Không dùng email, số điện thoại hay đường dẫn.',
        email: 'Thư trả lời và liên kết vào việc được gửi về địa chỉ này. Email không công khai.',
        note: 'Không bắt buộc. Có thể ghi biết Pāli tới đâu, muốn rà bộ kinh nào, thường rảnh lúc nào.',
        send: 'Gửi: chuyển thư tới contact@dhammaware.org, có bước kiểm tra chống máy. Huỷ: đóng khung, không gửi gì.',
      },
      err: {
        name_required: 'Xin quý vị ghi tên hiển thị.', name_short: 'Tên hiển thị cần ít nhất 2 chữ; xin quý vị ghi thêm.', name_long: 'Tên hiển thị tối đa 40 chữ; xin quý vị rút gọn giúp.',
        name_chars: 'Tên hiển thị có ký tự chưa dùng được; xin quý vị đổi sang chữ khác giúp.', name_email: 'Tên hiển thị sẽ hiện công khai, nên xin quý vị chọn một tên không phải địa chỉ email.',
        name_link: 'Tên hiển thị sẽ hiện công khai, nên xin quý vị chọn một tên không phải đường dẫn.', name_phone: 'Tên hiển thị sẽ hiện công khai, nên xin quý vị chọn một tên không phải số điện thoại.',
        email_required: 'Xin quý vị ghi địa chỉ email để nhận thư trả lời.', email_invalid: 'Địa chỉ email chưa đúng dạng, xin quý vị xem lại giúp.', text_too_long: 'Đôi lời tối đa 1.000 chữ; xin quý vị rút gọn giúp.',
        turnstile_required: 'Ô kiểm tra chống máy chưa hiện xong; xin quý vị chờ giây lát.', turnstile_failed: 'Bước kiểm tra chống máy chưa qua; xin quý vị thử lại.',
        too_many: 'Quý vị đã gửi nhiều lần trong thời gian ngắn; xin thử lại sau một giờ.', network: 'Chưa kết nối được với máy chủ; xin quý vị kiểm tra mạng rồi thử lại sau ít phút.',
        _: 'Chưa gửi được. Xin quý vị thử lại sau ít phút, hoặc gửi thư về contact@dhammaware.org.',
      },
    },
    en: {
      h: 'Help with the review', name: 'Display name you would like', nameS: '(Dhamma name or nickname)',
      email: 'Email', note: 'A few words', noteS: '(optional)', send: 'Send', sending: 'Sending…', cancel: 'Cancel',
      priv: 'The email is only used to reply and send the link to start, and is never shown publicly. Or write to ',
      okFail: 'Your note arrived, but the message with the "Get started" button could not be sent yet. It will be retried automatically within an hour; kindly check your inbox and spam folder later.', okH: 'Sent.', okP: 'A message with a "Get started" button has just been sent to that email. Press it to try three sample rows, with no score, and real rows follow. The link is valid for 7 days; if the message is not there, kindly check the spam folder.',
      demo: 'Preview build: nothing is sent.', info: 'Help',
      tips: {
        join: 'Opens the work page: sign in with Google, Yahoo, Facebook or an email link, no password. If you are new, three sample rows come first, then real rows.',
        ask: 'Opens a form right on this page, no mail app. The message goes to contact@dhammaware.org; you also get a message with a start button right away (7 days).',
        open: 'Opens a form right on this page for your display name and email. No mail app opens and nothing needs setting up. An admin will send the invitation to that email.',
        row: 'You are welcome to go to the reviewers page: sign in with Google, Yahoo, Facebook or email, and if you are new, try three sample rows, with no score, before real rows. If you have joined, it takes you to this sutta.',
        end: 'You are welcome to go to the reviewers page to sign in. If you are new, three sample rows come first, with no score, then real rows. If you have joined, it takes you to this sutta.',
        work: 'The contributors\' work page. If you already have an invitation link or have joined, go straight there to sign in and continue.',
        letter: 'The invitation letter: what DhammaPāṭha is, who can take part and how.',
        name: 'Shown next to your accepted corrections. Use a Dhamma name or nickname, 2 to 40 characters. No email, phone number or link.',
        email: 'The reply and the link to start are sent to this address. The email is never public.',
        note: 'Optional. You might say how much Pāli you know, which collection you would like to review, or when you are usually free.',
        send: 'Send: passes the message to contact@dhammaware.org, with an anti-bot check. Cancel: closes the form without sending anything.',
      },
      err: {
        name_required: 'Kindly enter a display name.', name_short: 'The display name needs at least 2 characters; kindly add a little more.', name_long: 'The display name can be at most 40 characters; kindly shorten it.',
        name_chars: 'The display name has characters that cannot be used; kindly choose another.', name_email: 'The display name is shown publicly, so kindly choose a name that is not an email address.',
        name_link: 'The display name is shown publicly, so kindly choose a name that is not a web address.', name_phone: 'The display name is shown publicly, so kindly choose a name that is not a phone number.',
        email_required: 'Kindly enter an email address so that a reply can reach you.', email_invalid: 'The email address does not look right; kindly check it.', text_too_long: 'A few words: at most 1,000 characters; kindly shorten it.',
        turnstile_required: 'The anti-bot check has not finished appearing; kindly wait a moment.', turnstile_failed: 'The anti-bot check did not pass; kindly try again.',
        too_many: 'Several messages were sent in a short time; kindly try again in an hour.', network: 'Cannot reach the server yet; kindly check the connection and try again in a few minutes.',
        _: 'Could not send. Kindly try again in a few minutes, or write to contact@dhammaware.org.',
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

  // ---- Biểu tượng (i) (Sư dặn 04/12/2026: chỗ nào người dùng can thiệp được đều có (i), rê chuột là hiểu).
  // Cùng cách với .tnv-i của trang Việc cần làm: rê chuột hiện, chạm hoặc bấm thì ghim, chạm chỗ khác hoặc Esc thì đóng.
  // Lớp riêng (.lh-i) để không lẫn với chữ hướng dẫn của dpt-tnv.js. Chữ đưa vào bằng textContent.
  const infoBtn = (key) => { const b = el('button', { type: 'button', class: 'lh-i', 'data-lh-i': key, 'aria-label': L().info }, 'i'); return b; };
  let tipEl = null, tipFor = null, tipPinned = false;
  function tipHide() { if (tipEl) tipEl.remove(); if (tipFor) tipFor.classList.remove('on'); tipEl = tipFor = null; tipPinned = false; }
  function tipShow(btn) {
    const txt = L().tips[btn.getAttribute('data-lh-i')]; if (!txt) return;
    tipHide(); tipFor = btn; btn.classList.add('on');
    tipEl = el('div', { class: 'lh-tip', role: 'tooltip' }, txt);
    document.body.appendChild(tipEl);
    const r = btn.getBoundingClientRect(), w = tipEl.offsetWidth, vw = document.documentElement.clientWidth;
    tipEl.style.left = Math.max(8, Math.min(window.scrollX + r.left - 12, window.scrollX + vw - w - 8)) + 'px';
    const below = r.bottom + 8 + tipEl.offsetHeight <= document.documentElement.clientHeight;
    tipEl.style.top = (window.scrollY + (below ? r.bottom + 8 : r.top - tipEl.offsetHeight - 8)) + 'px';
  }
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('.lh-i[data-lh-i]');
    if (!b) { if (!(ev.target.closest && ev.target.closest('.lh-tip'))) tipHide(); return; }
    ev.preventDefault(); ev.stopPropagation();
    if (tipFor === b && tipPinned) return tipHide();
    tipShow(b); tipPinned = true;
  }, true);
  document.addEventListener('mouseover', (ev) => {
    const b = ev.target.closest && ev.target.closest('.lh-i[data-lh-i]');
    if (b && b !== tipFor && !tipPinned) tipShow(b);
  });
  document.addEventListener('mouseout', (ev) => {
    const b = ev.target.closest && ev.target.closest('.lh-i[data-lh-i]');
    if (b && b === tipFor && !tipPinned) tipHide();
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') tipHide(); });
  window.addEventListener('scroll', () => { if (!tipPinned) tipHide(); }, { passive: true });
  // Nút có sẵn trên trang: phần tử có data-lh-tip="<khoá>" được gắn (i) ngay sau nó.
  function markStatic() {
    // Nút và (i) bọc chung một khối để (i) không bị rớt xuống dòng riêng.
    document.querySelectorAll('[data-lh-tip]').forEach((e) => {
      if (e.parentElement && e.parentElement.classList.contains('lh-wrap')) return;
      const w = el('span', { class: 'lh-wrap' });
      e.parentNode.insertBefore(w, e); w.appendChild(e); w.appendChild(infoBtn(e.getAttribute('data-lh-tip')));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', markStatic); else markStatic();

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
    const field = (key, label, small, node, tip) => {
      const lab = el('label', { for: 'lh-' + key }, label + ' ');
      if (small) lab.appendChild(el('small', null, small));
      if (tip) lab.appendChild(infoBtn(tip));
      node.id = 'lh-' + key; node.name = key;
      f.appendChild(lab); f.appendChild(node);
      return node;
    };
    const nameIn = field('display_name', t.name, t.nameS, el('input', { type: 'text', maxlength: '40', autocomplete: 'nickname', required: '' }), 'name');
    const mailIn = field('email', t.email, '', el('input', { type: 'email', maxlength: '254', autocomplete: 'email', required: '' }), 'email');
    const noteIn = field('note', t.note, t.noteS, el('textarea', { maxlength: '1000', rows: '3' }), 'note');
    if (box.getAttribute('data-lh-note')) noteIn.value = box.getAttribute('data-lh-note');   // trang kinh: bài và đoạn người ấy muốn rà
    const ts = el('div', { class: 'lh-ts' }); f.appendChild(ts);
    const row = el('div', { class: 'lh-row' });
    const send = el('button', { type: 'submit', class: 'pri' }, t.send);
    const cancel = el('button', { type: 'button' }, t.cancel);
    row.append(send, cancel, infoBtn('send')); f.appendChild(row);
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

    const close = () => { tipHide(); f.remove(); keep.forEach(c => { c.hidden = false; }); btn.focus(); };
    cancel.addEventListener('click', close);
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      err.hidden = true;
      send.disabled = true; send.textContent = t.sending;
      const body = { display_name: nameIn.value, email: mailIn.value, note: noteIn.value, lang: L() === T.en ? 'en' : 'vi', turnstile: token };
      let okFail = false;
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
          if (d.invite_failed) okFail = true;
        }
        tipHide(); f.remove();
        const ok = el('div', { class: 'lh-ok', role: 'status' });
        ok.appendChild(el('span', { class: 'c', 'aria-hidden': 'true' }));
        const txt = el('div'); txt.appendChild(el('b', null, t.okH)); txt.appendChild(document.createTextNode(okFail ? t.okFail : t.okP));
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
