/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
   DhammaPāṭha · rà soát tại chỗ trên trang kinh (B5, mẫu Sư duyệt 17/12/2026). dpt.js nạp tệp này lúc quý vị chạm vào một chữ máy nghi
   (.fq), cùng dpt-word.js, dpt-fix.js, dpt-auth.js. Chỉ nạp khi /api/dpt/me báo inline_open. Chạm xem gợi ý thì chưa đăng nhập và chưa giữ hàng;
   khi bấm Lưu: chưa đăng nhập thì mở hộp xác nhận (dpt-auth.js), rồi nhận đúng hàng (/tasks/claim-row, giữ 30 phút), rồi gửi MỘT lượt cho cả hàng.
   Không sửa lời kinh hay lời dịch: bản gửi chỉ khác bản máy ở từng chữ đơn, máy chủ kiểm lại. Chữ vào trang bằng textContent. Không localStorage.
   Gọi: window.dptReview.open({ el, pali, vi, c3, sutta, label, no, nth }). */
(function (root) {
  'use strict';
  const W = root.dptWord, F = root.dptFix;
  const API = '/api/dpt';
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; };
  const uiLang = () => (document.documentElement.getAttribute('data-ui') === 'en' ? 'en' : 'vi');

  const T = {
    vi: {
      head: (w) => `Chữ máy nghi: “${w}”`, close: 'Đóng', pali_l: 'Câu Pāli của hàng', ev_l: 'Lý do máy nghi',
      pick: 'Máy gợi ý từ câu Pāli, quý vị chọn một chữ:', none: 'Máy chưa tìm được gợi ý chắc chắn trong câu Pāli.',
      ev: (x) => `trong hàng này: ${x}`, ed_type: 'Hoặc gõ chữ khác', ed_one: '✗ Xin gõ một chữ.', ed_noev: '✗ Không thấy chữ này trong Pāli của hàng, hoặc quá khác chữ đang mở.',
      ed_typed_ok: (x) => `✓ khớp “${x}” trong câu Pāli`, ed_nocase: 'Hoa, thường theo bản dịch:',
      use: 'Dùng chữ này', keep: 'Giữ như cũ', now: (x) => `Đã chọn: ${x}`, kept: 'Giữ như cũ',
      lock: 'Chữ Việt thường. DhammaPāṭha chỉ rà tên riêng và chữ Pāli viết sai dấu; lời dịch của Hòa thượng Thích Minh Châu được giữ nguyên.',
      words_l: 'Các chữ máy nghi trong hàng này:', rest: (n) => `Còn ${n} chữ nghi khác trong hàng này chưa xem.`,
      why_h: 'Vì sao quý vị đổi chữ?', why: { diacritic: 'Dấu chưa đúng', typo: 'Gõ nhầm', pali_form: 'Theo chữ Pāli', other: 'Lý do khác' }, why_need: 'Xin chọn một lý do ngắn.',
      nd_h: 'Ghi chú và nghi ngờ (tuỳ chọn)', nd_text: 'Vài chữ (tuỳ chọn)', doubt: 'Ghi nghi ngờ', doubted: 'Đã ghi vào khung ghi chú của hàng.',
      save: 'Lưu cho hàng này', saving: 'Đang lưu…', sent: 'Đã gửi · chờ kiểm', thanks: 'Đã gửi. Người kiểm sẽ xem lại hàng này.',
      newc_wait: 'Quý vị đã gửi 10 hàng đầu tiên. Người kiểm sẽ xem qua để cùng giữ nhịp rà soát rồi máy mở tiếp hàng mới; xin cảm ơn quý vị đã dành thời gian.',
      tip: {
        word: 'Máy nghi chữ này vì nó khác với chữ trong câu Pāli của hàng. Quý vị chọn chữ gợi ý, gõ chữ khác, hoặc giữ như cũ. Lời dịch không bị sửa ở đây; chỉ chữ nước ngoài này.',
        pali: 'Chữ tô vàng trong câu là chỗ máy cho là tương ứng. Máy không chắc thì không tô.',
        pick: 'Mỗi chữ gợi ý lấy từ chính câu Pāli của hàng; bên cạnh là dạng trong câu mà chữ ấy xuất phát. Máy không đoán chữ ngoài câu.',
        type: 'Chỉ dùng khi máy chưa gợi ý đúng. Chữ gõ phải có trong câu Pāli của hàng và không quá xa chữ đang mở; máy kiểm ngay khi gõ. Hoa, thường tự theo bản dịch.',
        use: 'Ghi chữ đã chọn cho chỗ này. Chưa gửi gì cho đến khi quý vị bấm “Lưu cho hàng này”.',
        keep: 'Quý vị thấy chữ này đã đúng. Chữ được giữ nguyên, và máy tính là quý vị đã xem chữ này.',
        why: 'Chọn một nhóm cho lý do đổi chữ. Chỉ người kiểm thấy, để tổng hợp; không công khai.',
        note: 'Vài chữ giải thích nếu quý vị muốn. Người kiểm lượt hai có thể đọc.',
        doubt: 'Ghi chữ này vào khung nghi ngờ của hàng. Không chặn việc gửi và không đổi chữ nào.',
        save: 'Gửi cả hàng này một lượt. Nút sáng khi mọi chữ máy nghi trong hàng đã được xem. Lần đầu, trang sẽ hỏi xác nhận một lần.',
        words: 'Một hàng có thể có nhiều chữ máy nghi. Bấm một chữ để xem; dấu ✓ là chữ đã xem.'
      },
      err: {
        bad_row: 'Chưa nhận ra hàng này. Xin tải lại trang.', row_not_found: 'Hàng này không nằm trong danh sách cần rà soát.', row_ambiguous: 'Chưa xác định được đúng hàng. Xin tải lại trang.',
        row_taken: 'Hàng này đang có người khác xem. Xin thử lại sau ít phút.', row_done: 'Hàng này đã có người rà xong. Xin cảm ơn quý vị.', row_flagged: 'Hàng này đang chờ xem lại cách chia đoạn nên chưa nhận sửa chữ.',
        already_submitted: 'Quý vị đã gửi hàng này rồi.', daily_cap: 'Hôm nay quý vị đã gửi đủ số hàng. Xin hẹn quý vị ngày mai.', newcomer_wait: null,
        welcome_required: 'Xin vào trang “Việc của quý vị” để làm quen trước.', not_available: 'Cách này chưa mở. Xin quý vị thử lại sau.', locked: 'Tài khoản này đã khoá.', paused: 'Tài khoản đang tạm dừng.',
        reason_required: 'Xin chọn một lý do ngắn cho chữ đã sửa.', not_claimed: 'Việc này đã quá giờ giữ. Xin bấm Lưu lại một lần nữa.',
        word_locked: 'Chữ Việt thường không đổi được.', word_case: 'Chữ hoa, chữ thường phải giữ như bản dịch.', word_no_evidence: 'Có chữ đổi không thấy trong câu Pāli của hàng hoặc quá khác chữ gốc.',
        proposal_required: 'Xin đổi ít nhất một chữ, hoặc giữ như cũ.', proposal_unchanged: 'Chưa đổi chữ nào.', proposal_locked: 'Câu đã khoá. Xin tải lại trang.',
        mismatch: 'Bản máy của hàng đã đổi so với trang đang mở. Xin tải lại trang rồi thử lại.', too_many: 'Thử nhiều lần quá. Xin chờ một lúc.', network: 'Chưa kết nối được. Xin thử lại.'
      }
    },
    en: {
      head: (w) => `Word the machine doubts: “${w}”`, close: 'Close', pali_l: 'The Pāli sentence of this row', ev_l: 'Why the machine doubts it',
      pick: 'Suggestions from the Pāli sentence; please choose one:', none: 'The machine found no confident suggestion in the Pāli sentence.',
      ev: (x) => `in this row: ${x}`, ed_type: 'Or type another word', ed_one: '✗ Please type one word.', ed_noev: '✗ This word is not in the Pāli of the row, or too far from the open word.',
      ed_typed_ok: (x) => `✓ matches “${x}” in the Pāli sentence`, ed_nocase: 'Capitals as in the translation:',
      use: 'Use this word', keep: 'Keep as it was', now: (x) => `Chosen: ${x}`, kept: 'Kept as it was',
      lock: 'An ordinary Vietnamese word. DhammaPāṭha only reviews names and Pāli words with wrong diacritics; Venerable Thích Minh Châu’s translation stays as it is.',
      words_l: 'Words the machine doubts in this row:', rest: (n) => `${n} more doubted word(s) in this row not yet looked at.`,
      why_h: 'Why are you changing this word?', why: { diacritic: 'Diacritic not right', typo: 'Typing slip', pali_form: 'To match the Pāli', other: 'Another reason' }, why_need: 'Please choose one short reason.',
      nd_h: 'Notes and doubts (optional)', nd_text: 'A few words (optional)', doubt: 'Note a doubt', doubted: 'Added to the note box of this row.',
      save: 'Save for this row', saving: 'Saving…', sent: 'Sent · awaiting check', thanks: 'Sent. A checker will look at this row.',
      newc_wait: 'You have sent your first 10 rows. A checker will look them over to keep the pace together, then the machine opens more rows; thank you for your time.',
      tip: {
        word: 'The machine doubts this word because it differs from the Pāli sentence of the row. Choose a suggestion, type another word, or keep it. The translation is not edited here; only this foreign word.',
        pali: 'The word in yellow is where the machine thinks it matches. If it is not sure, nothing is highlighted.',
        pick: 'Each suggestion comes from the Pāli sentence of this row; beside it is the form in the sentence it comes from. The machine does not guess words outside the sentence.',
        type: 'Only when no suggestion is right. The typed word must be in the Pāli sentence of the row and not too far from the open word; the machine checks as you type. Capitals follow the translation.',
        use: 'Records the chosen word for this place. Nothing is sent until you press “Save for this row”.',
        keep: 'You find this word already right. It stays as it is, and counts as looked at.',
        why: 'Pick one group for the reason. Only checkers see it, for totals; it is not public.',
        note: 'A few words of explanation if you wish. The second checker can read it.',
        doubt: 'Adds this word to the row’s doubt box. It does not block sending and changes no word.',
        save: 'Sends this whole row at once. The button lights up when every doubted word in the row has been looked at. The first time, the page asks you to confirm once.',
        words: 'A row can have several doubted words. Tap one to open it; ✓ marks a word already looked at.'
      },
      err: {
        bad_row: 'This row was not recognised. Please reload the page.', row_not_found: 'This row is not on the list to review.', row_ambiguous: 'The exact row could not be identified. Please reload the page.',
        row_taken: 'Someone else is looking at this row. Please try again in a few minutes.', row_done: 'This row has already been reviewed. Thank you.', row_flagged: 'This row is waiting for its paragraph split to be checked, so word edits are not taken yet.',
        already_submitted: 'You have already sent this row.', daily_cap: 'You have sent today’s number of rows. See you tomorrow.', newcomer_wait: null,
        welcome_required: 'Please open “Your reviews” to get started first.', not_available: 'This is not open yet. Please try again later.', locked: 'This account is locked.', paused: 'The account is paused.',
        reason_required: 'Please choose one short reason for the changed word.', not_claimed: 'Your hold on this row has expired. Please press Save once more.',
        word_locked: 'An ordinary Vietnamese word cannot be changed.', word_case: 'Capitals must stay as in the translation.', word_no_evidence: 'A changed word is not in the Pāli sentence of the row or is too far from the original.',
        proposal_required: 'Please change at least one word, or keep as it was.', proposal_unchanged: 'No word was changed.', proposal_locked: 'The sentence is locked. Please reload the page.',
        mismatch: 'The machine text of this row has changed since this page loaded. Please reload and try again.', too_many: 'Too many tries. Please wait a while.', network: 'Could not connect. Please try again.'
      }
    }
  };

  async function call(path, body) {
    const opt = body === undefined ? { method: 'GET', credentials: 'same-origin' }
      : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    let r;
    try { r = await fetch(API + path, opt); } catch (e) { throw new Error('network'); }
    const d = await r.json().catch(() => ({ ok: false, error: 'http_' + r.status }));
    if (!r.ok || d.ok === false) { const er = new Error(d.error || 'http_' + r.status); er.data = d; throw er; }
    return d;
  }

  // Các hàng đang mở thẻ, giữ trạng thái chữ đã chọn: khoá "mã bài|số hàng".
  const open = new Map();

  function info(L, text) {
    const b = mk('button', 'dpf-i', 'i'), tip = mk('p', 'dpf-tip', text); b.type = 'button'; tip.hidden = true;
    b.setAttribute('aria-label', uiLang() === 'en' ? 'Explain' : 'Giải thích');
    let pinned = false;
    const show = () => { tip.hidden = false; b.classList.add('on'); }, hide = () => { if (!pinned) { tip.hidden = true; b.classList.remove('on'); } };
    b.addEventListener('mouseenter', show); b.addEventListener('mouseleave', hide); b.addEventListener('focus', show); b.addEventListener('blur', hide);
    b.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); pinned = !pinned; if (pinned) show(); else { tip.hidden = true; b.classList.remove('on'); } });
    b._unpin = () => { pinned = false; tip.hidden = true; b.classList.remove('on'); };
    return { b, tip };
  }

  // Chữ máy (cột 3) của hàng, bỏ số đoạn.
  function machineWords(c3) {
    const t = c3.querySelector('.c3t'); if (!t) return null;
    const n = t.querySelector('.n'), fqs = Array.from(t.querySelectorAll('.fq'));
    const textBefore = (el) => { const r = document.createRange(); if (n) r.setStartAfter(n); else r.setStart(t, 0); r.setEndBefore(el); return r.toString(); };
    const wordCount = (s) => W.words(s).length;
    return fqs.map((el) => ({ el, n: wordCount(textBefore(el)), text: el.textContent.trim(), marked: true, tip: el.getAttribute('title') || '' }));
  }

  function openCard(o) {
    const L = T[uiLang()], key = o.sutta + '|' + o.label;
    const prev = open.get(key);
    const words = machineWords(o.c3);
    if (!words || !words.length) return;
    let st = prev;
    if (!st) { st = { key, edits: new Map(), seen: new Set(), reason: null, note: null, doubts: [], card: null, sel: 0, busy: false }; open.set(key, st); }
    st.sel = Math.max(0, Math.min(words.length - 1, o.nth || 0));
    if (st.card) st.card.remove();
    const paliText = F ? Array.from(o.pali.querySelectorAll('.sg')).map((x) => x.textContent).join(' ') || o.pali.textContent : o.pali.textContent;
    const card = mk('section', 'dpf'); card.setAttribute('role', 'region'); st.card = card;
    card.setAttribute('aria-label', L.head(words[st.sel].text));
    const tipsBtns = [];
    const withTip = (host, text) => { const i = info(L, text); tipsBtns.push(i.b); host.append(i.b); return i.tip; };

    function render() {
      const w = words[st.sel], base = w.text;
      F.clearHighlight(o.pali);
      card.textContent = '';
      const hd = mk('div', 'dpf-h'), x = mk('button', 'dpf-x', '×'); x.type = 'button'; x.setAttribute('aria-label', L.close);
      hd.append(mk('b', '', L.head(base))); const t1 = withTip(hd, L.tip.word); hd.append(x); card.append(hd, t1);
      x.addEventListener('click', () => { closeCard(); });
      // Nhiều chữ nghi: thanh chọn chữ, ✓ là đã xem
      if (words.length > 1) {
        const row = mk('div', 'dpf-words'); row.append(mk('span', 'dpf-l', L.words_l));
        const tw = withTip(row, L.tip.words);
        words.forEach((ww, i) => {
          const b = mk('button', 'dpf-chip', ww.text + (st.seen.has(ww.n) || st.edits.has(ww.n) ? ' ✓' : '')); b.type = 'button'; b.setAttribute('aria-pressed', String(i === st.sel));
          b.addEventListener('click', () => { st.sel = i; render(); });
          row.append(b);
        });
        card.append(row, tw);
      }
      // Câu Pāli của hàng: tô chữ tương ứng; ở màn hẹp cột 1 có thể ẩn, nên luôn có đoạn trích ngay trong thẻ
      const px = mk('div', 'dpf-pali'); px.append(mk('span', 'dpf-l', L.pali_l)); const tp = withTip(px, L.tip.pali);
      const ex = mk('p', 'dpf-ex'); ex.lang = 'pi'; F.excerptInto(ex, paliText, base, 150); F.highlight(o.pali, base);
      card.append(px, tp, ex);
      if (w.tip) card.append(mk('p', 'dpf-ev', L.ev_l + ': ' + w.tip));
      const foreign = W.isForeign(base);
      if (!foreign) card.append(mk('p', 'dpf-lock', L.lock));
      let pick = st.edits.has(w.n) ? st.edits.get(w.n) : null, typed = null;
      const use = mk('button', 'dpf-b', L.use), keep = mk('button', 'dpf-b dpf-b2', L.keep), state = mk('p', 'dpf-state'); use.type = keep.type = 'button';
      const paintState = () => { state.textContent = st.edits.has(w.n) ? L.now(st.edits.get(w.n)) : st.seen.has(w.n) ? L.kept : ''; state.hidden = !state.textContent; };
      const sync = () => { const v = typed || pick; use.disabled = !v; card.querySelectorAll('.dpf-cand').forEach((b) => b.setAttribute('aria-pressed', !typed && b.dataset.v === pick ? 'true' : 'false')); };
      if (foreign) {
        const cands = W.candidates(base, paliText, true);
        const lab = mk('div', 'dpf-l2'); lab.append(mk('span', '', cands.length ? L.pick : L.none)); const tk = withTip(lab, L.tip.pick); card.append(lab, tk);
        if (cands.length) {
          const cr = mk('div', 'dpf-cands');
          for (const c of cands) {
            const b = mk('button', 'dpf-cand'); b.type = 'button'; b.lang = 'pi'; b.dataset.v = c.word;
            b.append(mk('span', 'dpf-cw', c.word), mk('span', 'dpf-small', L.ev(c.evidence.join(', '))));
            b.addEventListener('click', () => { pick = c.word; typed = null; ow.clear(); sync(); });
            cr.append(b);
          }
          card.append(cr);
        }
        const C = { ed_type: L.ed_type, ed_one: L.ed_one, ed_noev: L.ed_noev, ed_typed_ok: L.ed_typed_ok, ed_nocase: L.ed_nocase };
        const ow = F.ownWord({ C, base, pali: paliText, onEnter: () => { if (!use.disabled) use.click(); }, onChange: (t, has) => { typed = t; if (has) pick = null; sync(); } });
        const typeTip = withTip(ow.row, L.tip.type);
        card.append(ow.row, typeTip, ow.verdict);
        const act = mk('div', 'dpf-act'); act.append(use); const tu = withTip(act, L.tip.use); act.append(keep); const tkp = withTip(act, L.tip.keep);
        card.append(act, tu, tkp, state);
        use.addEventListener('click', () => { const v = typed || pick; if (!v) return; st.edits.set(w.n, v); st.seen.add(w.n); render(); });
      } else {
        const act = mk('div', 'dpf-act'); act.append(keep); const tkp = withTip(act, L.tip.keep); card.append(act, tkp, state);
      }
      keep.addEventListener('click', () => { st.edits.delete(w.n); st.seen.add(w.n); render(); });
      paintState(); sync();
      // Ghi chú, nhóm lý do (chỉ khi có chữ đổi), nghi ngờ
      const marks = words.map((x) => ({ n: x.n, text: x.text, marked: true }));
      const pending = F.pendingDoubts(marks, st.edits, st.seen);
      const nb = F.noteBox({ C: { nd_h: L.nd_h, nd_text: L.nd_text, rsn_h: L.why_h },
        groups: st.edits.size ? Object.keys(L.why).map((k) => ({ key: k, label: L.why[k] })) : null, max: 600 });
      const ta = nb.el.querySelector('textarea'); if (st.note) ta.value = st.note; ta.addEventListener('input', () => { st.note = ta.value; });
      if (nb.chips) { if (st.reason) { const b = nb.chips.el.querySelector(`[data-k="${st.reason}"]`); if (b) { b.click(); } } nb.chips.onChange((v) => { st.reason = v; sync2(); }); }
      const nsum = nb.el.querySelector('summary'); nsum.append(' '); const tn = withTip(nsum, L.tip.note);
      card.append(nb.el, tn);
      if (st.edits.size) {
        nb.el.open = true;
        const wl = mk('div', 'dpf-l2'); wl.append(mk('span', '', L.why_h)); const twy = withTip(wl, L.tip.why);
        nb.chips.el.before(wl, twy);
      }
      const drow = mk('div', 'dpf-act'); let doubtTip = null;
      drow.append(...F.doubtButton({ C: { ed_doubt: L.doubt, ed_doubted: L.doubted }, record: () => { if (!st.doubts.includes(base)) st.doubts.push(base); return true; },
        info: () => { const i = info(L, L.tip.doubt); tipsBtns.push(i.b); doubtTip = i.tip; return i.b; } }));
      card.append(drow); if (doubtTip) card.append(doubtTip);
      // Lưu cả hàng
      const msg = mk('p', 'dpf-msg'); msg.hidden = true; msg.setAttribute('role', 'status');
      const save = mk('button', 'dpf-b dpf-save', L.save); save.type = 'button';
      const srow = mk('div', 'dpf-act'); srow.append(save); const ts = withTip(srow, L.tip.save); card.append(srow, ts, msg);
      function sync2() {
        const need = pending.length > 0, noWhy = st.edits.size > 0 && !st.reason;
        save.disabled = st.busy || need || noWhy;
        if (need) say(L.rest(pending.length), false); else if (noWhy) say(L.why_need, false); else say('', false);
      }
      function say(t, bad) { msg.textContent = t; msg.hidden = !t; msg.classList.toggle('bad', !!bad); }
      sync2();
      save.addEventListener('click', () => doSave(st, o, words, L, say, () => sync2(), () => { st.busy = true; sync2(); }, () => { st.busy = false; sync2(); }, paliText));
      card.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { const on = tipsBtns.filter((b) => b.classList.contains('on')); if (on.length) { on.forEach((b) => b._unpin && b._unpin()); ev.stopPropagation(); } else { ev.stopPropagation(); closeCard(); } } });
    }
    function closeCard() { F.clearHighlight(o.pali); if (st.card) { st.card.remove(); st.card = null; } try { o.el.focus(); } catch (e) { /* bỏ qua */ } }
    st.close = closeCard;
    o.c3.insertAdjacentElement('afterend', card);
    render();
    try { card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* bỏ qua */ }
  }

  function errText(L, e) {
    const c = e && e.message;
    if (c === 'newcomer_wait') return L.newc_wait;
    return L.err[c] || L.err.network;
  }

  async function doSave(st, o, words, L, say, resync, busyOn, busyOff, paliText) {
    busyOn(); say(L.saving, false);
    try {
      let m = await call('/me');
      if (!m.user) {
        busyOff(); say('', false);
        if (!root.dptAuth) { say(L.err.network, true); return; }
        root.dptAuth.open({ lang: uiLang(), bai: o.sutta, onDone: () => { st.busy = false; doSave(st, o, words, L, say, resync, busyOn, busyOff, paliText); } });
        return;
      }
      const c = await call('/tasks/claim-row', { sutta: o.sutta, row_label: o.label, row_no: o.no });
      const t = c.task, parts = W.split(t.vi), tw = parts.filter((x, i) => i % 2 === 1);
      // Mỗi chữ đã chọn phải đúng là chữ ở vị trí ấy trong bản máy của hàng (trang tĩnh và máy chủ cùng một bản).
      for (const w of words) if (st.edits.has(w.n) && tw[w.n] !== w.text) throw Object.assign(new Error('mismatch'), {});
      const all = tw.map((text, n) => ({ n, text, marked: false }));
      const body = { decision: st.edits.size ? 'change' : 'keep' };
      if (st.edits.size) { body.proposal = F.rowProposal(parts, all, st.edits); body.reason = st.reason; }
      if (st.note && st.note.trim()) body.note = st.note.trim().slice(0, 1000);
      if (st.doubts.length) body.doubt = { why: ['word'], note: st.doubts.slice(0, 5).join(', ') };
      await call('/tasks/' + t.id + '/submit', body);
      F.sent.mark(o.sutta, o.label);
      if (st.card) { st.card.textContent = ''; st.card.append(mk('p', 'dpf-ok', L.thanks)); setTimeout(() => { if (st.close) st.close(); open.delete(st.key); }, 1800); }
    } catch (e) {
      busyOff(); say(errText(L, e), true);
    }
  }

  root.dptReview = { open: openCard };
})(window);
