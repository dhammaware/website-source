/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
   Viền sáng "ngã tư" cho lưới thẻ (Sư duyệt 23/12/2026, theo Tipiṭaka): chuột lướt qua thì viền các thẻ quanh con trỏ sáng dần,
   ở giao điểm bốn thẻ cả bốn góc cùng sáng. Chỉ đặt biến --mx, --my; phần vẽ ở site.css. Không hiệu ứng chuyển động nên chạy cả khi bật giảm chuyển động. */
(function () {
  "use strict";
  var raf = 0, ev = null, cur = null, curSolo = null;
  function paint() {
    raf = 0; if (!ev) return;
    // Thẻ đứng riêng (DhammaSadda: Từ của ngày, Danh sách từ): sáng viền quanh con trỏ
    var solo = ev.target.closest && ev.target.closest(".sd-wod, .sl");
    if (curSolo && curSolo !== solo) curSolo.classList.remove("glow-hot");
    curSolo = solo || null;
    if (solo) {
      var sr = solo.getBoundingClientRect(); solo.style.setProperty("--mx", ev.clientX - sr.left + 1 + "px"); solo.style.setProperty("--my", ev.clientY - sr.top + 1 + "px"); solo.classList.add("glow-hot");
    }
    var card = ev.target.closest && ev.target.closest(".grid > .card"), grid = card ? card.parentNode : (ev.target.closest && ev.target.closest("[data-glow]"));
    if (cur && cur !== grid) cur.classList.remove("glow-on");
    if (!grid) { cur = null; return; }
    cur = grid; grid.classList.add("glow-on");
    [].forEach.call(grid.querySelectorAll(":scope > .card"), function (c) {
      var r = c.getBoundingClientRect(); c.style.setProperty("--mx", ev.clientX - r.left + 1 + "px"); c.style.setProperty("--my", ev.clientY - r.top + 1 + "px");
    });
  }
  document.addEventListener("pointermove", function (e) { if (e.pointerType === "touch") return; ev = e; if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
  document.addEventListener("pointerleave", function () { if (cur) cur.classList.remove("glow-on"); cur = null; if (curSolo) curSolo.classList.remove("glow-hot"); curSolo = null; }, true);
})();
