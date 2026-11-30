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
