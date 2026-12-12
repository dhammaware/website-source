/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE. */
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
/* Giao diện 2.0 (Sư duyệt 02/12/2026): gom ba ghi chú đầu trang vào một khung "Bản đọc thử" mở được;
   ba cột Pāli · Việt · bản rà soát bằng máy; số liệu bài, nút Ba cột / Việt và bản rà soát / Chỉ Việt;
   thẻ năm bộ Nikāya ở trang Mục lục. Không có JavaScript thì trang vẫn đọc đủ (ghi chú hiện như cũ). */
(function () {
  var main = document.querySelector("main.read > div");
  if (!main) return;
  // Tham gia ngay trên trang kinh (Sư duyệt mẫu 04/12/2026): nút mở khung "Góp sức rà soát" ngay tại chỗ, không rời
  // trang. Chỉ tải dpt-lien-he.js/.css khi bấm, nên trang kinh không nặng thêm. Đã đăng nhập thì đưa thẳng vào Việc của bạn.
  var joinReady = false, joinWho = null, joinSt = "", joinBtns = [], JV = "20261212b";
  function suttaId() { var m = location.pathname.match(/^\/dpt\/([^\/]+)\/$/); return m ? m[1] : ""; }
  function joinLoad(cb) {
    if (joinReady) return cb();
    var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/assets/dpt-lien-he.css?v=" + JV; document.head.appendChild(l);
    var sc = document.createElement("script"); sc.src = "/assets/dpt-lien-he.js?v=" + JV; sc.onload = function () { joinReady = true; cb(); };
    document.head.appendChild(sc);
  }
  // Rà soát kinh chỉ dành cho người đã đạt bài thử (8/10). Người khác được mời làm bài thử trước (Sư dặn 04/12/2026, 12:36).
  function joinSet(b) { b.textContent = joinWho ? b.dataset.ta : b.dataset.tq; }
  function joinWhoLoad(cb) {
    if (joinWho !== null) return cb();
    fetch("/api/dpt/me", { credentials: "same-origin" }).then(function (r) { return r.json(); })
      .then(function (d) { joinSt = d && d.user ? d.user.status : ""; joinWho = joinSt === "active"; }, function () { joinSt = ""; joinWho = false; })
      .then(function () { joinBtns.forEach(joinSet); cb(); });
  }
  function joinBtn(cls, txtActive, txtQuiz, tip) {
    var b = el("a", cls, txtQuiz); b.dataset.ta = txtActive; b.dataset.tq = txtQuiz; joinBtns.push(b); b.href = "/dpt/contribute/#signup"; b.setAttribute("data-lien-he", ""); b.setAttribute("data-lh-tip", tip);
    b.addEventListener("click", function (ev) {
      if (b.dataset.go) { delete b.dataset.go; return; }   // bấm lại sau khi đã kiểm: để khung mở như thường
      ev.preventDefault(); ev.stopImmediatePropagation();
      var finish = function () {
        if (joinWho) { location.href = "/dpt/contribute/?bai=" + encodeURIComponent(suttaId()); return; }
        if (joinSt === "trial") { location.href = "/dpt/contribute/"; return; }   // đã đăng nhập, chưa đạt: tới bài thử
        joinLoad(function () { b.dataset.go = "1"; b.click(); });
      };
      joinWhoLoad(finish);
    }, true);
    return b;
  }
  // Đăng nhập hay đăng xuất ở thẻ khác: hỏi lại máy chủ để nút góp sức đổi theo (không tải lại trang đang đọc).
  window.addEventListener("storage", function (ev) { if (ev.key === "dpt-auth" && joinWho !== null) { joinWho = null; joinWhoLoad(function () {}); } });
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function guideLink(cls, txt) { var a = el("a", cls || null, txt); a.href = "/dpt/guide/"; a.title = "Từng bước: đăng ký, làm bài thử, rà một hàng"; return a; }
  var sub = main.querySelector(".title-sub") || main.querySelector(".title");

  // 1. Ghi chú đầu trang
  var notes = main.querySelectorAll(":scope > .notice, :scope > .note-nigg, :scope > .note-fx");
  if (notes.length) {
    var flash = el("div", "flash"), det = el("details"), sm = el("summary");
    flash.appendChild(el("span", "badge beta", "Bản đọc thử"));
    sm.appendChild(document.createTextNode("Bản Pāli và bản dịch Việt được ghép đoạn bằng máy, chưa rà soát xong."));
    sm.appendChild(el("u", null, "Cách đọc trang"));
    det.appendChild(sm);
    for (var i = 0; i < notes.length; i++) det.appendChild(notes[i]);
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
    [["1", "Pāli", "bản gốc, để đối chiếu"], ["2", "Việt · bản dịch HT Thích Minh Châu", "đúng như nguồn"], ["3", "Đã rà soát bằng máy", "chờ người góp sức"]].forEach(function (h, i) {
      if (!heads[i]) return;
      heads[i].textContent = ""; heads[i].appendChild(el("span", "num", h[0])); heads[i].appendChild(document.createTextNode(h[1] + " "));
      heads[i].appendChild(el("small", null, "· " + h[2]));
    });
    var pis = cols.querySelectorAll(":scope > .para.pali"), nW = 0, nK = 0;
    for (var j = 0; j < pis.length; j++) {
      var vi = pis[j].nextElementSibling, c3 = vi && vi.nextElementSibling;
      if (!vi || vi.getAttribute("lang") !== "vi" || !c3 || c3.hasAttribute("lang")) continue;
      var chip = c3.querySelector(".ph"), t = chip ? chip.textContent.trim() : "";
      // Cột 3: chép câu Việt (đã có chữ máy sửa .fx, chữ máy nghi .fq) lên trên nhãn trạng thái
      var body = el("span", "c3t"), cl = vi.cloneNode(true);
      while (cl.firstChild) body.appendChild(cl.firstChild);
      c3.insertBefore(body, c3.firstChild); c3.classList.add("c3");
      var nfx = body.querySelectorAll(".fx:not(.ma)").length, nfq = body.querySelectorAll(".fq").length;
      // Cột 2: trả về chữ của bản dịch; chỗ máy đã sửa tô đỏ nhạt, chỗ máy nghi để như chữ thường
      var fxs = vi.querySelectorAll(".fx, .fq");
      for (var q = 0; q < fxs.length; q++) {
        var w = fxs[q], o = w.getAttribute("data-o") || w.textContent;
        if (w.classList.contains("fx") && w.classList.contains("ma")) w.parentNode.replaceChild(document.createTextNode(o), w);   // lỗi mã: máy sửa luôn, không đánh dấu (Sư dặn 02/12/2026)
        else if (w.classList.contains("fx")) {
          var sp = el("span", "orig", o); sp.title = "Bản dịch viết \u201c" + o + "\u201d; cột 3 máy đã sửa thành \u201c" + w.textContent + "\u201d.";
          w.parentNode.replaceChild(sp, w);
        } else w.parentNode.replaceChild(document.createTextNode(o), w);
      }
      var ok = /^Đã/.test(t), flag = !ok && t && t !== "Chưa rà soát";
      if (!ok && !flag && chip) {
        if (nfq) { flag = true; chip.textContent = "Máy nghi " + nfq + " chữ, chưa sửa: cần xem"; }
        else if (nfx) chip.textContent = "Máy đã sửa " + nfx + " chỗ: chờ người góp sức";
        else chip.textContent = "Chờ người góp sức";
      }
      if (flag) {   // đoạn cần xem: mời rà ngay tại chỗ
        var jr = el("div", "join-row"); jr.setAttribute("data-lien-he-box", "");
        var nn = pis[j].querySelector(".n"), lab = nn ? nn.textContent.trim() : String(j + 1);
        jr.setAttribute("data-lh-note", "Muốn rà " + suttaId().toUpperCase() + ", đoạn " + lab + ".");
        jr.appendChild(joinBtn("join-mini", "Tôi muốn rà đoạn này", "Làm bài thử để rà đoạn này", "row")); c3.appendChild(jr);
      }
      c3.classList.add(ok ? "st-ok" : flag ? "st-flag" : "st-n");
      if (ok || flag) [pis[j], vi].forEach(function (p) { p.classList.add(ok ? "st-k-row" : "st-w-row"); });
      if (ok) nK++; else if (flag) nW++;
    }
    var stats = el("p", "dpt-stats");
    [[pis.length, "đoạn"], [nK, "đã rà soát"], [nW, "cần xem"]].forEach(function (x) {
      var s = el("span"); s.appendChild(el("b", null, x[0].toLocaleString("vi-VN"))); s.appendChild(document.createTextNode(x[1])); stats.appendChild(s);
    });
    var bar = el("div", "dpt-bar"), seg = el("div", "seg");
    seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Cách hiện");
    var MODES = ["", "vi-c3", "only-vi"], mode = "";
    try { mode = localStorage.getItem("dpt-mode") || ""; } catch (e) {}
    if (MODES.indexOf(mode) < 0) mode = "";   // giá trị cũ "only-pi" (giao diện hai cột) về Ba cột
    [["", "Ba cột"], ["vi-c3", "Việt và bản rà soát"], ["only-vi", "Chỉ Việt"]].forEach(function (m) {
      var bt = el("button", null, m[1]); bt.type = "button"; bt.setAttribute("data-m", m[0]);
      bt.addEventListener("click", function () { setMode(m[0]); try { localStorage.setItem("dpt-mode", m[0]); } catch (e) {} });
      seg.appendChild(bt);
    });
    function setMode(m) {
      cols.classList.remove("vi-c3", "only-vi"); if (m) cols.classList.add(m);
      var bs = seg.querySelectorAll("button"); for (var k = 0; k < bs.length; k++) bs[k].setAttribute("aria-pressed", String(bs[k].getAttribute("data-m") === m));
    }
    bar.appendChild(seg);
    var join = el("a", "homebtn", "Góp sức rà soát"); join.href = "/dpt/contribute/"; bar.appendChild(join);
    bar.appendChild(guideLink("homebtn", "Hướng dẫn"));
    // Cuối bài: khung mời tham gia; nút "Góp sức rà soát" trên đầu trang cuộn tới đây và mở khung, không đổi trang.
    var endc = el("section", "join-end"); endc.id = "tham-gia"; endc.setAttribute("data-lien-he-box", "");
    endc.setAttribute("data-lh-note", "Muốn rà " + suttaId().toUpperCase() + ".");
    endc.appendChild(el("b", "je-h", "Muốn góp sức rà soát bài này?"));
    endc.appendChild(el("p", "je-p", (nW ? "Bài còn " + nW + " đoạn cần xem. " : "") + "Rà kinh cần qua bài thử trước: 10 hàng, đúng từ 8 hàng trở lên. Làm ngay trên trình duyệt, không cần mật khẩu."));
    var jrow = el("div", "je-row"); jrow.appendChild(joinBtn("homebtn je-go", "Rà soát bài này", "Làm bài thử để tham gia", "end"));
    /* thư mời tạm ẩn 11/12/2026; bật lại: var rl = el("a", "homebtn", "Đọc thư mời"); rl.href = "/dpt/invitation/"; jrow.appendChild(rl); */ jrow.appendChild(guideLink("homebtn", "Hướng dẫn từng bước")); endc.appendChild(jrow);
    cols.insertAdjacentElement("afterend", endc);
    join.addEventListener("click", function (ev) { ev.preventDefault(); endc.scrollIntoView({ behavior: "smooth", block: "center" }); var g = endc.querySelector(".je-go"); if (g) setTimeout(function () { g.click(); }, 350); });
    if (window.requestIdleCallback) requestIdleCallback(function () { joinLoad(function () {}); joinWhoLoad(function () {}); }); else setTimeout(function () { joinLoad(function () {}); joinWhoLoad(function () {}); }, 1500);
    var lg = el("div", "legend");
    [["k", "đã rà"], ["w", "cần xem"]].forEach(function (x) { var s = el("span"); s.appendChild(el("i", "dot " + x[0])); s.appendChild(document.createTextNode(x[1])); lg.appendChild(s); });
    [["orig", "Ananda", " chữ gốc, máy đã sửa"], ["fx", "Ānanda", " chữ máy sửa"], ["fq", "Sanghati", " chữ máy nghi"]].forEach(function (x) {
      var s = el("span"); s.appendChild(el("span", x[0], x[1])); s.appendChild(document.createTextNode(x[2])); lg.appendChild(s);
    });
    bar.appendChild(lg);
    var title = main.querySelector(".title-sub") || main.querySelector(".title");
    if (title) title.insertAdjacentElement("afterend", stats);
    cols.parentNode.insertBefore(bar, cols);
    cols.classList.add("three");
    setMode(mode);
  }

  // 3. Mục lục: thẻ năm bộ
  var m = location.pathname.match(/^\/dpt\/(?:(mn|sn|an|kn)\/)?$/);
  if (m && !cols && window.fetch) {
    fetch("/dpt/stats.json").then(function (r) { return r.json(); }).then(function (d) {
      var nik = el("nav", "nik"); nik.setAttribute("aria-label", "Năm bộ Nikāya");
      (d.groups || []).forEach(function (g) {
        var a = el("a", g.key === (m[1] || "dn") ? "on" : "");
        a.href = g.key === "dn" ? "/dpt/#dn" : "/dpt/" + encodeURIComponent(g.key) + "/";  // Trường Bộ nằm ngay trên /dpt/
        a.appendChild(el("b", null, g.vi)); a.appendChild(el("i", null, g.en));
        a.appendChild(el("span", null, Number(g.n).toLocaleString("vi-VN") + " bài"));
        nik.appendChild(a);
      });
      sub.insertAdjacentElement("afterend", nik);
      var gp = el("p", "dpt-guide"); gp.appendChild(guideLink("", "Hướng dẫn sử dụng DhammaPāṭha, từng bước")); nik.insertAdjacentElement("beforebegin", gp);
    }).catch(function () {});
  }
})();
/* Xoay ngang điện thoại (05/12/2026): nạp sau khi ba cột đã dựng, không phải dựng lại trang kinh. */
(function () { if (!document.querySelector("main .cols")) return; var s = document.createElement("script"); s.src = "/assets/dpt-xoay.js?v=20261205d"; document.body.appendChild(s); })();

/* Lời dẫn đầu trang đọc (Sư duyệt mẫu 07/12/2026): biểu tượng (i) bấm để ghim, Esc hoặc chạm chỗ khác thì đóng;
   trình duyệt nhớ người đọc có thu gọn lời dẫn hay không (localStorage dpt-intro). */
(function () {
  var KEY = "dpt-intro";
  document.addEventListener("click", function (e) {
    var i = e.target.closest && e.target.closest(".dpt-i");
    document.querySelectorAll(".dpt-i.on").forEach(function (x) { if (x !== i) x.classList.remove("on"); });
    if (i) { e.preventDefault(); e.stopPropagation(); i.classList.toggle("on"); }
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") document.querySelectorAll(".dpt-i.on").forEach(function (x) { x.classList.remove("on"); });
  });
  var box = document.getElementById("gioi-thieu-trang");
  if (!box) return;
  try { var saved = localStorage.getItem(KEY); if (saved === "closed") box.removeAttribute("open"); else if (saved === "open") box.setAttribute("open", ""); } catch (err) {}
  box.addEventListener("toggle", function () {
    try { localStorage.setItem(KEY, box.open ? "open" : "closed"); } catch (err) {}
  });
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
  function setUi(ui) {
    root.setAttribute("data-ui", ui);
    document.querySelectorAll(".langs-switch button[data-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-lang") === ui ? "true" : "false");
    });
  }
  var ui = "vi";
  try {
    var q = new URLSearchParams(location.search).get("lang");
    var saved = localStorage.getItem("dw-lang");
    if (q === "en" || q === "vi") ui = q;
    else if (saved === "en" || saved === "vi") ui = saved;
    else ui = (navigator.language || "vi").toLowerCase().indexOf("vi") === 0 ? "vi" : "en";
  } catch (e) {}
  setUi(ui);
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".langs-switch button[data-lang]");
    if (!b) return;
    var next = b.getAttribute("data-lang");
    setUi(next);
    try { localStorage.setItem("dw-lang", next); } catch (err) {}
  });
})();

/* Liên kết hai chiều DhammaPāṭha ↔ DhammaSadda (Sư cho phép 09/12/2026): nạp nhẹ, chỉ trên trang kinh. */
(function () {
  if (!document.querySelector(".para.pali")) return;
  var sc = document.createElement("script"); sc.src = "/assets/dpt-sadda.js?v=20261209b"; sc.defer = true; document.head.appendChild(sc);
})();
