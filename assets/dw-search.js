/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
   Tìm kiếm toàn website (Sư giao 06/12/2026): hộp tìm nổi, mở bằng nút "Tìm kiếm" hoặc phím / và Ctrl+K.
   Dữ liệu là tệp tĩnh do tools/build_search.mjs dựng ở /search/ (site.json: các trang; kinh-<bộ>.json: toàn văn kinh,
   chỉ tải khi người dùng tìm). Không máy chủ, không AI, không gửi chữ gõ đi đâu. Mọi chữ đưa vào trang bằng textContent. */
(function () {
  "use strict";
  var V = "20261229a", box, inp, list, stat, help, ready = false;
  var scope = "all", exact = false, siteData = null, kinh = {}, loading = {}, BO = ["mn", "dn", "sn", "an", "kn"], seq = 0, lastFocus = null, sel = -1;
  function lang() { var h = (window.dwLang && window.dwLang()) || document.documentElement.lang || "vi"; return /^zh-han[st]$/i.test(h) ? h.toLowerCase() : h.slice(0, 2) === "vi" ? "vi" : "en"; }
  var S = {
    vi: { ph: "Tìm trong DhammaWare, kể cả toàn văn kinh…", all: "Tất cả", pages: "Trang web", sutta: "Kinh", exact: "Đúng dấu", close: "Đóng", btn: "Tìm kiếm",
      tipLabel: "Hướng dẫn tìm kiếm", tip: "Gõ chữ có dấu hay không dấu đều được: \"kammasadhamma\" ra Kammāsadhamma. Gõ một cụm từ để tìm đúng cụm ấy trong từng bài kinh (cả Pāli lẫn Việt). Không ra thì máy tìm các chữ cùng nằm trong một đoạn. Bấm \"Đúng dấu\" để chỉ khớp chữ viết đúng dấu như đã gõ. Phím / hoặc Ctrl+K mở hộp; mũi tên chọn; Enter mở; Esc đóng.",
      hint: "Gõ ít nhất hai chữ cái.", none: "Không thấy kết quả. Thử gõ ít chữ hơn, hoặc bỏ chữ \"Đúng dấu\".", loadingK: function (n, m) { return "Đang tải kho kinh… " + n + "/" + m; },
      kinhN: function (n, shown) { return n + " bài kinh có cụm này" + (n > shown ? " (hiện " + shown + " bài đầu)" : ""); }, siteN: function (n) { return n + " trang"; },
      kinds: { faq: "Hỏi đáp", about: "Giới thiệu", policy: "Chính sách", guide: "Hướng dẫn", sadda: "DhammaSadda", page: "Trang" }, rows: function (n) { return n + " chỗ"; }, pali: "Pāli", viet: "Việt", more: "Còn", andMode: "Không có cụm nguyên văn; hiện các đoạn chứa đủ các chữ." },
    en: { ph: "Search DhammaWare, including the full text of the suttas…", all: "All", pages: "Pages", sutta: "Suttas", exact: "Exact marks", close: "Close", btn: "Search",
      tipLabel: "Search help", tip: "Type with or without diacritics: \"kammasadhamma\" finds Kammāsadhamma. Type a phrase to find that exact phrase in each sutta (Pāli and Vietnamese). If there is none, the words are searched together within one passage. Tick \"Exact marks\" to match the diacritics as typed. Press / or Ctrl+K to open, arrows to choose, Enter to open, Esc to close. The suttas are in Pāli and Vietnamese only.",
      hint: "Type at least two letters.", none: "No result. Try fewer words, or untick \"Exact marks\".", loadingK: function (n, m) { return "Loading the sutta text… " + n + "/" + m; },
      kinhN: function (n, shown) { return n + " suttas contain this" + (n > shown ? " (first " + shown + " shown)" : ""); }, siteN: function (n) { return n + " pages"; },
      kinds: { faq: "FAQ", about: "About", policy: "Policy", guide: "Guide", sadda: "DhammaSadda", page: "Page" }, rows: function (n) { return n + (n === 1 ? " place" : " places"); }, pali: "Pāli", viet: "Vietnamese", more: "More", andMode: "No exact phrase; showing passages that contain all the words." },
    "zh-hant": { ph: "搜尋 DhammaWare，含經文全文…", all: "全部", pages: "網頁", sutta: "經文", exact: "區分變音符號", close: "關閉", btn: "搜尋",
      tipLabel: "搜尋說明", tip: "有無變音符號都可以：「kammasadhamma」可找到 Kammāsadhamma。輸入詞組可在每部經（巴利語與越南語）中查找該詞組。勾選「區分變音符號」則須完全一致。按 / 或 Ctrl+K 開啟，方向鍵選擇，Enter 開啟，Esc 關閉。經文只有巴利語與越南語。",
      hint: "請輸入至少兩個字母或一個漢字。", none: "沒有結果。請減少詞語，或取消「區分變音符號」。", loadingK: function (n, m) { return "正在載入經文… " + n + "/" + m; },
      kinhN: function (n, shown) { return n + " 部經含有此詞" + (n > shown ? "（顯示前 " + shown + " 部）" : ""); }, siteN: function (n) { return n + " 個頁面"; },
      kinds: { faq: "常見問答", about: "關於", policy: "政策", guide: "指南", sadda: "DhammaSadda", page: "頁面" }, rows: function (n) { return n + " 處"; }, pali: "巴利語", viet: "越南語", more: "另有", andMode: "沒有完全相同的詞組；顯示同時含有各詞的段落。" },
    "zh-hans": { ph: "搜索 DhammaWare，含经文全文…", all: "全部", pages: "网页", sutta: "经文", exact: "区分变音符号", close: "关闭", btn: "搜索",
      tipLabel: "搜索说明", tip: "有无变音符号都可以：“kammasadhamma”可找到 Kammāsadhamma。输入词组可在每部经（巴利语与越南语）中查找该词组。勾选“区分变音符号”则须完全一致。按 / 或 Ctrl+K 打开，方向键选择，Enter 打开，Esc 关闭。经文只有巴利语与越南语。",
      hint: "请输入至少两个字母或一个汉字。", none: "没有结果。请减少词语，或取消“区分变音符号”。", loadingK: function (n, m) { return "正在载入经文… " + n + "/" + m; },
      kinhN: function (n, shown) { return n + " 部经含有此词" + (n > shown ? "（显示前 " + shown + " 部）" : ""); }, siteN: function (n) { return n + " 个页面"; },
      kinds: { faq: "常见问答", about: "关于", policy: "政策", guide: "指南", sadda: "DhammaSadda", page: "页面" }, rows: function (n) { return n + " 处"; }, pali: "巴利语", viet: "越南语", more: "另有", andMode: "没有完全相同的词组；显示同时含有各词的段落。" }
  };
  function t() { return S[lang()]; }
  // Bỏ dấu từng chữ một: độ dài không đổi để vị trí khớp trên bản gốc không lệch.
  function fold(s) {
    var f = s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[đĐ]/g, "d").toLowerCase();
    if (f.length === s.length) return f;
    var o = ""; for (var i = 0; i < s.length; i++) { var c = s[i].normalize("NFD")[0] || s[i]; o += c === "đ" || c === "Đ" ? "d" : c.toLowerCase(); } return o;
  }
  // Ý gần nghĩa (không dùng AI): gõ chữ bên trái thì cũng tìm chữ bên phải.
  var SYN = { gia: ["phi", "tien", "mien"], phi: ["gia", "tien"], tien: ["phi", "quyen", "gop"], mat: ["phi"], cai: ["tai", "install"], tai: ["download", "cai"], download: ["tai"], install: ["cai"], loi: ["sai", "error"], sai: ["loi"], error: ["loi"],
    rieng: ["bao", "mat", "privacy"], privacy: ["bao", "mat", "rieng"], dang: ["nhap", "tham"], login: ["dang", "nhap"], free: ["mien", "phi"], cost: ["phi", "free"], price: ["phi", "free"], donate: ["quyen", "gop"] };
  function terms(q) { return q.split(/[^a-z0-9\u3400-\u9fff]+/).filter(Boolean); }
  function tooShort(q) { return q.length < (/[\u3400-\u9fff]/.test(q) ? 1 : 2); }   // một chữ Hán đã đủ nghĩa để tìm
  function getJSON(u) { return fetch(u, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); }); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  // Vẽ đoạn trích, tô những chỗ khớp (đọc vị trí từ bản bỏ dấu, cắt trên bản gốc).
  function snippet(orig, f, ks, at) {
    var a = Math.max(0, at - 70), b = Math.min(orig.length, at + 110), p = el("span", "dws-sn");
    if (a > 0) p.appendChild(document.createTextNode("… "));
    var seg = orig.slice(a, b), fs = f.slice(a, b), pos = 0, hits = [];
    ks.forEach(function (k) { var i = 0; while (k && (i = fs.indexOf(k, i)) >= 0) { hits.push([i, i + k.length]); i += k.length; } });
    hits.sort(function (x, y) { return x[0] - y[0]; });
    hits.forEach(function (h) { if (h[0] < pos) return; p.appendChild(document.createTextNode(seg.slice(pos, h[0]))); p.appendChild(el("mark", "", seg.slice(h[0], h[1]))); pos = h[1]; });
    p.appendChild(document.createTextNode(seg.slice(pos) + (b < orig.length ? " …" : "")));
    return p;
  }
  function item(href, title, sub, kind) {
    var a = el("a", "dws-it"); a.href = href; a.setAttribute("role", "option");
    var h = el("span", "dws-t"); h.appendChild(el("b", "", title)); if (kind) h.appendChild(el("i", "dws-k", kind)); a.appendChild(h);
    if (sub) a.appendChild(sub); return a;
  }
  function group(title, note) { var g = el("div", "dws-g"); g.appendChild(el("h3", "", title)); if (note) g.appendChild(el("p", "dws-note", note)); return g; }

  function searchSite(q, ks) {
    var L = lang(), out = [];
    var ex = ks.map(function (k) { return [k].concat(SYN[k] || []); });
    siteData.forEach(function (d) {
      if (d.l !== L && !(/^zh-/.test(L) && d.l === "en" && d.k === "sadda")) return;   // chưa có mục từ tiếng Hoa: dẫn sang bản tiếng Anh
      if (!d._f) { d._f = { t: fold(d.t), b: fold(d.b), x: fold(d.x || "") }; }
      var sc = 0, ok = true;
      if (d._f.t.indexOf(q) >= 0) sc += 60; else if (d._f.b.indexOf(q) >= 0) sc += 20;
      ex.forEach(function (alts, i) {
        var best = 0;
        alts.forEach(function (k, j) { var w = j ? 0.5 : 1; if (d._f.t.indexOf(k) >= 0) best = Math.max(best, 12 * w); else if (d._f.x.indexOf(k) >= 0) best = Math.max(best, 9 * w); else if (d._f.b.indexOf(k) >= 0) best = Math.max(best, 3 * w); });
        if (!best) ok = false; sc += best;
      });
      if (ok && sc) out.push([sc, d]);
    });
    out.sort(function (a, b) { return b[0] - a[0]; }); return out.slice(0, 12).map(function (x) { return x[1]; });
  }
  function renderSite(res, q, ks) {
    if (!res.length) return;
    var g = group(t().pages + " · " + t().siteN(res.length));
    res.forEach(function (d) {
      var bf = fold(d.b), at = -1; for (var i = 0; i < ks.length && at < 0; i++) at = bf.indexOf(ks[i]);
      var sub = at >= 0 ? snippet(d.b, bf, ks, at) : el("span", "dws-sn", d.b.slice(0, 140) + (d.b.length > 140 ? " …" : ""));
      g.appendChild(item(d.u, d.t, sub, t().kinds[d.k] || ""));
    });
    list.appendChild(g);
  }
  function loadShard(bo) {
    if (kinh[bo]) return Promise.resolve(kinh[bo]);
    if (loading[bo]) return loading[bo];
    return (loading[bo] = getJSON("/search/kinh-" + bo + ".json?v=" + V).then(function (arr) {
      arr.forEach(function (s) { s.f = s.r.map(function (r) { return fold(r[2]); }); s.ft = fold(s.t + " " + s.s + " " + s.u); }); kinh[bo] = arr; return arr;
    }));
  }
  function searchKinh(q, ks, my, strong) {
    var info = null, done = 0, found = [], mode = "phrase", tn = t();
    list.appendChild((function () { var p = el("p", "dws-load", tn.loadingK(0, BO.length)); p.id = "dws-load"; return p; })());
    var chain = Promise.resolve();
    BO.forEach(function (bo) {
      chain = chain.then(function () { if (my !== seq) return null; return loadShard(bo).then(function (arr) { done++; var l = document.getElementById("dws-load"); if (l) l.textContent = tn.loadingK(done, BO.length); return arr; }); });
    });
    return chain.then(function () {
      if (my !== seq) return;
      var l = document.getElementById("dws-load"); if (l) l.remove();
      function scan(phrase) {
        var res = [];
        BO.forEach(function (bo) { (kinh[bo] || []).forEach(function (s) {
          var hits = [], titleHit = !phrase ? false : s.ft.indexOf(q) >= 0;
          s.f.forEach(function (f, i) {
            var at = -1;
            if (phrase) { at = exact ? s.r[i][2].toLowerCase().indexOf(q0.toLowerCase()) : f.indexOf(q); }
            else { var all = ks.length > 1 && ks.every(function (k) { return f.indexOf(k) >= 0; }); if (all) at = f.indexOf(ks[0]); }
            if (at >= 0) hits.push([i, at]);
          });
          if (hits.length || titleHit) res.push({ s: s, hits: hits, tt: titleHit });
        }); });
        return res;
      }
      var q0 = inp.value.trim();
      found = scan(true);
      if (!found.length && ks.length > 1 && !strong) { found = scan(false); mode = "and"; }
      found.sort(function (a, b) { return (b.tt - a.tt) || (b.hits.length - a.hits.length); });
      if (!found.length) return;
      var shown = Math.min(found.length, 40), g = group(tn.sutta + " · " + tn.kinhN(found.length, shown), mode === "and" ? tn.andMode : "");
      found.slice(0, shown).forEach(function (r) {
        var s = r.s, wrap = el("span", "dws-wrap"), ke = mode === "phrase" ? [q] : ks;
        r.hits.slice(0, 2).forEach(function (h) {
          var row = s.r[h[0]], line = el("span", "dws-line"); line.appendChild(el("em", "", row[1] === "p" ? tn.pali : tn.viet)); line.appendChild(snippet(row[2], s.f[h[0]], ke, h[1])); wrap.appendChild(line);
        });
        if (r.hits.length > 2) wrap.appendChild(el("span", "dws-more", tn.more + " " + (r.hits.length - 2) + " " + tn.rows(r.hits.length - 2).replace(/^\d+ /, "")));
        var first = r.hits.length ? s.r[r.hits[0][0]][0] : "";
        g.appendChild(item("/dpt/" + s.u + "/?hl=" + encodeURIComponent(q0) + (first ? "#" + first : ""), s.t, wrap, s.s.replace(/^.*?·\s*/, "") ? s.s : ""));
      });
      list.appendChild(g);
    });
  }
  var timer = 0;
  function run() {
    var raw = inp.value.trim(), q = fold(raw), my = ++seq, tn = t();
    list.textContent = ""; sel = -1; stat.textContent = "";
    if (tooShort(q)) { stat.textContent = tn.hint; return; }
    var ks = terms(q); if (!ks.length) ks = [q];
    var work = [];
    if (scope !== "sutta") { if (!siteData) { work.push(getJSON("/search/site.json?v=" + V).then(function (d) { siteData = d; })); } }
    Promise.all(work).then(function () {
      if (my !== seq) return;
      var sres = scope !== "sutta" ? searchSite(q, ks) : [];
      renderSite(sres, q, ks);
      // Khi đã có trang trùng cả cụm trong tiêu đề thì không gom các đoạn kinh chỉ chứa đủ chữ rời (đỡ nhiễu).
      var strong = sres.some(function (d) { return d._f.t.indexOf(q) >= 0; });
      if (scope !== "pages") return searchKinh(q, ks, my, strong);
    }).then(function () {
      if (my !== seq) return;
      if (!list.querySelector(".dws-it")) { var n = el("p", "dws-none", tn.none); list.appendChild(n); }
      setSel(0);
    }).catch(function () { if (my === seq) { list.textContent = ""; list.appendChild(el("p", "dws-none", tn.none)); } });
  }
  function items() { return list.querySelectorAll(".dws-it"); }
  function setSel(i) { var it = items(); if (!it.length) return; sel = (i + it.length) % it.length; it.forEach(function (x, k) { x.classList.toggle("on", k === sel); x.setAttribute("aria-selected", k === sel ? "true" : "false"); }); it[sel].scrollIntoView({ block: "nearest" }); }
  function build() {
    var tn = t();
    box = el("div", "dws"); box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", tn.btn);
    var back = el("div", "dws-back"); back.addEventListener("click", close); box.appendChild(back);
    var card = el("div", "dws-card"); box.appendChild(card);
    var top = el("div", "dws-top");
    var ic = document.createElementNS("http://www.w3.org/2000/svg", "svg"); ic.setAttribute("viewBox", "0 0 24 24"); ic.setAttribute("class", "dws-ic"); ic.setAttribute("width", "22"); ic.setAttribute("height", "22"); ic.setAttribute("aria-hidden", "true");
    ic.innerHTML = '<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M16 16l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>';
    top.appendChild(ic);
    inp = el("input"); inp.type = "search"; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("aria-label", tn.btn); top.appendChild(inp);
    var x = el("button", "dws-x", "Esc"); x.type = "button"; x.title = tn.close; x.addEventListener("click", close); top.appendChild(x); card.appendChild(top);
    var bar = el("div", "dws-bar");
    var chips = el("div", "dws-chips"); chips.setAttribute("role", "group");
    [["all", "all"], ["pages", "pages"], ["sutta", "sutta"]].forEach(function (p) { var b = el("button", "dws-chip", ""); b.type = "button"; b.dataset.sc = p[0]; b.addEventListener("click", function () { scope = p[0]; paint(); run(); inp.focus(); }); chips.appendChild(b); });
    bar.appendChild(chips);
    var lab = el("label", "dws-ex"); var cb = el("input"); cb.type = "checkbox"; cb.addEventListener("change", function () { exact = cb.checked; run(); }); lab.appendChild(cb); lab.appendChild(el("span", "dws-extx", "")); bar.appendChild(lab);
    var ib = el("button", "dws-i", "i"); ib.type = "button"; ib.setAttribute("aria-expanded", "false"); (window.infoTips = window.infoTips || []).push([".dws-i", function () { return help; }]); bar.appendChild(ib);
    card.appendChild(bar);
    help = el("p", "dws-help"); help.hidden = true; card.appendChild(help);
    stat = el("p", "dws-stat"); stat.setAttribute("aria-live", "polite"); card.appendChild(stat);
    list = el("div", "dws-list"); list.setAttribute("role", "listbox"); card.appendChild(list);
    list.addEventListener("click", pick);
    document.body.appendChild(box);
    inp.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(run, 180); });
    box.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); setSel(sel + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setSel(sel - 1); }
      else if (e.key === "Enter" && e.target === inp) { var it = items(); if (it[sel]) { e.preventDefault(); it[sel].click(); } }
      else if (e.key === "Tab") { var f = box.querySelectorAll("input,button"); var a = [].filter.call(f, function (n) { return !n.disabled && n.offsetParent; }); if (!a.length) return; var i = a.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); a[a.length - 1].focus(); } else if (!e.shiftKey && i === a.length - 1) { e.preventDefault(); a[0].focus(); } }
    });
    ready = true;
  }
  // Bấm một kết quả thì đóng hộp: đích ở ngay trang đang mở thì trình duyệt không tải lại, hộp sẽ che mất chỗ cần xem.
  // Ctrl/Cmd/Shift + bấm (mở thẻ hay cửa sổ mới) thì giữ hộp; bấm chuột giữa không sinh sự kiện click.
  function pick(e) {
    var a = e.target.closest && e.target.closest("a.dws-it");
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    var here = a.hash && a.pathname === location.pathname && a.search === location.search && a.host === location.host, again = here && a.hash === location.hash;
    close(true);
    if (!here) return;
    setTimeout(function () {
      // Đúng địa chỉ đang đứng thì không có sự kiện hashchange: tự báo để trang vẽ lại, mở mục và cuộn tới.
      if (again) window.dispatchEvent(new HashChangeEvent("hashchange"));
      var id = decodeURIComponent(a.hash.slice(1)), d = document.getElementById(id);
      if (d) { if (again) d.scrollIntoView(); return; }
      // Trang kinh: mã trong địa chỉ là data-id của câu, không phải id, nên trình duyệt không tự cuộn.
      var seg = [].filter.call(document.querySelectorAll('.para [data-id="' + CSS.escape(id) + '"]'), function (n) { return n.getClientRects().length; })[0];
      if (seg) seg.scrollIntoView({ block: "center" });
    }, 0);
  }
  function paint() {
    var tn = t(); inp.placeholder = tn.ph; help.textContent = tn.tip;
    box.querySelectorAll(".dws-chip").forEach(function (b) { b.textContent = tn[b.dataset.sc === "pages" ? "pages" : b.dataset.sc]; b.setAttribute("aria-pressed", String(b.dataset.sc === scope)); });
    box.querySelector(".dws-extx").textContent = tn.exact; box.querySelector(".dws-i").setAttribute("aria-label", tn.tipLabel);
  }
  function open(q) {
    if (inl && inl.wrap.isConnected && !inl.wrap.closest('[hidden]') && inl.input.offsetParent) { useInline(); if (typeof q === 'string') inl.input.value = q; inl.input.focus(); inl.input.select(); if (!tooShort(inl.input.value.trim())) { inl.pop.hidden = false; inlFit(); run(); } return; }
    if (!ready) build(); lastFocus = document.activeElement; paint(); box.hidden = false; document.documentElement.classList.add("dws-lock");
    if (typeof q === "string") inp.value = q; inp.focus(); inp.select(); if (!tooShort(inp.value.trim())) run(); else { list.textContent = ""; stat.textContent = t().hint; }
  }
  // toTarget: đang đi tới kết quả, không trả tiêu điểm về nút cũ (kẻo trang cuộn ngược lại).
  function close(toTarget) {
    if (!box) return; box.hidden = true; document.documentElement.classList.remove("dws-lock"); seq++;
    if (toTarget === true) { if (box.contains(document.activeElement)) document.activeElement.blur(); }
    else if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function bind() {
    document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-dw-search]"); if (b) { e.preventDefault(); open(); } });
    document.addEventListener("keydown", function (e) {
      var tag = (e.target.tagName || "").toLowerCase(), typing = tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable;
      if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); open(); }
      else if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); open(); }
    });
    var m = location.search.match(/[?&]tim=([^&]+)/); if (m) { try { open(decodeURIComponent(m[1].replace(/\+/g, " "))); } catch (_) {} }
  }

  // Mở bài kinh từ kết quả tìm: nhảy tới đúng đoạn và tô sẵn chữ vừa tìm (tham số ?hl=, không gửi đi đâu).
  function markHit() {
    var m = location.search.match(/[?&]hl=([^&]+)/); if (!m || location.pathname.indexOf("/dpt/") !== 0) return;
    var raw; try { raw = decodeURIComponent(m[1].replace(/\+/g, " ")).trim(); } catch (_) { return; }
    if (tooShort(raw)) return;
    var root = document.querySelector("main") || document.body;
    // Tìm trên chữ liền của cả đoạn, không theo từng mẩu: chữ đã sửa nằm trong thẻ riêng nên cụm tìm có thể vắt qua vài mẩu.
    function run(needles) {
      var count = 0;
      Array.prototype.forEach.call(root.querySelectorAll(".para"), function (para) {
        var w = document.createTreeWalker(para, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
          var p = n.parentNode; return /^(SCRIPT|STYLE|MARK)$/.test(p.nodeName) || p.closest(".hd-o") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
        var nodes = [], n, all = ""; while ((n = w.nextNode())) { nodes.push([n, all.length]); all += n.nodeValue; }
        var f = fold(all), spans = [];
        needles.forEach(function (nd) { var at = 0; while ((at = f.indexOf(nd, at)) >= 0) { spans.push([at, at + nd.length]); at += nd.length; } });
        if (!spans.length) return;
        spans.sort(function (a, b) { return a[0] - b[0]; });
        spans = spans.filter(function (sp, i) { return !i || sp[0] >= spans[i - 1][1]; });
        count += spans.length;
        nodes.forEach(function (x) {
          var txt = x[0].nodeValue, base = x[1], frag = null, pos = 0;
          spans.forEach(function (sp) {
            var s0 = Math.max(sp[0] - base, 0), s1 = Math.min(sp[1] - base, txt.length); if (s0 >= s1) return;
            frag = frag || document.createDocumentFragment();
            if (s0 > pos) frag.appendChild(document.createTextNode(txt.slice(pos, s0)));
            var mk = document.createElement("mark"); mk.className = "dws-hit"; mk.textContent = txt.slice(s0, s1); frag.appendChild(mk); pos = s1;
          });
          if (!frag) return;
          if (pos < txt.length) frag.appendChild(document.createTextNode(txt.slice(pos)));
          x[0].parentNode.replaceChild(frag, x[0]);
        });
      });
      return count;
    }
    var q = fold(raw);
    // Cột Pāli có dấu ngắt âm tiết chen giữa chữ: gỡ trước khi tô, đặt lại sau
    var pls = document.querySelectorAll(".para.pali"), S = window.paliShy;
    if (S) for (var si = 0; si < pls.length; si++) S.strip(pls[si]);
    try { if (!run([q])) run(terms(q).filter(function (k) { return k.length > 1; })); }
    finally { if (S) for (var sj = 0; sj < pls.length; sj++) S.apply(pls[sj]); }
    var id = ""; try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) {}
    var target = id ? document.getElementById(id) || (/^[\w.\-:]+$/.test(id) ? root.querySelector('.sg[data-id="' + id + '"]') : null) : null;
    // Cuộn tới chỗ khớp đang hiện: trước hết trong đúng hàng của số câu (cột Pāli có thể đang ẩn), rồi mới tới chỗ khớp đầu trang
    function shown(box) { var ms = box ? box.querySelectorAll("mark.dws-hit") : []; for (var i = 0; i < ms.length; i++) if (ms[i].getClientRects().length) return ms[i]; return null; }
    var pi = target && target.closest(".para.pali"), vi = pi && pi.nextElementSibling;
    var go = shown(vi) || shown(vi && vi.nextElementSibling) || shown(pi) || shown(root) || target; if (go) go.scrollIntoView({ block: "center" });
    if (target && target.classList) { target.classList.add("dws-row"); setTimeout(function () { target.classList.remove("dws-row"); }, 4000); }
  }
  if (document.readyState === "complete") setTimeout(markHit, 400); else window.addEventListener("load", function () { setTimeout(markHit, 400); });
  // Nạp tệp kiểu dáng một lần, TRƯỚC bind() vì ?tim= mở hộp ngay. Tệp chưa về mà hộp đã mở thì hộp còn trong suốt
  // (vẫn nhận chữ gõ), không để hiện trần: trước đây kính lúp phình to cả trang trong chốc lát (Sư gặp 12/12/2026).
  // Tệp về, lỗi, hoặc quá 5 giây thì bỏ lớp che.
  var guard = document.createElement("style"); guard.textContent = ".dws{position:fixed;inset:0;overflow:hidden;opacity:0}"; document.head.appendChild(guard);
  var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/assets/dw-search.css?v=" + V;
  function reveal() { guard.remove(); }
  l.onload = l.onerror = reveal; setTimeout(reveal, 5000); document.head.appendChild(l);

  // Ô tìm gõ tại chỗ ở Trang chủ (Sư duyệt 23/12/2026): dùng chung lõi run() ở trên, chỉ đổi nơi vẽ kết quả.
  // Khung kết quả nằm tuyệt đối dưới mép ô nên không đẩy nội dung xuống; chỉ mở khi bắt đầu gõ. Esc đóng và giữ chữ.
  var inl = null;
  function useInline() { if (!inl) return; inp = inl.input; list = inl.list; stat = inl.stat; }
  function inlClose() { if (inl) { inl.pop.hidden = true; inl.input.setAttribute("aria-expanded", "false"); seq++; } }
  function inlFit() {
    if (!inl || inl.pop.hidden) return;
    var vv = window.visualViewport, vh = vv ? vv.height : innerHeight, top = inl.input.getBoundingClientRect().bottom - (vv ? -vv.offsetTop : 0);
    inl.pop.style.maxHeight = Math.max(160, Math.min(vh - top - 16, 520)) + "px";   // chừa chỗ cho bàn phím ảo
  }
  // Màn hẹp: gợi ý ngắn hơn cho vừa ô
  function fitHint(i, long, short) {
    var mq = window.matchMedia("(max-width:480px)");
    function set() { i.placeholder = mq.matches && short ? short : long; }
    set(); if (mq.addEventListener) mq.addEventListener("change", set);
  }
  function mountInline() {
    var hs = document.querySelector(".hsearch"), btn = hs && hs.querySelector("button[data-dw-search]");
    if (!btn || hs.querySelector(".dws-in")) return;
    var tn = t(), w = el("div", "dws-in"), ns = "http://www.w3.org/2000/svg", ic = document.createElementNS(ns, "svg");
    ic.setAttribute("viewBox", "0 0 24 24"); ic.setAttribute("class", "dws-in-ic"); ic.setAttribute("width", "20"); ic.setAttribute("height", "20"); ic.setAttribute("aria-hidden", "true");
    ic.innerHTML = '<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M16 16l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>';
    var i = el("input"); i.type = "search"; i.autocomplete = "off"; i.spellcheck = false; fitHint(i, btn.textContent.trim(), btn.getAttribute("data-ph-short")); i.setAttribute("aria-label", tn.btn); i.setAttribute("role", "combobox"); i.setAttribute("aria-expanded", "false");
    var k = el("kbd", "dws-in-k", "/"); k.setAttribute("aria-hidden", "true");
    var pop = el("div", "dws-pop"); pop.hidden = true;
    var st = el("p", "dws-stat"); st.setAttribute("aria-live", "polite"); var ls = el("div", "dws-list"); ls.setAttribute("role", "listbox");
    pop.appendChild(st); pop.appendChild(ls); w.appendChild(ic); w.appendChild(i); w.appendChild(k); w.appendChild(pop);
    inl = { input: i, list: ls, stat: st, pop: pop, wrap: w };
    btn.replaceWith(w);
    i.addEventListener("input", function () {
      useInline(); clearTimeout(timer);
      if (!i.value.trim()) { inlClose(); return; }
      pop.hidden = false; i.setAttribute("aria-expanded", "true"); inlFit(); timer = setTimeout(function () { useInline(); run(); }, 180);
    });
    i.addEventListener("focus", function () { useInline(); if (!tooShort(i.value.trim()) && pop.hidden) { pop.hidden = false; i.setAttribute("aria-expanded", "true"); inlFit(); run(); } });
    i.addEventListener("keydown", function (e) {
      useInline();
      if (e.key === "Escape") { if (!pop.hidden) { e.preventDefault(); e.stopPropagation(); inlClose(); } }   // đóng khung, giữ chữ đã gõ
      else if (e.key === "ArrowDown") { e.preventDefault(); setSel(sel + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setSel(sel - 1); }
      else if (e.key === "Enter") { var it = items(); if (it[sel]) { e.preventDefault(); it[sel].click(); } }
    });
    ls.addEventListener("click", function () { setTimeout(inlClose, 0); });
    document.addEventListener("pointerdown", function (e) { if (inl && inl.wrap.isConnected && !inl.wrap.contains(e.target)) inlClose(); });
    window.addEventListener("resize", inlFit); if (window.visualViewport) window.visualViewport.addEventListener("resize", inlFit);
  }
  // Trang chủ do app.js vẽ lại khi đổi ngôn ngữ; theo dõi vùng nội dung để gắn lại ô tìm
  function watchHome() {
    var app = document.getElementById("app"); if (!app) return;
    mountInline(); new MutationObserver(function () { if (!app.querySelector(".dws-in")) { inl = null; mountInline(); } }).observe(app, { childList: true, subtree: true });
  }
  window.dwSearch = { open: open, close: close };
  if (document.readyState !== "loading") { bind(); watchHome(); } else document.addEventListener("DOMContentLoaded", function () { bind(); watchHome(); });
})();
