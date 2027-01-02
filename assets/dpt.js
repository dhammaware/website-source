/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE. */
/* Ngắt âm tiết chữ Pāli dài ở cột 1 (Sư giao 24/12/2026, theo Tipiṭaka): chữ dài xuống dòng ở ranh giới âm tiết và hiện dấu "-".
   Dấu gạch do CSS vẽ (i.sy::before), không nằm trong chữ, nên sao chép ra chữ nguyên. Mã khác đọc chữ theo từng nút văn bản
   (tô sáng chéo cột 1, liên kết DhammaSadda, tô chữ tìm) gọi paliShy.strip(gốc) trước và paliShy.apply(gốc) sau, để chữ không bị cắt vụn. */
(function () {
  "use strict";
  var MIN = 9, EDGE = 3;   // chữ từ 9 chữ cái trở lên; mỗi đầu giữ ít nhất 3 chữ cái
  var UNIT = /(?:[kgcjṭḍtdpbmnṇñlvry]h|\p{L})/giu, VOW = /^[aāiīuūeo]$/i, NIGG = /^[ṃṁ]$/i;
  function cuts(word) {
    if (word !== word.normalize("NFC")) return [];
    var units = [], m, pos = [];
    UNIT.lastIndex = 0;
    while ((m = UNIT.exec(word))) { units.push(m[0]); pos.push(m.index); }
    pos.push(word.length);
    var out = [], prev = -1;
    for (var i = 0; i < units.length; i++) {
      if (!VOW.test(units[i])) continue;
      if (prev >= 0) {
        var k = prev + 1; if (k < i && NIGG.test(units[k])) k++;   // ṃ đứng cuối âm tiết trước
        var c = i - k;
        if (c === 1) out.push(pos[k]); else if (c >= 2) out.push(pos[k + 1]);
      }
      prev = i;
    }
    return out.filter(function (x) { return x >= EDGE && x <= word.length - EDGE; });
  }
  function skip(n) { var p = n.parentElement; return !p || p.closest(".n, .ph, script, style"); }
  function textNodes(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), a = [], n;
    while ((n = w.nextNode())) if (!skip(n)) a.push(n);
    return a;
  }
  function strip(root) {
    if (!root) return;
    var els = root.querySelectorAll("i.sy");
    for (var i = 0; i < els.length; i++) els[i].remove();
    if (els.length) root.normalize();
  }
  function apply(root) {
    if (!root) return;
    strip(root);
    textNodes(root).forEach(function (node) {
      var text = node.nodeValue, re = /[\p{L}\p{M}]{9,}/gu, m, at = 0, frag = null;
      while ((m = re.exec(text))) {
        var cs = cuts(m[0]); if (!cs.length) continue;
        if (!frag) frag = document.createDocumentFragment();
        var from = m.index;
        cs.forEach(function (c) {
          frag.appendChild(document.createTextNode(text.slice(at, m.index + c)));
          var i = document.createElement("i"); i.className = "sy"; i.setAttribute("aria-hidden", "true"); frag.appendChild(i); at = m.index + c;
        });
      }
      if (frag) { frag.appendChild(document.createTextNode(text.slice(at))); node.parentNode.replaceChild(frag, node); }
    });
  }
  window.paliShy = { apply: apply, strip: strip, cuts: cuts };
  function all() { var ps = document.querySelectorAll(".para.pali"); for (var i = 0; i < ps.length; i++) apply(ps[i]); }
  function start() { if (window.requestIdleCallback) requestIdleCallback(all, { timeout: 1500 }); else setTimeout(all, 300); }
  if (document.readyState === "complete") start(); else window.addEventListener("load", start);
})();
/* DhammaPāṭha: rê chuột (hoặc chạm) vào một câu bên này thì câu tương ứng bên kia sáng lên. */
(function () {
  var cur = null;
  function mark(b, on) {
    if (b == null) return;
    var els = document.querySelectorAll('.s[data-b="' + b + '"]');
    for (var i = 0; i < els.length; i++) els[i].classList.toggle("hl", on);
  }
  function set(b) { if (b === cur) return; mark(cur, false); cur = b; mark(cur, true); }
  document.addEventListener("mouseover", function (e) {
    var s = e.target.closest && e.target.closest(".s[data-b]");
    set(s ? s.getAttribute("data-b") : null);
  });
  document.addEventListener("click", function (e) {
    var s = e.target.closest && e.target.closest(".s[data-b]");
    if (s) set(s.getAttribute("data-b"));
  });
})();
/* Rà chữ: chạm (điện thoại) vào chữ đã sửa / chữ máy nghi thì hiện chữ gốc và bằng chứng; chữ đưa vào bằng textContent. */
(function () {
  var tip = null;
  function hide() { if (tip) { tip.remove(); tip = null; } }
  document.addEventListener("click", function (e) {
    var w = e.target.closest && e.target.closest(".fx[title], .fq[title], .orig[title]");
    hide();
    if (!w) return;
    tip = document.createElement("div");
    tip.className = "fx-tip";
    tip.setAttribute("role", "status");
    tip.textContent = w.getAttribute("title");
    document.body.appendChild(tip);
    var r = w.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - tip.offsetWidth - 8)) + "px";
    var below = r.bottom + 6 + tip.offsetHeight <= document.documentElement.clientHeight;
    tip.style.top = (window.scrollY + (below ? r.bottom + 6 : r.top - tip.offsetHeight - 6)) + "px";
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
  window.addEventListener("scroll", hide, { passive: true });
})();
/* Giao diện 2.0 (Sư duyệt 02/12/2026): gom ba ghi chú đầu trang vào một khung "Cách đọc trang" mở được;
   ba cột Pāli · Việt · bản rà soát bằng máy; số liệu bài, nút Ba cột / Việt và bản rà soát / Chỉ Việt;
   thẻ năm bộ Nikāya ở trang Mục lục. Không có JavaScript thì trang vẫn đọc đủ (ghi chú hiện như cũ). */
(function () {
  var main = document.querySelector("main.read > div");
  if (!main) return;
  function suttaId() { var m = location.pathname.match(/^\/dpt\/([^\/]+)\/$/); return m ? m[1] : ""; }
  function joinHref() { return "/dpt/contribute/" + (suttaId() ? "?bai=" + encodeURIComponent(suttaId()) : ""); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function guideLink(cls, txt) { var a = el("a", cls || null, txt); a.href = "/dpt/guide/"; a.title = "Từng bước: đăng ký, làm quen, rà một hàng"; return a; }
  // Chữ hai ngôn ngữ: hai <span lang> cạnh nhau, CSS chỉ hiện một theo html[data-ui] (cùng khoá dw-lang với cả trang).
  function bi(tag, cls, vi, en) {
    var e = el(tag, cls); e.classList.add("bi");
    e.appendChild(el("span", null, vi)).setAttribute("lang", "vi"); e.appendChild(el("span", null, en)).setAttribute("lang", "en");
    return e;
  }
  // Biểu tượng (i): rê chuột hiện, chạm hoặc bấm thì ghim (assets/info-tip.js, nạp từ skin.js).
  function info(vi, en) {
    var i = el("span", "dpt-i bi", "i"); i.tabindex = 0; i.setAttribute("tabindex", "0"); i.setAttribute("role", "button");
    i.setAttribute("aria-label", "Giải thích / Help");
    var tip = el("span", "dpt-tip"); tip.appendChild(el("span", null, vi)).setAttribute("lang", "vi"); tip.appendChild(el("span", null, en)).setAttribute("lang", "en");
    i.appendChild(tip); return i;
  }
  var sub = main.querySelector(".title-sub") || main.querySelector(".title");
  var h1 = main.querySelector("h1.title");
  if (h1 && !main.classList.contains("idx")) h1.appendChild(info("Trang đặt bản Pāli cạnh bản dịch của Hòa thượng Thích Minh Châu. Máy rà chữ trước, người góp sức xem lại. Lời dịch được giữ nguyên.",
    "This page sets the Pāli beside Venerable Thích Minh Châu's Vietnamese translation. A machine checks the spelling first, then volunteers review it. The translation itself is kept as it is."));

  function wordNoteEn() {
    var p = el("p", "note-fx"); p.setAttribute("lang", "en");
    [["strong", null, "Checked words."], " Words with a ", ["span", "fx", "green underline"], " were corrected by the machine: Pāli words are given back their proper diacritics, following the Pāli text. Words with a ",
      ["span", "fq", "red wavy underline"], " are places the machine doubts but has too little evidence to correct. Hover over a word, or tap it, to see the original and the evidence."].forEach(function (x) {
      p.appendChild(typeof x === "string" ? document.createTextNode(x) : el(x[0], x[1], x[2]));
    });
    return p;
  }

  // 1. Ghi chú đầu trang
  var notes = main.querySelectorAll(":scope > .notice, :scope > .note-nigg, :scope > .note-fx");
  if (notes.length) {
    var flash = el("div", "flash"), det = el("details"), sm = el("summary");
    sm.appendChild(bi("u", null, "Cách đọc trang", "How to read this page"));
    det.appendChild(sm);
    det.appendChild(bi("p", null, "Bản Pāli và bản dịch Việt được ghép đoạn bằng máy, chưa rà soát xong.",
      "The Pāli and the Vietnamese translation were paired paragraph by paragraph by a machine; the review is not finished yet."));
    for (var i = 0; i < notes.length; i++) {
      // Ghi chú "Chữ đã rà" là chữ Việt cố định trong ~3.400 trang; bản Anh đặt cạnh ở đây để không phải dựng lại trang
      if (notes[i].classList.contains("note-fx")) {
        var pair = el("div", "bi"); pair.appendChild(notes[i]).setAttribute("lang", "vi"); pair.appendChild(wordNoteEn()); det.appendChild(pair);
      } else det.appendChild(notes[i]);
    }
    flash.appendChild(det);
    if (sub) sub.insertAdjacentElement("afterend", flash); else main.insertBefore(flash, main.firstChild);
    sub = flash;
  }

  // 2. Trang đọc ba cột (Sư dặn 02/12/2026): cột 1 Pāli gốc để đối chiếu; cột 2 bản dịch HT Thích Minh Châu
  //    đúng như nguồn (chữ gốc lấy lại từ data-o); cột 3 bản đã rà soát bằng máy, chờ người góp sức xử lý.
  //    Mọi chữ đưa vào bằng textContent hoặc chép nút có sẵn trong trang; không dùng innerHTML.
  var cols = main.querySelector(".cols");
  if (cols) {
    var heads = cols.querySelectorAll(":scope > .col-h");
    // Ba tiêu đề ngắn, cùng một dòng, để ba cột luôn thẳng hàng; lời giải thích nằm trong (i).
    [["1", "Pāli", "Pāli", "Bản Pāli (SuttaCentral), để đối chiếu; không sửa ở đây.", "The Pāli text (SuttaCentral), for comparison; not edited here."],
     ["2", "Bản dịch gốc", "Original translation", "Bản dịch của Hòa thượng Thích Minh Châu, đúng như nguồn.", "Venerable Thích Minh Châu's translation, exactly as in the source."],
     ["3", "Bản rà soát", "Reviewed text", "Bản máy đã rà chữ, chờ người góp sức xem lại.", "The machine-checked text, waiting for a volunteer to review."]].forEach(function (h, i) {
      if (!heads[i]) return;
      heads[i].textContent = ""; heads[i].appendChild(el("span", "num", h[0])); heads[i].appendChild(bi("span", null, h[1], h[2]));
      heads[i].appendChild(info(h[3], h[4]));
    });
    var pis = cols.querySelectorAll(":scope > .para.pali"), nW = 0, nK = 0;
    for (var j = 0; j < pis.length; j++) {
      var vi = pis[j].nextElementSibling, c3 = vi && vi.nextElementSibling;
      if (!vi || vi.getAttribute("lang") !== "vi" || !c3 || c3.hasAttribute("lang")) continue;
      var chip = c3.querySelector(".ph"), t = chip ? (chip.getAttribute("data-vi") || chip.textContent).trim() : "";   // data-vi: chữ Việt gốc khi nhãn đã được đổi sang bản Anh
      // Cột 3: chép câu Việt (đã có chữ máy sửa .fx, chữ máy nghi .fq) lên trên nhãn trạng thái
      var body = el("span", "c3t"), cl = vi.cloneNode(true);
      while (cl.firstChild) body.appendChild(cl.firstChild);
      c3.insertBefore(body, c3.firstChild); c3.classList.add("c3");
      var nfx = body.querySelectorAll(".fx:not(.ma):not(.hd)").length, nfq = body.querySelectorAll(".fq").length;
      // Cột 2: trả về chữ của bản dịch; chỗ máy đã sửa tô đỏ nhạt, chỗ máy nghi để như chữ thường
      var fxs = vi.querySelectorAll(".fx, .fq");
      for (var q = 0; q < fxs.length; q++) {
        var w = fxs[q], o = w.getAttribute("data-o") || w.textContent;
        if (w.classList.contains("fx") && w.classList.contains("ma")) w.parentNode.replaceChild(document.createTextNode(o), w);   // lỗi mã: máy sửa luôn, không đánh dấu (Sư dặn 02/12/2026)
        else if (w.classList.contains("hd")) {
          // Chỗ đã duyệt sửa (30/12/2026): thẻ Rà soát hiện chữ gốc ở cột 2; hai thẻ để đọc hiện chữ đã duyệt (CSS theo data-view)
          var hd = document.createDocumentFragment(), ho = el("span", "orig hd-o", o);
          ho.title = "Bản dịch viết \u201c" + o + "\u201d; đã duyệt sửa thành \u201c" + w.textContent + "\u201d.";
          hd.appendChild(ho); hd.appendChild(el("span", "hd-n", w.textContent)); w.parentNode.replaceChild(hd, w);
        }
        else if (w.classList.contains("fx")) {
          var sp = el("span", "orig", o); sp.title = "Bản dịch viết \u201c" + o + "\u201d; cột 3 máy đã sửa thành \u201c" + w.textContent + "\u201d.";
          w.parentNode.replaceChild(sp, w);
        }   // chữ máy nghi (.fq): GIỮ nguyên ở cột 2 để chạm sửa tại chỗ (B5); thẻ Rà soát tắt gạch sóng cột 2 bằng CSS, đã có chữ gốc
      }
      var ok = /^Đã/.test(t), flag = !ok && t && t !== "Chưa rà soát";
      if (!ok && !flag && chip) {
        if (nfq) { flag = true; chip.textContent = "Máy nghi " + nfq + " chữ, chưa sửa: cần xem"; }
        else if (nfx) chip.textContent = "Máy đã sửa " + nfx + " chỗ: chờ người góp sức";
        else chip.textContent = "Chờ người góp sức";
      }
      c3.classList.add(ok ? "st-ok" : flag ? "st-flag" : "st-n");
      if (ok || flag) [pis[j], vi].forEach(function (p) { p.classList.add(ok ? "st-k-row" : "st-w-row"); });
      if (ok) nK++; else if (flag) nW++;
    }
    if (window.dptChipsUi) window.dptChipsUi();
    var stats = el("p", "dpt-stats");
    [[pis.length, "đoạn", pis.length === 1 ? "paragraph" : "paragraphs"], [nK, "đã rà soát", "reviewed"], [nW, "cần xem", nW === 1 ? "needs a look" : "need a look"]].forEach(function (x) {
      var s = el("span"); s.appendChild(bi("b", null, x[0].toLocaleString("vi-VN"), x[0].toLocaleString("en-US"))); s.appendChild(bi("span", null, x[1], x[2])); stats.appendChild(s);
    });
    // Ba thẻ cách đọc (Sư và Gemini duyệt mẫu 16/12/2026): Chỉ Việt (mặc định), Pāli – Việt, Rà soát. Cả ba cùng một địa chỉ,
    // chữ Pāli và Việt vẫn nằm đủ trong HTML; thẻ chỉ ẩn hiện bằng CSS. Nhớ lựa chọn ở dpt-mode (read | pv | rv).
    var bar = el("div", "dpt-bar"), seg = el("div", "tabs");
    seg.setAttribute("role", "tablist"); seg.setAttribute("aria-label", "Cách hiện / View");
    var VIEWS = ["read", "pv", "rv"], mode = "read";
    try {
      var sv = localStorage.getItem("dpt-mode");
      if (sv === "pv" || sv === "rv" || sv === "read") mode = sv;
      else if (sv === "" || sv === "vi-c3") mode = "rv";   // giá trị cũ: Ba cột, Việt và bản rà soát
    } catch (e) {}
    [["read", "Chỉ Việt", "Vietnamese", null],
     ["pv", "Pāli – Việt", "Pāli – Vietnamese", null],
     ["rv", "Rà soát", "Review", ["Chọn thẻ này để xem bản máy rà soát cạnh bản gốc và góp sức xem lại. Hai thẻ kia chỉ để đọc.",
       "Choose this tab to see the machine-checked text beside the original and help review it. The other two tabs are for reading only."]]].forEach(function (m) {
      var bt = bi("button", null, m[1], m[2]); bt.type = "button"; bt.setAttribute("role", "tab"); bt.setAttribute("data-v", m[0]);
      if (m[3]) bt.appendChild(info(m[3][0], m[3][1]));
      bt.addEventListener("click", function () { setMode(m[0]); try { localStorage.setItem("dpt-mode", m[0]); } catch (e) {} });
      seg.appendChild(bt);
    });
    function setMode(m) {
      cols.classList.remove("only-vi", "pv", "vi-c3"); main.setAttribute("data-view", m);
      if (m === "read") cols.classList.add("only-vi"); else if (m === "pv") cols.classList.add("pv");
      var bs = seg.querySelectorAll("[role=tab]"); for (var k = 0; k < bs.length; k++) bs[k].setAttribute("aria-selected", String(bs[k].getAttribute("data-v") === m));
    }
    bar.appendChild(seg);
    // Nút bật/tắt số đoạn (chỉ ở thẻ Chỉ Việt và Pāli – Việt; thẻ Rà soát luôn hiện số để đối chiếu). Nhớ ở dpt-nums (on | off).
    var numsWrap = el("div", "nums-wrap"), numsBtn = bi("button", "nums-btn", "Số đoạn", "Paragraph numbers");
    numsBtn.type = "button";
    numsWrap.appendChild(numsBtn);
    numsWrap.appendChild(info("Bật hoặc tắt số đoạn ở đầu mỗi đoạn. Chỉ đổi cách hiện trên trang này; thẻ Rà soát luôn hiện số đoạn để đối chiếu.",
      "Show or hide the paragraph numbers above each paragraph. This only changes how this page looks; the Review tab always shows them for reference."));
    function setNums(on) { main.setAttribute("data-nums", on ? "on" : "off"); numsBtn.setAttribute("aria-pressed", String(on)); }
    var numsOn = true;
    try { numsOn = localStorage.getItem("dpt-nums") !== "off"; } catch (e) {}
    setNums(numsOn);
    numsBtn.addEventListener("click", function () {
      numsOn = !numsOn; setNums(numsOn);
      try { localStorage.setItem("dpt-nums", numsOn ? "on" : "off"); } catch (e) {}
    });
    bar.appendChild(numsWrap);
    var tools = el("div", "bar-links");
    var gd = bi("a", "homebtn", "Hướng dẫn", "Guide"); gd.href = "/dpt/guide/"; tools.appendChild(gd);
    bar.appendChild(tools);
    // Đuôi trang (B5, Sư duyệt 17/12/2026): bỏ khung mời; chỉ còn một liên kết chữ nhỏ tới "Việc cần làm".
    var endc = bi("p", "join-one", "", ""); endc.id = "tham-gia";
    var jl = bi("a", null, "Việc cần làm", "Your reviews"); jl.href = joinHref(); endc.appendChild(jl);
    var srcEl = main.querySelector("p.src");
    if (srcEl) srcEl.insertAdjacentElement("afterend", endc); else cols.insertAdjacentElement("afterend", endc);
    // Chú giải màu chỉ hiện một lần, ở thẻ Rà soát.
    var lg = el("div", "legend legend-once");
    [["k", "đã rà", "reviewed"], ["w", "cần xem", "needs a look"]].forEach(function (x) { var s = el("span"); s.appendChild(el("i", "dot " + x[0])); s.appendChild(bi("span", null, x[1], x[2])); lg.appendChild(s); });
    [["orig", "Ananda", " chữ gốc, máy đã sửa", " original, changed by the machine"], ["fx", "Ānanda", " chữ máy sửa", " the machine's fix"], ["fx hd", "Tỷ-kheo", " chữ đã duyệt sửa", " approved correction"], ["fq", "Sanghati", " chữ máy nghi", " the machine doubts it"]].forEach(function (x) {
      var s = el("span"); s.appendChild(el("span", x[0], x[1])); s.appendChild(bi("span", null, x[2], x[3])); lg.appendChild(s);
    });
    lg.appendChild(bi("span", "lg-note", "Chạm hoặc rê chuột vào chữ được tô để xem chữ gốc và lý do.", "Tap or hover on a highlighted word to see the original and the reason."));
    bar.appendChild(lg);
    var title = main.querySelector(".title-sub") || main.querySelector(".title");
    if (title) title.insertAdjacentElement("afterend", stats);
    cols.parentNode.insertBefore(bar, cols);
    cols.classList.add("three");
    setMode(mode);

    // Chạm-sửa tại chỗ (B5, Sư duyệt 17/12/2026): chỉ bật khi máy chủ báo inline_open. Chạm một chữ máy nghi (.fq) mở thẻ nhỏ ngay dưới hàng;
    // mã thẻ (dpt-review.js) và hộp xác nhận (dpt-auth.js) chỉ nạp lúc chạm lần đầu, nên đọc kinh không gọi ra ngoài.
    var RV = "20261224a", reviewLoad = null, reviewOn = false;
    function loadReview(cb) {
      if (window.dptReview) return cb();
      if (reviewLoad) { reviewLoad.push(cb); return; }
      reviewLoad = [cb];
      ["dpt-review.css", "dpt-auth.css"].forEach(function (f) { var l = el("link"); l.rel = "stylesheet"; l.href = "/assets/" + f + "?v=" + RV; document.head.appendChild(l); });
      var list = ["dpt-word.js", "dpt-fix.js", "dpt-auth.js", "dpt-review.js"], q = 0;
      (function next() {
        if (q >= list.length) { var w = reviewLoad; reviewLoad = null; w.forEach(function (f) { f(); }); return; }
        var sc = el("script"); sc.src = "/assets/" + list[q++] + "?v=" + RV; sc.onload = next; sc.onerror = function () { reviewLoad = null; };
        document.head.appendChild(sc);
      })();
    }
    function hideOn() { return document.documentElement.hasAttribute("data-hide-doubt") && main.getAttribute("data-view") !== "rv"; }
    function openFix(w) {
      var own = w.closest(".para"); if (!own) return;
      var viEl, c3El, paliEl;
      if (own.getAttribute("lang") === "vi") { viEl = own; c3El = own.nextElementSibling; paliEl = own.previousElementSibling; }
      else { c3El = own; viEl = own.previousElementSibling; paliEl = viEl && viEl.previousElementSibling; }
      var j = Array.prototype.indexOf.call(pis, paliEl);
      if (j < 0 || !c3El || !c3El.classList.contains("c3")) return;
      var nEl = paliEl.querySelector(".n"), nth = Array.prototype.indexOf.call(own.querySelectorAll(".fq"), w);
      Array.prototype.forEach.call(cols.querySelectorAll(".fq-hit.cur"), function (x) { x.classList.remove("cur"); });
      w.classList.add("cur");
      loadReview(function () { window.dptReview.open({ el: w, pali: paliEl, vi: viEl, c3: c3El, sutta: sid || suttaId(), label: nEl ? nEl.textContent.trim() : "", no: j + 1, nth: Math.max(0, nth) }); });
    }
    cols.addEventListener("click", function (e) {
      var w = e.target.closest && e.target.closest(".fq-hit"); if (!w || !reviewOn || hideOn()) return;
      e.preventDefault(); openFix(w);
    });
    cols.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var w = e.target.closest && e.target.closest(".fq-hit"); if (!w || !reviewOn || hideOn()) return;
      e.preventDefault(); openFix(w);
    });
    // Rê chuột (hoặc chạm) vào chữ máy sửa (.fx) hay chữ máy nghi (.fq) thì cột Pāli tô sáng chữ tương ứng (lõi tô sáng của dpt-fix.js).
    // Không cần đăng nhập hay cổng tại chỗ: chỉ nạp dpt-word.js và dpt-fix.js lúc rê lần đầu. Cột Pāli đang ẩn thì bỏ qua.
    var coreLoad = null, hovPali = null;
    function loadCore(cb) {
      if (window.dptFix) return cb();
      if (coreLoad) { coreLoad.push(cb); return; }
      coreLoad = [cb]; var q = ["dpt-word.js", "dpt-fix.js"], i = 0;
      (function next() {
        if (i >= q.length) { var w = coreLoad; coreLoad = null; w.forEach(function (f) { f(); }); return; }
        var sc = el("script"); sc.src = "/assets/" + q[i++] + "?v=" + RV; sc.onload = next; sc.onerror = function () { coreLoad = null; };
        document.head.appendChild(sc);
      })();
    }
    function paliOf(w) {
      var own = w.closest(".para"); if (!own) return null;
      var p = own.getAttribute("lang") === "vi" ? own.previousElementSibling : (own.classList.contains("c3") && own.previousElementSibling ? own.previousElementSibling.previousElementSibling : null);
      return p && p.classList.contains("pali") ? p : null;
    }
    function hoverOn(w) {
      var p = paliOf(w); if (!p || !p.offsetParent) return;
      loadCore(function () { if (hovPali && hovPali !== p) window.dptFix.clearHighlight(hovPali); hovPali = p; window.dptFix.highlightFor(p, w); });
    }
    function hoverOff() {
      if (document.querySelector(".dpp")) return;   // khay sửa đang mở tự giữ phần tô của nó
      if (hovPali && window.dptFix) window.dptFix.clearHighlight(hovPali); hovPali = null;
    }
    cols.addEventListener("mouseover", function (e) { var w = e.target.closest && e.target.closest(".fx:not(.hd), .fq"); if (w) hoverOn(w); });
    cols.addEventListener("mouseout", function (e) { var w = e.target.closest && e.target.closest(".fx:not(.hd), .fq"); if (w && !(e.relatedTarget && w.contains(e.relatedTarget))) hoverOff(); });
    document.addEventListener("click", function (e) { var w = e.target.closest && e.target.closest(".fx:not(.hd), .fq"); if (w && cols.contains(w)) hoverOn(w); else hoverOff(); });   // điện thoại: chạm chữ thì tô, chạm chỗ khác thì bỏ
    function enableFix() {
      if (!window.fetch) return;
      fetch("/api/dpt/me", { credentials: "same-origin" }).then(function (r) { return r.json(); }).then(function (d) {
        if (!d || !d.inline_open) return;
        reviewOn = true;
        Array.prototype.forEach.call(cols.querySelectorAll(".fq"), function (x) {
          x.classList.add("fq-hit"); x.setAttribute("tabindex", "0"); x.setAttribute("role", "button");
          x.setAttribute("aria-label", (x.textContent || "") + " — chữ máy nghi, bấm để xem / doubted word, press to look");
        });
        sentFromStorage();
      }).catch(function () {});
    }
    // "Đã gửi · chờ kiểm": đồng bộ giữa các thẻ trong cùng trang (dptfix:sent) và sau khi tải lại trong cùng tab (sessionStorage dpt-fix-sent)
    function rowByLabel(label) {
      for (var k = 0; k < pis.length; k++) { var n = pis[k].querySelector(".n"); if (n && n.textContent.trim() === label) return k; }
      return -1;
    }
    function markSent(label) {
      var k = rowByLabel(label); if (k < 0) return;
      var v = pis[k].nextElementSibling, c = v && v.nextElementSibling; if (!c) return;
      [pis[k], v, c].forEach(function (p) { p.classList.add("st-sent"); });
      var ph = c.querySelector(".ph"); if (ph) { ph.textContent = "Đã gửi · chờ kiểm"; if (window.dptChipsUi) window.dptChipsUi(); }
      Array.prototype.forEach.call([v, c].concat([]), function (p) { Array.prototype.forEach.call(p.querySelectorAll(".fq-hit"), function (x) { x.classList.remove("fq-hit", "cur"); x.removeAttribute("tabindex"); x.removeAttribute("role"); x.removeAttribute("aria-label"); }); });
    }
    function sentFromStorage() {
      var a = []; try { a = JSON.parse(sessionStorage.getItem("dpt-fix-sent") || "[]"); } catch (e) {}
      var me2 = sid || suttaId();
      (Array.isArray(a) ? a : []).forEach(function (x) { var i = String(x).indexOf("|"); if (i > 0 && String(x).slice(0, i) === me2) markSent(String(x).slice(i + 1)); });
    }
    document.addEventListener("dptfix:sent", function (ev) { var d = ev.detail || {}; if (d.sutta === (sid || suttaId())) markSent(d.row); });
    if (window.requestIdleCallback) requestIdleCallback(enableFix); else setTimeout(enableFix, 1200);

    // Tính năng 2 (Sư và Gemini duyệt thiết kế 16/12/2026): áp đính chính đã chấp nhận lên cột 3 và nút "Lưu PDF".
    // Chạy hoàn toàn trên trình duyệt: chỉ đọc hai tệp tĩnh (dpt/reviewed.json, dpt/corrections/<bài>.json), không gửi gì đi,
    // không lưu gì mới. Bài chưa rà soát xong thì nút mờ; chưa có tệp thì cũng mờ.
    var sid = (location.pathname.match(/^\/dpt\/([a-z]+\d+(?:\.\d+)*(?:-\d+)?)\/$/) || [])[1];
    var corrState = null, corrWait = [];
    function applyCorr(rows) {
      for (var key in rows) {
        var jj = parseInt(key, 10) - 1, pj = pis[jj], v2 = pj && pj.nextElementSibling, cc = v2 && v2.nextElementSibling;
        if (!cc || !cc.classList.contains("c3") || !rows[key] || typeof rows[key].text !== "string") continue;
        var tb = cc.querySelector(".c3t"); if (!tb) continue;
        var nn = tb.querySelector(".n"); tb.textContent = ""; if (nn) tb.appendChild(nn); tb.appendChild(document.createTextNode(rows[key].text)); tb.classList.add("acc");   // giữ số đoạn
        var jr2 = cc.querySelector(".join-row"); if (jr2) jr2.parentNode.removeChild(jr2);
        var ph = cc.querySelector(".ph"); if (ph) { ph.textContent = "Đã rà soát: chữ đã được chấp nhận"; if (window.dptChipsUi) window.dptChipsUi(); }
        cc.classList.remove("st-n", "st-flag"); cc.classList.add("st-ok");
      }
    }
    // cb(true) khi đã áp xong (hoặc bài không có đính chính); đọc một lần, các lần sau dùng lại.
    function ensureCorr(cb) {
      if (corrState === "done") return cb();
      corrWait.push(cb);
      if (corrState === "loading") return;
      corrState = "loading";
      function finish() { corrState = "done"; var w = corrWait; corrWait = []; w.forEach(function (f) { f(); }); }
      if (!window.fetch || !sid) return finish();
      fetch("/dpt/corrections/index.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (ix) {
        if (!ix || !ix.suttas || ix.suttas.indexOf(sid) < 0) return null;
        return fetch("/dpt/corrections/" + sid + ".json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; });
      }).then(function (d) { if (d && d.rows) applyCorr(d.rows); finish(); }).catch(finish);
    }
    if (window.requestIdleCallback) requestIdleCallback(function () { ensureCorr(function () {}); }); else setTimeout(function () { ensureCorr(function () {}); }, 1200);

    // Đầu và cuối bản in (ẩn trên màn hình): tên và mã bài, nguồn, điều kiện sử dụng. Dòng nguồn lấy từ p.src có sẵn.
    var ttl = h1 && h1.firstChild ? h1.firstChild.textContent.trim() : "";
    var crumb = document.querySelector("nav.crumb > span:last-child");
    var ph0 = el("div", "print-head");
    ph0.appendChild(el("b", null, (crumb ? crumb.textContent.trim() + " · " : "") + ttl));
    ph0.appendChild(el("span", null, "DhammaPāṭha · dhammaware.org"));
    cols.parentNode.insertBefore(ph0, cols);
    var pf = el("div", "print-foot"), srcP = main.querySelector("p.src");
    pf.appendChild(bi("p", null, (srcP ? srcP.textContent.trim() + " " : "") + "Bản rà soát: DhammaPāṭha (dhammaware.org). Nội dung theo CC BY-NC-ND 4.0, dùng cho mục đích phi thương mại.",
      "Pāli source: SuttaCentral, Mahāsaṅgīti edition. Vietnamese source: SuttaCentral, translation by Venerable Thích Minh Châu. Reviewed text: DhammaPāṭha (dhammaware.org). Licence: CC BY-NC-ND 4.0, for non-commercial use."));
    cols.parentNode.insertBefore(pf, cols.nextSibling);

    // Nút "Lưu PDF": mờ khi bài chưa nằm trong dpt/reviewed.json. Chọn "Cột 1 + 3" hoặc "Chỉ cột 3", rồi mở hộp thoại in.
    var pdfWrap = el("div", "pdf-wrap"), pdfBtn = bi("button", "pdf-btn off", "Lưu PDF", "Save as PDF"), pdfMenu = el("div", "pdf-menu"), pdfInfo = null;
    pdfBtn.type = "button"; pdfBtn.setAttribute("aria-disabled", "true"); pdfBtn.setAttribute("aria-haspopup", "menu");
    var TIP_OFF = ["Bài này chưa rà soát xong nên chưa lưu thành PDF được. Khi mọi chỗ máy nghi đã được người góp sức xem lại và người kiểm chấp nhận, nút này sẽ mở.",
      "This sutta has not finished review, so it cannot be saved as a PDF yet. Once every doubtful place has been looked at and accepted, this button will open."];
    var TIP_ON = ["Mở hộp thoại in; ở chỗ chọn máy in hãy chọn “Lưu thành PDF” (Save as PDF). Nếu đang mở trang từ Zalo hoặc Facebook, xin mở bằng trình duyệt ngoài (Chrome, Safari) rồi lưu. Bản in có tên bài, nguồn và điều kiện sử dụng.",
      "Opens the print dialog; choose “Save as PDF” as the printer. If you opened this page from Zalo or Facebook, please open it in your browser (Chrome, Safari) and save from there. The printout carries the sutta name, its sources and the terms of use."];
    function setPdfInfo(t) { if (pdfInfo) pdfWrap.removeChild(pdfInfo); pdfInfo = info(t[0], t[1]); pdfWrap.appendChild(pdfInfo); }
    [["c13", "Cột 1 + 3 (Pāli và bản rà soát)", "Columns 1 + 3 (Pāli and reviewed text)"], ["c3", "Chỉ cột 3 (bản rà soát)", "Column 3 only (reviewed text)"]].forEach(function (o) {
      var b = bi("button", null, o[1], o[2]); b.type = "button"; b.setAttribute("role", "menuitem");
      b.addEventListener("click", function () { pdfMenu.classList.remove("on"); pdfBtn.setAttribute("aria-expanded", "false"); printNow(o[0]); });
      pdfMenu.appendChild(b);
    });
    pdfWrap.appendChild(pdfBtn); pdfWrap.appendChild(pdfMenu); setPdfInfo(TIP_OFF);
    var root = document.documentElement;
    function clearPrint() { root.removeAttribute("data-print"); document.removeEventListener("touchstart", clearPrint, true); document.removeEventListener("click", clearPrint, true); }
    window.addEventListener("afterprint", clearPrint);
    function printNow(kind) {
      ensureCorr(function () {
        root.setAttribute("data-print", kind);
        // Trên điện thoại hộp thoại in có thể không báo afterprint: chạm hay bấm lại vào trang thì gỡ trạng thái in.
        setTimeout(function () { document.addEventListener("touchstart", clearPrint, true); document.addEventListener("click", clearPrint, true); }, 600);
        setTimeout(function () { window.print(); }, 50);
      });
    }
    pdfBtn.addEventListener("click", function (e) {
      if (pdfBtn.getAttribute("aria-disabled") === "true") return;
      e.stopPropagation(); var on = pdfMenu.classList.toggle("on"); pdfBtn.setAttribute("aria-expanded", String(on));
    });
    document.addEventListener("click", function (e) { if (!pdfWrap.contains(e.target)) { pdfMenu.classList.remove("on"); pdfBtn.setAttribute("aria-expanded", "false"); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { pdfMenu.classList.remove("on"); pdfBtn.setAttribute("aria-expanded", "false"); } });
    bar.insertBefore(pdfWrap, tools);
    function openPdf() { pdfBtn.classList.remove("off"); pdfBtn.setAttribute("aria-disabled", "false"); setPdfInfo(TIP_ON); }
    function loadReviewed() {
      if (!window.fetch || !sid) return;
      fetch("/dpt/reviewed.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (d && d.suttas && d.suttas.indexOf(sid) >= 0) openPdf();
      }).catch(function () {});
    }
    if (window.requestIdleCallback) requestIdleCallback(loadReviewed); else setTimeout(loadReviewed, 1200);
  }

  // 3. (Đã bỏ ở PR-4, 16/12/2026) Thẻ năm bộ và liên kết Hướng dẫn dựng bằng JavaScript ở các trang mục lục: mục lục nay là HTML tĩnh gọn (index_sets.py).
})();
/* Xoay ngang điện thoại (05/12/2026): nạp sau khi ba cột đã dựng, không phải dựng lại trang kinh. */
(function () { if (!document.querySelector("main .cols")) return; var s = document.createElement("script"); s.src = "/assets/dpt-xoay.js?v=20270102a"; document.body.appendChild(s); })();

/* Lời dẫn đầu trang đọc (Sư duyệt mẫu 07/12/2026): biểu tượng (i) do info-tip.js lo;
   trình duyệt nhớ người đọc có thu gọn lời dẫn hay không (localStorage dpt-intro). */
(function () {
  var KEY = "dpt-intro";
  var box = document.getElementById("gioi-thieu-trang");
  if (!box) return;
  // Tên ba cột trong lời dẫn tĩnh khớp với tiêu đề cột mới (không cần dựng lại trang).
  (function () {
    function mk(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    var hs = box.querySelectorAll(".intro-card h3"), names = ["Pāli", "Bản dịch gốc", "Bản rà soát"];
    for (var q = 0; q < hs.length && q < 3; q++) if (hs[q].firstChild && hs[q].firstChild.nodeType === 3) hs[q].firstChild.nodeValue = names[q];
    var ps = box.querySelectorAll(".intro-card p[lang=en]");
    if (ps[1]) ps[1].textContent = "Venerable Thích Minh Châu's translation, as published, untouched.";
    var pv = box.querySelectorAll(".intro-card p[lang=vi]");
    if (pv[1]) pv[1].textContent = "Bản dịch của Hòa thượng Thích Minh Châu, đúng như nguồn, chưa ai chạm vào.";
    var h3 = box.querySelectorAll(".intro-card h3"), en = ["Pāli", "Original translation", "Reviewed text"];
    // Tên tiếng Anh: thêm span lang=en cạnh tên Việt để CSS chọn theo ngôn ngữ giao diện.
    for (var r = 0; r < h3.length && r < 3; r++) if (h3[r].firstChild && h3[r].firstChild.nodeType === 3 && r > 0) {
      var vi = mk("span", null, names[r]); vi.setAttribute("lang", "vi");
      var e2 = mk("span", null, en[r]); e2.setAttribute("lang", "en");
      var wrap = mk("span", "bi"); wrap.appendChild(vi); wrap.appendChild(e2);
      h3[r].replaceChild(wrap, h3[r].firstChild);
    }
  })();
  box.removeAttribute("open");   // mặc định thu gọn (thẻ Rà soát đã có chú giải ngắn); người đọc mở thì trình duyệt nhớ
  try { if (localStorage.getItem(KEY) === "open") box.setAttribute("open", ""); } catch (err) {}
  box.addEventListener("toggle", function () {
    try { localStorage.setItem(KEY, box.open ? "open" : "closed"); } catch (err) {}
  });
})();

/* Mục lục /dpt/ (PR-4): liên kết có #<neo> (dn, trung-bo, tuong-ung-bo, tang-chi-bo, tieu-bo) thì mở đúng hàng <details>. */
(function () {
  function openFromHash() {
    var id = location.hash.slice(1), box = id && document.querySelector('details.idx-set[id="' + id.replace(/"/g, "") + '"]');
    if (box) { box.open = true; box.scrollIntoView(); }
  }
  window.addEventListener("hashchange", openFromHash);
  openFromHash();
})();

/* Mục lục /dpt/: mã mục cũ #truong-bo (trong các trang kinh, dấu trang đã lưu) đổi sang #dn (Sư duyệt 12/12/2026). */
(function () {
  function renameHash() {
    var el = location.hash === "#truong-bo" && document.getElementById("dn");
    if (el) { history.replaceState(null, "", location.pathname + location.search + "#dn"); el.scrollIntoView(); }
  }
  window.addEventListener("hashchange", renameHash);
  renameHash();
})();

/* Một ngôn ngữ mỗi lần: theo nút Tiếng Việt / English của site (.langs-switch), khoá dw-lang dùng chung. */
(function () {
  var root = document.documentElement;
  // Thanh vị trí và nút tìm trên 3.400 trang kinh là chữ Việt cố định trong HTML; bản Anh đổi bằng bảng này (không dựng lại trang)
  var CRUMB_EN = { "Mục lục": "Contents", "Báo cáo": "Report", "Trường Bộ": "Dīgha Nikāya", "Trung Bộ": "Majjhima Nikāya", "Tương Ưng Bộ": "Saṃyutta Nikāya", "Tăng Chi Bộ": "Aṅguttara Nikāya", "Tiểu Bộ": "Khuddaka Nikāya", "Tiểu Tụng": "Khuddakapāṭha", "Kinh Tập": "Suttanipāta" };
  // Nhãn trạng thái ở cột 3 (.ph): mã dựng bằng tiếng Việt; bản Anh đổi sang tiếng Anh, giữ chữ Việt gốc ở data-vi (Sư giao 24/12/2026)
  function chipEn(vi) {
    var m;
    if (vi === "Chưa rà soát") return "Not yet reviewed";
    if (vi === "Chờ người góp sức") return "Waiting for a volunteer";
    if (vi === "Đã gửi · chờ kiểm") return "Sent · waiting for a check";
    if (vi === "Đã rà soát: chữ đã được chấp nhận") return "Reviewed: the word was accepted";
    if ((m = vi.match(/^Máy đã sửa (\d+) chỗ: chờ người góp sức$/))) return "Machine fixed " + m[1] + (m[1] === "1" ? " place" : " places") + ": waiting for a volunteer";
    if ((m = vi.match(/^Máy nghi (\d+) chữ, chưa sửa: cần xem$/))) return "Machine unsure of " + m[1] + (m[1] === "1" ? " word" : " words") + ", not fixed: needs a look";
    if (vi === "Máy nghi ngờ ghép đoạn: cần xem") return "Machine unsure of the paragraph split: needs a look";
    if (vi === "Câu Việt chưa có đoạn Pāli tương ứng: cần xem") return "Vietnamese sentence with no matching Pāli paragraph: needs a look";
    if (vi === "Pāli chưa có câu Việt tương ứng: cần xem") return "Pāli with no matching Vietnamese sentence: needs a look";
    if (/^Đã rà soát/.test(vi)) return vi.replace(/^Đã rà soát/, "Reviewed");
    return vi;
  }
  window.dptChipsUi = function () {
    var en = document.documentElement.getAttribute("data-ui") === "en";
    document.querySelectorAll(".para .ph").forEach(function (ph) {
      var t = ph.firstChild, cur = t && t.__zh === t.nodeValue ? t.__en : ph.textContent;   // đang hiện tiếng Hoa thì so bằng chữ gốc
      if (ph.getAttribute("data-shown") !== cur) ph.setAttribute("data-vi", cur);   // chữ mới do mã vừa ghi (tiếng Việt)
      var out = en ? chipEn(ph.getAttribute("data-vi")) : ph.getAttribute("data-vi");
      ph.textContent = out; ph.setAttribute("data-shown", out);
    });
  };
  // Dòng nguồn và thanh bài trước/sau là chữ Việt cố định trong ~3.400 trang; bản Anh đổi bằng bảng này (chữ lạ giữ nguyên)
  var STATIC_EN = [
    ["Nguồn Pāli: ", "Pāli source: "], [". Nguồn Việt: ", ". Vietnamese source: "],
    ["SuttaCentral, bản Mahāsaṅgīti (gốc Chaṭṭha Saṅgāyana)", "SuttaCentral, Mahāsaṅgīti edition (from the Chaṭṭha Saṅgāyana)"],
    ["SuttaCentral, bản dịch Hòa thượng Thích Minh Châu", "SuttaCentral, translation by Venerable Thích Minh Châu"],
    [". Cả hai được máy lấy tự động từ kho dữ liệu của nguồn; mã bài và mã đoạn theo SuttaCentral.", ". Both were fetched automatically from the source's data store; sutta and paragraph codes follow SuttaCentral."],
    ["Bài trước", "Previous"], ["Bài sau", "Next"],
    ["Kinh tạng · Sutta", "Sutta Piṭaka"], ["Tiểu Tụng · Khuddakapāṭha", "Khuddakapāṭha"], ["Kinh Tập · Suttanipāta", "Suttanipāta"],
    ["Cây mục lục và mã bài theo SuttaCentral (dn1, mn10, sn12.2…), xếp tự động theo cấu trúc kho.", "Contents tree and sutta codes follow SuttaCentral (dn1, mn10, sn12.2…), arranged automatically from the source's structure."]
  ];
  // Khay mục lục bên trái: "Trường Bộ · DN" và "Mục lục Trường Bộ" lấy tên bộ từ CRUMB_EN
  [["Trường Bộ", "DN"], ["Trung Bộ", "MN"], ["Tương Ưng Bộ", "SN"], ["Tăng Chi Bộ", "AN"], ["Tiểu Bộ", "KN"]].forEach(function (b) {
    STATIC_EN.push([b[0] + " · " + b[1], CRUMB_EN[b[0]] + " · " + b[1]], ["Mục lục " + b[0], CRUMB_EN[b[0]] + " contents"]);
  });
  function staticEn(ui) {
    document.querySelectorAll("p.src, nav.pager, aside.side").forEach(function (box) {
      var w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), n;
      while ((n = w.nextNode())) {
        if (n.parentNode.closest("aside [lang]")) continue;   // đầu khay do mã dựng, đã có sẵn hai thứ tiếng
        if (n.__vi === undefined) n.__vi = n.nodeValue;
        var out = n.__vi;
        if (ui === "en") STATIC_EN.forEach(function (r) { if (out.trim() === r[0].trim() || out === r[0]) out = r[1]; });
        n.nodeValue = out;
      }
    });
    var pg = document.querySelector("nav.pager");
    if (pg) pg.setAttribute("aria-label", ui === "en" ? "Previous and next sutta" : "Bài trước và bài sau");
    var sd = document.querySelector("aside.side"), tr = sd && sd.querySelector("nav");
    if (sd) sd.setAttribute("aria-label", ui === "en" ? "Sutta Piṭaka contents" : "Mục lục Kinh tạng");
    if (tr) tr.setAttribute("aria-label", ui === "en" ? "Sutta Piṭaka tree" : "Cây Kinh tạng");
  }
  // Nhãn rê chuột (title, aria-label) cố định trong HTML hay do mã khác dựng: bản Việt giữ nguyên, bản Anh đổi theo bảng này (02/01/2027)
  var LABEL_EN = { "Trang chủ": "Home", "DhammaPāṭha · Mục lục": "DhammaPāṭha · Contents", "Mục lục / Contents": "Contents",
    "Giải thích / Help": "Help", "Giải thích": "Help", "Cách hiện / View": "View", "Tìm kiếm": "Search", "Tìm kiếm ( / )": "Search ( / )",
    "Từng bước: đăng ký, làm quen, rà một hàng": "Step by step: sign up, get started, review one row" };
  var uiNow = "vi";
  function label(el) {
    ["title", "aria-label"].forEach(function (a) {
      var v = el.getAttribute(a);
      if (uiNow === "en" && v && Object.prototype.hasOwnProperty.call(LABEL_EN, v)) {
        (el.__viLabel = el.__viLabel || {})[a] = v; el.setAttribute(a, LABEL_EN[v]);
      } else if (uiNow === "vi" && el.__viLabel && el.__viLabel[a] !== undefined) {
        if (v === LABEL_EN[el.__viLabel[a]]) el.setAttribute(a, el.__viLabel[a]);
        delete el.__viLabel[a];
      }
    });
  }
  function labels(node) {
    if (node.nodeType !== 1) return;
    label(node);
    node.querySelectorAll("[title], [aria-label]").forEach(label);
  }
  new MutationObserver(function (list) {
    if (uiNow !== "en") return;
    list.forEach(function (m) {
      if (m.type === "attributes") label(m.target); else [].forEach.call(m.addedNodes, labels);
    });
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["title", "aria-label"] });
  // Tên thẻ trình duyệt của trang mục lục và trang báo cáo; tên bài kinh giữ nguyên
  var viTitle = document.title;
  function tabTitle(ui) {
    if (root.hasAttribute("data-zh")) return;   // đang hiện tiếng Hoa: dpt-zh.js giữ tên thẻ
    var m = viTitle.match(/^.+? · (.+? Nikāya) · Mục lục · DhammaPāṭha$/), en = viTitle;
    if (m) en = m[1] + " · Contents · DhammaPāṭha";
    else if (viTitle === "DhammaPāṭha · Kinh Nikāya Pāli và Việt") en = "DhammaPāṭha · Nikāya suttas in Pāli and Vietnamese";
    else if (viTitle === "Báo cáo sửa lỗi bản kinh · DhammaPāṭha") en = "Text correction report · DhammaPāṭha";
    document.title = ui === "en" ? en : viTitle;
  }
  function setUi(ui) {
    root.setAttribute("data-ui", ui);
    uiNow = ui; labels(document.body); tabTitle(ui);
    staticEn(ui);
    document.querySelectorAll("nav.crumb a, nav.crumb > span:not([aria-hidden])").forEach(function (a) {
      if (!a.hasAttribute("data-vi")) a.setAttribute("data-vi", a.textContent);
      var vi = a.getAttribute("data-vi"); a.textContent = ui === "en" && CRUMB_EN[vi] ? CRUMB_EN[vi] : vi;
    });
    // Dòng phụ dưới tiêu đề ("Kinh Sa-môn Quả · Trường Bộ 2 (DN 2)"): bản Anh bỏ tên Việt, chỉ giữ bộ và số bài
    var sub = document.querySelector(".title-sub");
    if (sub && !sub.querySelector("[lang]")) {   // trang mục lục /dpt/ và /dpt/<bộ>/ đã có sẵn hai thứ tiếng và dấu (i); không ghi đè bằng textContent
      if (!sub.hasAttribute("data-vi")) sub.setAttribute("data-vi", sub.textContent);
      var vi = sub.getAttribute("data-vi"), m = vi.match(/·\s*(Trường Bộ|Trung Bộ|Tương Ưng Bộ|Tăng Chi Bộ|Tiểu Bộ|Tiểu Tụng|Kinh Tập)\s*(.*)$/);
      sub.textContent = ui === "en" && m ? CRUMB_EN[m[1]] + " " + m[2] : vi;
    }
    window.dptChipsUi();
    var nav = document.querySelector("nav.crumb"); if (nav) nav.setAttribute("aria-label", ui === "en" ? "Breadcrumb" : "Vị trí hiện tại");
    document.querySelectorAll("header.top button.tool").forEach(function (b) {
      if (!/^(Tìm kiếm|Search)/.test(b.getAttribute("aria-label") || "")) return;
      var l = ui === "en" ? "Search" : "Tìm kiếm", x = b.querySelector(".tool-txt");
      if (!b.disabled) { b.setAttribute("aria-label", l); b.title = l + " ( / )"; }
      if (x) x.textContent = l;
    });    document.querySelectorAll(".langs-switch button[data-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-lang") === ui ? "true" : "false");
    });
    document.dispatchEvent(new CustomEvent("dw-ui", { detail: { ui: ui } }));   // chân trang và nút "Có giúp ích không?" dựng lại theo ngôn ngữ
  }
  /* auto-lang:begin */
  // Chưa tự chọn ngôn ngữ thì theo trình duyệt; ngôn ngữ chưa có trên trang thì tiếng Anh
  function autoLang(){
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    for (var i = 0; i < list.length; i++) {
      var t = String(list[i]).toLowerCase().replace(/_/g, "-"), p = t.split("-")[0];
      if (p === "vi") return p;
      // Người Việt hay để trình duyệt tiếng Anh: múi giờ Việt Nam thì mở tiếng Việt (nhận biết trên máy, không dùng IP)
      if (p === "en") return /^Asia\/(Ho_Chi_Minh|Saigon)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? "vi" : "en";
      if (p === "zh") return /-hans\b/.test(t) ? "zh-hans" : /-(hant|tw|hk|mo)\b/.test(t) ? "zh-hant" : "zh-hans";
    }
    return "en";
  }
  /* auto-lang:end */
  var chosen = "vi", q = null, saved = null;
  try {
    q = new URLSearchParams(location.search).get("lang");
    saved = localStorage.getItem("dw-lang");
    chosen = q === "en" || q === "vi" ? q : saved === "en" || saved === "vi" || /^zh-/.test(saved || "") ? saved : autoLang();
  } catch (e) {}
  var ui = chosen === "vi" ? "vi" : "en";   // tiếng Hoa: dựng từ bản Anh rồi đổi chữ ở dpt-zh.js
  setUi(ui);
  // Tiếng Hoa: nạp thêm assets/dpt-zh.js, đổi chữ giao diện từ bản Anh
  function zh(code) {
    if (window.dptZh) return window.dptZh(code);
    if (!/^zh-/.test(code)) return;
    if (document.querySelector('script[data-dpt-zh]')) return;
    var sc = document.createElement("script"); sc.src = "/assets/dpt-zh.js?v=20261230h"; sc.setAttribute("data-dpt-zh", "");
    sc.onload = function () { window.dptZh(chosen); }; document.head.appendChild(sc);
  }
  zh(chosen);
  // Nút quả địa cầu (assets/lang-menu.js)
  window.dwLang = function () { return chosen; };
  window.dwSetLang = function (code) {
    chosen = code;
    zh(code);
    setUi(code === "vi" ? "vi" : "en");
    try { localStorage.setItem("dw-lang", code); } catch (err) {}
  };
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".langs-switch button[data-lang]");
    if (!b) return;
    var next = b.getAttribute("data-lang");
    chosen = next; zh(next);
    setUi(next);
    try { localStorage.setItem("dw-lang", next); } catch (err) {}
  });
})();

/* Liên kết hai chiều DhammaPāṭha ↔ DhammaSadda (Sư cho phép 09/12/2026): nạp nhẹ, chỉ trên trang kinh. */
(function () {
  if (!document.querySelector(".para.pali")) return;
  var sc = document.createElement("script"); sc.src = "/assets/dpt-sadda.js?v=20261224a"; sc.defer = true; document.head.appendChild(sc);
})();

/* Mục lục thu gọn sát mép (Sư duyệt mẫu 18/12/2026): từ 641px dải mảnh 40px, rê chuột (trễ 200ms) mở lớp phủ không đẩy ba cột; "Ghim" nhớ ở dpt-toc-pin. ≤640px dùng ngăn kéo. Dựng bằng JavaScript nên 3.400 trang HTML không đổi. */
(function () {
  var sh = document.querySelector(".shell"), sd = sh && sh.querySelector(":scope > aside.side");
  if (!sd || !sh.querySelector(":scope > main")) return;
  var small = matchMedia("(max-width:640px)"), t = null;
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; }
  var BI = function (vi, en) { return '<span lang="vi">' + vi + '</span><span lang="en">' + en + "</span>"; };
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>';
  var oldH = sd.querySelector(":scope > h2");
  var panel = el("div", "panel");
  while (sd.firstChild) { if (sd.firstChild === oldH) { sd.removeChild(oldH); continue; } panel.appendChild(sd.firstChild); }
  var head = el("div", "panel-head");
  head.appendChild(el("h2", "", BI("Mục lục", "Contents")));
  head.appendChild(el("span", "dpt-i", 'i<span class="dpt-tip">' +
    BI("Rê chuột vào dải bên trái để mở Mục lục; rời ra thì tự thu lại. Bấm Ghim để giữ Mục lục luôn mở (nhớ trong trình duyệt này). Trên điện thoại, bấm nút Mục lục để mở ngăn kéo.",
       "Hover the strip on the left to open the contents; move away and it closes. Press Pin to keep it open (remembered in this browser). On a phone, tap the Contents button to open the drawer.") + "</span>"));
  head.lastChild.setAttribute("tabindex", "0"); head.lastChild.setAttribute("role", "button"); head.lastChild.setAttribute("aria-label", "Giải thích / Help");
  var pin = el("button", "pin-btn", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l-1 7 4 3v2H6v-2l4-3z"/><path d="M12 15v6"/></svg>' + BI("Ghim", "Pin"));
  pin.type = "button"; pin.setAttribute("aria-pressed", "false");
  head.appendChild(pin); panel.insertBefore(head, panel.firstChild);
  var rail = el("button", "rail", '<span class="rail-ico">' + ICON + "</span>" + '<span class="rail-txt">' + BI("Mục lục", "Contents") + "</span>");
  rail.type = "button"; rail.setAttribute("aria-label", "Mục lục / Contents");
  sd.appendChild(rail); sd.appendChild(panel);
  var bd = el("div", "toc-backdrop"); bd.hidden = true;
  var fab = el("button", "toc-fab", ICON + BI("Mục lục", "Contents")); fab.type = "button";
  document.body.appendChild(bd); document.body.appendChild(fab);
  sh.classList.add("toc-rail"); document.documentElement.classList.add("toc-on");
  function open(v) { sd.classList.toggle("open", v); bd.hidden = !(v && small.matches); }
  function setPin(v, save) {
    sh.classList.toggle("is-pinned", v); pin.setAttribute("aria-pressed", v ? "true" : "false"); if (v) open(false);
    if (save) try { localStorage.setItem("dpt-toc-pin", v ? "1" : "0"); } catch (e) {}
  }
  try { if (localStorage.getItem("dpt-toc-pin") === "1" && !small.matches) setPin(true, false); } catch (e) {}
  pin.addEventListener("click", function () { setPin(!sh.classList.contains("is-pinned"), true); });
  rail.addEventListener("mouseenter", function () { if (small.matches) return; clearTimeout(t); t = setTimeout(function () { open(true); }, 200); });
  rail.addEventListener("click", function () { open(true); });
  sd.addEventListener("mouseenter", function () { clearTimeout(t); });
  sd.addEventListener("mouseleave", function () { if (small.matches || sh.classList.contains("is-pinned")) return; clearTimeout(t); t = setTimeout(function () { open(false); }, 250); });
  fab.addEventListener("click", function () { open(true); });
  // Điện thoại: nút Mục lục lùi xuống khi cuộn xuống để khỏi che chữ, hiện lại khi cuộn lên hoặc chạm đáy trang (không phụ thuộc giảm chuyển động)
  var lastY = window.pageYOffset || 0;
  window.addEventListener("scroll", function () {
    var y = window.pageYOffset || 0, atEnd = innerHeight + y >= document.documentElement.scrollHeight - 8;
    fab.classList.toggle("away", y > lastY + 6 && y > 120 && !atEnd && !sd.classList.contains("open"));
    if (y < lastY - 6 || atEnd) fab.classList.remove("away");
    lastY = y;
  }, { passive: true });
  bd.addEventListener("click", function () { open(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") open(false); });
  var ch = small.addEventListener ? "addEventListener" : "addListener";
  small[ch]("change", function () { open(false); });
})();
