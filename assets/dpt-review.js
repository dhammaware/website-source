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
      other: 'Gõ khác…', more: 'Thêm ghi chú…', done: 'Đã chọn xong cho hàng này.', step: (i, n) => `Chữ ${i}/${n}`,
      tip: {
        tray: 'Chạm một chữ gợi ý để chọn ngay; máy lấy gợi ý từ câu Pāli của hàng. “Giữ như cũ” nghĩa là chữ đã đúng. “Gõ khác…” mở ô nhập khi gợi ý chưa đúng. Lời dịch không bị sửa ở đây; chỉ chữ nước ngoài này. Ghi chú và lý do nằm ở “Thêm ghi chú”.',
        word: 'Máy nghi chữ này vì nó khác với chữ trong câu Pāli của hàng. Quý vị chọn chữ gợi ý, gõ chữ khác, hoặc giữ như cũ. Lời dịch không bị sửa ở đây; chỉ chữ nước ngoài này.',
        pali: 'Chữ tô vàng trong câu là chỗ máy cho là tương ứng. Máy không chắc thì không tô.',
        pick: 'Mỗi chữ gợi ý lấy từ chính câu Pāli của hàng; bên cạnh là dạng trong câu mà chữ ấy xuất phát. Máy không đoán chữ ngoài câu.',
        type: 'Chỉ dùng khi máy chưa gợi ý đúng. Nên gõ thân từ, không kèm đuôi biến cách (câu Pāli có “sañcayo”, “sañcayaṁ” thì gõ “Sañcaya”). Chữ gõ phải có trong câu Pāli của hàng và không quá xa chữ đang mở; máy kiểm ngay khi gõ. Hoa, thường tự theo bản dịch.',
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
        welcome_required: 'Xin mở trang “Việc của quý vị” một lần, rồi trở lại đây.', not_available: 'Cách này chưa mở. Xin quý vị thử lại sau.', locked: 'Tài khoản này đã khoá.', paused: 'Tài khoản đang tạm dừng.',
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
      other: 'Type another…', more: 'Add a note…', done: 'All chosen for this row.', step: (i, n) => `Word ${i}/${n}`,
      tip: {
        tray: 'Tap a suggested word to choose it at once; suggestions come from the row’s Pāli sentence. “Keep as it was” means the word is already right. “Type another…” opens a box when no suggestion fits. The translation is not edited here; only this foreign word. Reason and notes are under “Add a note”.',
        word: 'The machine doubts this word because it differs from the Pāli sentence of the row. Choose a suggestion, type another word, or keep it. The translation is not edited here; only this foreign word.',
        pali: 'The word in yellow is where the machine thinks it matches. If it is not sure, nothing is highlighted.',
        pick: 'Each suggestion comes from the Pāli sentence of this row; beside it is the form in the sentence it comes from. The machine does not guess words outside the sentence.',
        type: 'Only when no suggestion is right. The stem, without its case ending, is preferred (for “sañcayo”, “sañcayaṁ” type “Sañcaya”). The typed word must be in the Pāli sentence of the row and not too far from the open word; the machine checks as you type. Capitals follow the translation.',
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
        welcome_required: 'Please open “Your reviews” once, then come back here.', not_available: 'This is not open yet. Please try again later.', locked: 'This account is locked.', paused: 'The account is paused.',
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
    if (st.card && st.close) st.close();
    const paliText = F ? Array.from(o.pali.querySelectorAll('.sg')).map((x) => x.textContent).join(' ') || o.pali.textContent : o.pali.textContent;
    // Khay nổi nhỏ sát chữ đang xem (không đẩy hàng kinh xuống)
    const card = mk('section', 'dpp'); card.setAttribute('role', 'dialog'); st.card = card;
    card.setAttribute('aria-label', L.head(words[st.sel].text));
    document.body.append(card);
    const tipsBtns = [];
    const withTip = (host, text) => { const i = info(L, text); tipsBtns.push(i.b); host.append(i.b); return i.tip; };
    const pendingNow = () => F.pendingDoubts(words.map((x) => ({ n: x.n, text: x.text, marked: true })), st.edits, st.seen);
    const nextIndex = () => { const p = pendingNow(); return words.findIndex((x) => p.includes(x.n)); };

    // Chữ neo: chữ cùng thứ tự trong đoạn đang hiển thị (cột người đọc bấm), vì cột 3 có thể đang ẩn
    const ownFq = Array.from((o.el.closest('.para') || o.c3).querySelectorAll('.fq'));
    const anchor = (i) => ownFq[i] || words[i].el;
    // Đặt khay ngay dưới chữ; thiếu chỗ thì lật lên trên. Màn hẹp: gần kín bề ngang.
    function place() {
      const a = anchor(st.sel).getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight;
      const w = Math.min(320, vw - 16); card.style.width = w + 'px';
      let left = a.left + window.scrollX; left = Math.max(window.scrollX + 8, Math.min(left, window.scrollX + vw - w - 8)); card.style.left = left + 'px';
      const h = card.offsetHeight, below = vh - a.bottom, above = a.top;
      let top = a.bottom + window.scrollY + 6;
      if (below < h + 12 && above > below) top = a.top + window.scrollY - h - 6;
      card.style.top = Math.max(window.scrollY + 4, top) + 'px';
    }

    function render() {
      const w = words[st.sel], base = w.text, foreign = W.isForeign(base);
      F.highlightFor(o.pali, words[st.sel].el);
      document.querySelectorAll('.fq-hit.cur').forEach((e) => e.classList.remove('cur')); anchor(st.sel).classList.add('cur');
      card.textContent = ''; card.setAttribute('aria-label', L.head(base));
      let pick = null, typed = null;
      const hd = mk('div', 'dpp-h'), x = mk('button', 'dpp-x', '×'); x.type = 'button'; x.setAttribute('aria-label', L.close);
      hd.append(mk('b', '', base)); if (words.length > 1) hd.append(mk('span', 'dpp-step', L.step(st.sel + 1, words.length)));
      const tTray = withTip(hd, L.tip.tray); hd.append(x); card.append(hd, tTray);
      x.addEventListener('click', () => closeCard());
      const msg = mk('p', 'dpf-msg'); msg.hidden = true; msg.setAttribute('role', 'status');
      const say = (t, bad) => { msg.textContent = t; msg.hidden = !t; msg.classList.toggle('bad', !!bad); place(); };
      // Xong một chữ thì sang chữ nghi kế tiếp chưa xem; hết thì giữ khay để bấm Lưu
      const advance = () => { const i = nextIndex(); if (i >= 0) { st.sel = i; render(); } else render(); };
      const choose = (v) => { st.edits.set(w.n, v); st.seen.add(w.n); if (!st.reason) st.reason = 'pali_form'; advance(); };
      const keepIt = () => { st.edits.delete(w.n); st.seen.add(w.n); advance(); };
      const cur = st.edits.has(w.n) ? st.edits.get(w.n) : null;
      if (foreign) {
        const cands = W.candidates(base, paliText, true);
        if (cands.length) {
          const ul = mk('ul', 'dpp-list'); ul.setAttribute('role', 'listbox');
          for (const c of cands) {
            const li = mk('li'), b = mk('button', 'dpp-opt', c.word); b.type = 'button'; b.lang = 'pi'; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(c.word === cur));
            b.addEventListener('click', () => choose(c.word)); li.append(b); ul.append(li);
          }
          card.append(ul);
        } else card.append(mk('p', 'dpp-none', L.none));
        const row = mk('div', 'dpp-row'), kb = mk('button', 'dpp-lnk', L.keep), ob = mk('button', 'dpp-lnk', L.other); kb.type = ob.type = 'button';
        kb.addEventListener('click', keepIt); row.append(kb, ob); card.append(row);
        const box = mk('div', 'dpp-own'); box.hidden = true;
        const C = { ed_type: L.ed_type, ed_one: L.ed_one, ed_noev: L.ed_noev, ed_typed_ok: L.ed_typed_ok, ed_nocase: L.ed_nocase };
        const use = mk('button', 'dpf-b', L.use); use.type = 'button'; use.disabled = true;
        const ow = F.ownWord({ C, base, pali: paliText, onEnter: () => { if (!use.disabled) use.click(); }, onChange: (t) => { typed = t; use.disabled = !t; } });
        box.append(ow.row, ow.verdict, use); card.append(box);
        ob.addEventListener('click', () => { box.hidden = !box.hidden; place(); if (!box.hidden) { const i = ow.row.querySelector('input'); if (i) i.focus(); } });
        use.addEventListener('click', () => { if (typed) choose(typed); });
      } else {
        card.append(mk('p', 'dpp-none', L.lock));
        const row = mk('div', 'dpp-row'), kb = mk('button', 'dpp-lnk', L.keep); kb.type = 'button'; kb.addEventListener('click', keepIt); row.append(kb); card.append(row);
      }
      if (cur) card.append(mk('p', 'dpf-state', L.now(cur)));
      // Phần nặng (lý do, ghi chú, nghi ngờ) gập kín
      const pending = pendingNow();
      const nb = F.noteBox({ C: { nd_h: L.nd_h, nd_text: L.nd_text, rsn_h: L.why_h },
        groups: st.edits.size ? Object.keys(L.why).map((k) => ({ key: k, label: L.why[k] })) : null, max: 600 });
      const ta = nb.el.querySelector('textarea'); if (st.note) ta.value = st.note; ta.addEventListener('input', () => { st.note = ta.value; });
      if (nb.chips) { if (st.reason) { const b = nb.chips.el.querySelector(`[data-k="${st.reason}"]`); if (b) b.click(); } nb.chips.onChange((v) => { st.reason = v; sync2(); }); }
      const nsum = nb.el.querySelector('summary'); nsum.textContent = L.more;
      if (st.edits.size) { const wl = mk('div', 'dpf-l2'); wl.append(mk('span', '', L.why_h)); nb.chips.el.before(wl); }
      const drow = mk('div', 'dpf-act');
      drow.append(...F.doubtButton({ C: { ed_doubt: L.doubt, ed_doubted: L.doubted }, record: () => { if (!st.doubts.includes(base)) st.doubts.push(base); return true; }, info: null }));
      nb.el.append(drow); card.append(nb.el);
      // Lưu cả hàng: chỉ hiện khi mọi chữ nghi đã xem
      const save = mk('button', 'dpf-b dpf-save', L.save); save.type = 'button';
      const srow = mk('div', 'dpp-save'); srow.hidden = pending.length > 0;
      if (!srow.hidden) { srow.append(mk('span', 'dpp-done', L.done), save); const ts = withTip(srow, L.tip.save); card.append(srow, ts); }
      card.append(msg);
      function sync2() { save.disabled = st.busy || (st.edits.size > 0 && !st.reason); }
      sync2();
      save.addEventListener('click', () => doSave(st, o, words, L, say, () => sync2(), () => { st.busy = true; sync2(); }, () => { st.busy = false; sync2(); }, paliText));
      card.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { const on = tipsBtns.filter((b) => b.classList.contains('on')); if (on.length) { on.forEach((b) => b._unpin && b._unpin()); ev.stopPropagation(); } else { ev.stopPropagation(); closeCard(); } } });
      place();
    }
    function closeCard() { F.clearHighlight(o.pali); document.removeEventListener('mousedown', outside, true); window.removeEventListener('resize', onResize); if (st.card) { st.card.remove(); st.card = null; } try { o.el.focus(); } catch (e) { /* bỏ qua */ } }
    const outside = (ev) => { if (!st.card || st.busy) return; if (card.contains(ev.target) || (ev.target.closest && ev.target.closest('.fq-hit'))) return; closeCard(); };
    const onResize = () => { if (st.card) place(); };
    st.close = closeCard;
    document.addEventListener('mousedown', outside, true); window.addEventListener('resize', onResize);
    render();
    requestAnimationFrame(() => { if (st.card) place(); }); setTimeout(() => { if (st.card) place(); }, 300);   // bố cục có thể xê dịch khi tệp kiểu dáng vừa nạp xong
    const first = card.querySelector('.dpp-opt, .dpp-lnk'); if (first) { try { first.focus({ preventScroll: true }); } catch (e) { /* bỏ qua */ } }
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
