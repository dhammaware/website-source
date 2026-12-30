/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
   DhammaPāṭha · lõi sửa chữ dùng chung (B3, Sư chốt 17/12/2026) cho trang tình nguyện viên (dpt-tnv.js) và trang kinh (dpt.js).
   Chỉ là các mảnh dựng sẵn và quy tắc thuần; KHÔNG gọi mạng, không dùng localStorage, không dùng AI. Chữ vào trang bằng textContent.
   Đã dùng ở dpt-tnv.js: ownWord, doubtButton (giữ nguyên DOM và hành vi cũ). Chưa nơi nào gọi: highlight, excerptInto, noteBox,
   reasonChips, pendingDoubts, sent (dùng ở B5, khi có mẫu giao diện đã duyệt). Cần dpt-word.js nạp trước. */
(function (root) {
  'use strict';
  const W = root.dptWord;
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; };

  // ---- Ô gõ chữ khác (máy kiểm ngay với Pāli của hàng; hoa, thường theo bản dịch) ----
  // C cần: ed_type, ed_one, ed_noev, ed_typed_ok(chữ), ed_nocase. onChange(chữ đã hợp lệ hoặc null) mỗi lần gõ; onEnter() khi bấm Enter.
  function ownWord(o) {
    const C = o.C, row = mk('div', 'tnv-ed-row'), label = mk('label', 'tnv-ed-own'), input = mk('input'), verdict = mk('p', 'tnv-ed-err');
    let typed = null;
    input.type = 'text'; input.maxLength = 60; input.autocomplete = 'off'; input.lang = 'pi'; input.spellcheck = false;
    label.append(mk('span', '', C.ed_type), input);
    verdict.hidden = true; verdict.setAttribute('role', 'status');
    const check = () => {
      const v = input.value.normalize('NFC').trim(); typed = null; verdict.hidden = !v;
      if (v) {
        const r = W.checkTyped(o.base, v, o.pali);
        verdict.classList.toggle('ok', !r.code);
        if (r.code) verdict.textContent = r.code === 'word_one' ? C.ed_one : C.ed_noev;
        else { typed = r.word; verdict.textContent = C.ed_typed_ok(r.word) + (r.word !== v ? ' · ' + C.ed_nocase + ' ' + r.word : ''); }
      }
      if (o.onChange) o.onChange(typed, !!v);
    };
    input.addEventListener('input', check);
    input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.ctrlKey && !ev.metaKey) { ev.preventDefault(); if (o.onEnter) o.onEnter(); } });
    row.append(label);
    return { row, input, verdict, typed: () => typed, clear() { input.value = ''; typed = null; verdict.hidden = true; } };
  }

  // ---- Nút "Ghi nghi ngờ" kèm dòng báo đã ghi: [nút, (nút giải thích), dòng báo] ----
  // C cần: ed_doubt, ed_doubted. o.record() trả true khi đã ghi được; o.info() (tuỳ chọn) trả nút giải thích.
  function doubtButton(o) {
    const C = o.C, b = mk('button', 'btn btn-2 btn-s', C.ed_doubt), done = mk('span', 'tnv-small'); b.type = 'button'; done.hidden = true;
    b.addEventListener('click', () => { if (o.record()) { done.textContent = C.ed_doubted; done.hidden = false; } });
    return o.info ? [b, o.info(), done] : [b, done];
  }

  // ---- Tô sáng chéo cột 1 ----
  const SKIP = '.n, .tnv-num, .ph, script, style';
  const WORD_RE = new RegExp(W.WORD.source, 'gu');   // dùng chung biểu thức tách chữ với dpt-word.js
  function textNodes(el) {
    const out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.parentElement && n.parentElement.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    for (let n = w.nextNode(); n; n = w.nextNode()) out.push(n);
    return out;
  }
  function paliTextOf(el) { return textNodes(el).map((n) => n.nodeValue).join(' '); }
  function unmark(m) { const p = m.parentNode; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize(); }
  function clearHighlight(el) {
    el.querySelectorAll('mark.dpt-hl').forEach(unmark);
    el.querySelectorAll('.sg-only, .sg-at').forEach((x) => x.classList.remove('sg-only', 'sg-at'));
  }
  // Tô các chỗ trong cột Pāli `el` ứng với chữ `to`. Trả số chỗ đã tô (0 khi máy không chắc: không tô gì).
  function highlight(el, to) {
    clearHighlight(el);
    const ms = W.matchesIn(to, paliTextOf(el));
    if (!ms.length) return 0;
    const byIndex = new Map(ms.map((m) => [m.index, m]));
    let wi = 0, done = 0;
    for (const node of textNodes(el)) {
      const text = node.nodeValue, ranges = [];
      for (const m of text.matchAll(WORD_RE)) { const hit = byIndex.get(wi++); if (hit) ranges.push([m.index + hit.start, m.index + hit.end]); }
      for (const [a, b] of ranges.reverse()) {   // từ cuối về đầu để vị trí không lệch
        const tail = node.splitText(b); node.splitText(a);
        const mark = mk('mark', 'dpt-hl', node.nextSibling.nodeValue); mark.lang = 'pi';
        tail.parentNode.replaceChild(mark, node.nextSibling); done++;
      }
    }
    return done;
  }
  // ---- Tô đúng chỗ khi một đoạn có nhiều chữ giống nhau (Sư báo 23/12/2026: ba chữ "Sanjaya" ở DN 2, 6.1–6.5) ----
  // Chữ để tô: chính chữ ấy nếu có trong Pāli của hàng; chữ máy nghi viết sai thì dùng gợi ý của máy, chỉ khi có đúng một gợi ý,
  // hoặc gợi ý đầu là cách viết khác của chính chữ ấy. Không chắc thì trả '' (không tô).
  function targetOf(word, pali, marked) {
    if (W.matchesIn(word, pali).length) return word;
    const c = marked ? W.candidates(word, pali, true) : [];
    return c.length === 1 || (c.length && W.isVariant(c[0].word, word)) ? c[0].word : '';
  }
  // Chữ `wordEl` là chữ thứ mấy trong số các chữ giống nó ở phần `scope`: { at (từ 0), total }.
  function ordinal(scope, wordEl) {
    const w = wordEl.textContent.trim(), num = scope.querySelector('.n'), r = document.createRange();
    if (num) r.setStartAfter(num); else r.setStart(scope, 0);
    const count = (s) => W.words(s).filter((x) => W.isVariant(x, w)).length;
    r.setEndBefore(wordEl); const at = count(r.toString());
    r.setEnd(scope, scope.childNodes.length);
    return { at, total: count(r.toString()) };
  }
  // Tô trong cột Pāli `el` chỗ ứng với đúng chữ `wordEl` của bản dịch. Xét trong cùng nhóm câu (data-b) trước, không có thì xét cả hàng.
  // Số chữ giống nhau hai bên bằng nhau thì ghép chữ thứ k với chỗ thứ k; không bằng thì không đoán: tô mọi chỗ của nhóm.
  // Nhóm gồm nhiều câu mà chỉ còn một câu có chỗ tô thì nền sáng thu về câu ấy (.sg-at). Trả số chỗ đã tô.
  function highlightFor(el, wordEl) {
    clearHighlight(el);
    const word = wordEl.textContent.trim(), to = targetOf(word, paliTextOf(el), wordEl.classList.contains('fq'));
    if (!to || !highlight(el, to)) return 0;
    const all = Array.from(el.querySelectorAll('mark.dpt-hl')), group = wordEl.closest('.s[data-b]');
    const b = group && group.getAttribute('data-b'), inGroup = b ? all.filter((m) => { const s = m.closest('.s[data-b]'); return s && s.getAttribute('data-b') === b; }) : [];
    let keep = inGroup.length ? inGroup : all;
    const o = ordinal(inGroup.length ? group : wordEl.closest('.c3t') || wordEl.closest('.para') || wordEl.parentNode, wordEl);
    if (o.total === keep.length && keep[o.at]) keep = [keep[o.at]];
    all.forEach((m) => { if (!keep.includes(m)) unmark(m); });
    if (inGroup.length) {
      const s = keep[0].closest('.s'), sgs = new Set(keep.map((m) => m.closest('.sg')));
      if (sgs.size === 1 && !sgs.has(null) && s.querySelectorAll('.sg').length > 1) { s.classList.add('sg-only'); [...sgs][0].classList.add('sg-at'); }
    }
    return keep.length;
  }
  // Đoạn trích câu Pāli ngắn (cho màn 320px) có chỗ khớp được tô; trả số chỗ tô.
  function excerptInto(el, pali, to, max) {
    el.replaceChildren();
    const e = W.excerpt(pali, W.matchesIn(to, pali), max);
    let at = 0;
    for (const m of e.matches) {
      if (m.start > at) el.append(e.text.slice(at, m.start));
      const mark = mk('mark', 'dpt-hl', e.text.slice(m.start, m.end)); mark.lang = 'pi'; el.append(mark); at = m.end;
    }
    if (at < e.text.length) el.append(e.text.slice(at));
    return e.matches.length;
  }

  // ---- Một hàng nhiều chữ nghi: chỉ báo khi còn chữ nghi khác chưa xem; gửi chung cả hàng một lượt ----
  // words: [{ n, text, marked }]; edits: Map(n → chữ mới); seen: Set(n) chữ người rà đã mở xem hoặc chọn "giữ".
  function pendingDoubts(words, edits, seen) {
    return words.filter((w) => w.marked && !(edits && edits.has(w.n)) && !(seen && seen.has(w.n))).map((w) => w.n);
  }
  // Câu đề xuất của cả hàng: parts là kết quả W.split(bản máy); chữ ở vị trí lẻ.
  function rowProposal(parts, words, edits) {
    return parts.map((x, i) => { if (i % 2 === 0) return x; const n = (i - 1) / 2; return edits && edits.has(n) ? edits.get(n) : words[n].text; }).join('');
  }

  // ---- Hộp gập ghi chú / nghi ngờ kèm nhóm lý do ngắn ----
  // C cần: nd_h, nd_text, rsn_h, và nhãn của từng nhóm trong o.groups = [{ key, label }]. Trả { el, note(), reason(), onChange(fn) }.
  function reasonChips(o) {
    const wrap = mk('div', 'dpt-fix-reasons'), btns = []; let value = null; const subs = [];
    wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', o.title || '');
    for (const g of o.groups) {
      const b = mk('button', 'btn btn-2 btn-s', g.label); b.type = 'button'; b.dataset.k = g.key; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => { value = value === g.key ? null : g.key; btns.forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === value ? 'true' : 'false')); subs.forEach((f) => f(value)); });
      btns.push(b); wrap.append(b);
    }
    return { el: wrap, value: () => value, onChange: (f) => subs.push(f), reset() { value = null; btns.forEach((x) => x.setAttribute('aria-pressed', 'false')); } };
  }
  function noteBox(o) {
    const d = mk('details', 'dpt-fix-note'), s = mk('summary', '', o.C.nd_h), ta = mk('textarea');
    ta.maxLength = o.max || 600; ta.rows = 2; ta.placeholder = o.C.nd_text || '';
    const chips = o.groups ? reasonChips({ groups: o.groups, title: o.C.rsn_h }) : null;
    d.append(s, ...(chips ? [chips.el] : []), ta);
    return { el: d, note: () => ta.value.normalize('NFC').trim() || null, reason: () => chips ? chips.value() : null, chips };
  }

  // ---- Đồng bộ "Đã gửi · chờ kiểm" giữa các thẻ trong cùng một trang ----
  // CustomEvent trong trang + sessionStorage (chỉ trong tab này, hết khi đóng tab; không localStorage). Chỉ ghi mã bài và số đoạn
  // (không có chữ sửa, không có người dùng). Trình duyệt chặn sessionStorage thì giữ trong bộ nhớ của trang.
  const SENT_KEY = 'dpt-fix-sent', SENT_EVT = 'dptfix:sent', SENT_MAX = 300;
  let mem = null;
  function readSent() {
    if (mem) return mem;
    let a = [];
    try { a = JSON.parse(sessionStorage.getItem(SENT_KEY) || '[]'); } catch (e) { a = []; }
    return (mem = Array.isArray(a) ? a.filter((x) => typeof x === 'string').slice(-SENT_MAX) : []);
  }
  const sentKey = (sutta, row) => String(sutta) + '|' + String(row);
  const sent = {
    has: (sutta, row) => readSent().includes(sentKey(sutta, row)),
    mark(sutta, row) {
      const k = sentKey(sutta, row), a = readSent();
      if (!a.includes(k)) { a.push(k); if (a.length > SENT_MAX) a.shift(); try { sessionStorage.setItem(SENT_KEY, JSON.stringify(a)); } catch (e) {} }
      document.dispatchEvent(new CustomEvent(SENT_EVT, { detail: { sutta: String(sutta), row: String(row) } }));
    },
    // fn({ sutta, row }) mỗi khi một thẻ báo đã gửi; trả hàm huỷ.
    on(fn) { const h = (ev) => fn(ev.detail); document.addEventListener(SENT_EVT, h); return () => document.removeEventListener(SENT_EVT, h); },
    _reset() { mem = null; },
  };

  // Cột 1 có dấu ngắt âm tiết (i.sy) chen giữa chữ; gỡ trước khi tìm chữ theo từng nút văn bản, đặt lại sau (assets/dpt.js: paliShy)
  const shy = (fn) => function (el, ...rest) {
    const S = root.paliShy; if (S) S.strip(el);
    try { return fn(el, ...rest); } finally { if (S) S.apply(el); }
  };
  root.dptFix = { ownWord, doubtButton, highlight: shy(highlight), highlightFor: shy(highlightFor), clearHighlight: shy(clearHighlight), excerptInto, pendingDoubts, rowProposal, reasonChips, noteBox, sent };
})(typeof globalThis !== 'undefined' ? globalThis : this);
