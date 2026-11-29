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
