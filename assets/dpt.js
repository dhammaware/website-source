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
    var w = e.target.closest && e.target.closest(".fx[title], .fq[title]");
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
   ô trạng thái từng đoạn thành nhãn và chấm màu; số liệu bài, nút Song song / Chỉ Pāli / Chỉ Việt;
   thẻ năm bộ Nikāya ở trang Mục lục. Không có JavaScript thì trang vẫn đọc đủ (ghi chú hiện như cũ). */
(function () {
  var main = document.querySelector("main.read > div");
  if (!main) return;
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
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

  // 2. Trang đọc: trạng thái, số liệu, thanh công cụ
  var cols = main.querySelector(".cols");
  if (cols) {
    var st = cols.querySelectorAll(":scope > .para:not([lang])"), nW = 0, nK = 0;
    for (var j = 0; j < st.length; j++) {
      var t = st[j].textContent.trim();
      if (t === "Chưa rà soát" || !t) continue;
      var ok = /^Đã/.test(t), a = st[j].previousElementSibling, b = a && a.previousElementSibling;
      st[j].classList.add(ok ? "st-ok" : "st-flag");
      [a, b].forEach(function (p) { if (p) p.classList.add("has-st", ok ? "st-k-row" : "st-w-row"); });
      if (ok) nK++; else nW++;
    }
    var stats = el("p", "dpt-stats");
    [[cols.querySelectorAll(".para.pali").length, "đoạn"], [nK, "đã rà soát"], [nW, "cần xem"]].forEach(function (x) {
      var s = el("span"); s.appendChild(el("b", null, x[0].toLocaleString("vi-VN"))); s.appendChild(document.createTextNode(x[1])); stats.appendChild(s);
    });
    var bar = el("div", "dpt-bar"), seg = el("div", "seg");
    seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Cách hiện");
    var mode = ""; try { mode = localStorage.getItem("dpt-mode") || ""; } catch (e) {}
    [["", "Song song"], ["only-pi", "Chỉ Pāli"], ["only-vi", "Chỉ Việt"]].forEach(function (m) {
      var bt = el("button", null, m[1]); bt.type = "button"; bt.setAttribute("data-m", m[0]);
      bt.addEventListener("click", function () { setMode(m[0]); try { localStorage.setItem("dpt-mode", m[0]); } catch (e) {} });
      seg.appendChild(bt);
    });
    function setMode(m) {
      cols.classList.remove("only-pi", "only-vi"); if (m) cols.classList.add(m);
      var bs = seg.querySelectorAll("button"); for (var k = 0; k < bs.length; k++) bs[k].setAttribute("aria-pressed", String(bs[k].getAttribute("data-m") === m));
    }
    bar.appendChild(seg);
    var join = el("a", "homebtn", "Góp sức rà soát"); join.href = "/dpt/tinh-nguyen/"; bar.appendChild(join);
    var lg = el("div", "legend");
    [["", "chưa rà"], ["k", "đã rà"], ["w", "cần xem"]].forEach(function (x) { var s = el("span"); s.appendChild(el("i", "dot " + x[0])); s.appendChild(document.createTextNode(x[1])); lg.appendChild(s); });
    var fx = el("span"); fx.appendChild(el("span", "fx", "gạch xanh")); fx.appendChild(document.createTextNode(" chữ đã sửa")); lg.appendChild(fx);
    bar.appendChild(lg);
    var title = main.querySelector(".title-sub") || main.querySelector(".title");
    if (title) title.insertAdjacentElement("afterend", stats);
    cols.parentNode.insertBefore(bar, cols);
    setMode(mode);
  }

  // 3. Mục lục: thẻ năm bộ
  var m = location.pathname.match(/^\/dpt\/(?:(mn|sn|an|kn)\/)?$/);
  if (m && !cols && window.fetch) {
    fetch("/dpt/stats.json").then(function (r) { return r.json(); }).then(function (d) {
      var nik = el("nav", "nik"); nik.setAttribute("aria-label", "Năm bộ Nikāya");
      (d.groups || []).forEach(function (g) {
        var a = el("a", g.key === (m[1] || "dn") ? "on" : "");
        a.href = g.key === "dn" ? "/dpt/#truong-bo" : "/dpt/" + encodeURIComponent(g.key) + "/";  // Trường Bộ nằm ngay trên /dpt/
        a.appendChild(el("b", null, g.vi)); a.appendChild(el("i", null, g.en));
        a.appendChild(el("span", null, Number(g.n).toLocaleString("vi-VN") + " bài"));
        nik.appendChild(a);
      });
      sub.insertAdjacentElement("afterend", nik);
    }).catch(function () {});
  }
})();
