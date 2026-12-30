/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
   Viền sáng "ngã tư" cho lưới thẻ (Sư duyệt 23/12/2026, theo Tipiṭaka): chuột lướt qua thì viền các thẻ quanh con trỏ sáng dần,
   ở giao điểm bốn thẻ cả bốn góc cùng sáng. Chỉ đặt biến --mx, --my; phần vẽ ở site.css. Không hiệu ứng chuyển động nên chạy cả khi bật giảm chuyển động. */
(function () {
  "use strict";
  var raf = 0, ev = null, cur = null, curSolo = null;
  var CARD = ".grid > .card, .nk > li:not(.tot), ul.wordlist > li";
  // Toạ độ con trỏ tính từ góc lớp ::after; trang phóng chữ bằng zoom thì chia lại theo tỉ lệ
  function aim(c) {
    var r = c.getBoundingClientRect(), k = c.offsetWidth ? r.width / c.offsetWidth : 1, a = getComputedStyle(c, "::after");
    if (!c.offsetWidth) return;
    c.style.setProperty("--mx", (ev.clientX - r.left) / k - (parseFloat(a.left) || 0) + "px"); c.style.setProperty("--my", (ev.clientY - r.top) / k - (parseFloat(a.top) || 0) + "px");
  }
  function paint() {
    raf = 0; if (!ev) return;
    // Thẻ đứng riêng (DhammaSadda: Từ của ngày, Danh sách từ; Trang chủ: Từ của ngày, phần mềm): sáng viền quanh con trỏ
    var solo = ev.target.closest && ev.target.closest(".sd-wod, .sl, .wod, .sw");
    if (curSolo && curSolo !== solo) curSolo.classList.remove("glow-hot");
    curSolo = solo || null;
    if (solo) {
      aim(solo); solo.classList.add("glow-hot");
    }
    var card = ev.target.closest && ev.target.closest(CARD), grid = card ? card.parentNode : (ev.target.closest && ev.target.closest("[data-glow]"));
    if (cur && cur !== grid) cur.classList.remove("glow-on");
    if (!grid) { cur = null; return; }
    cur = grid; grid.classList.add("glow-on");
    [].forEach.call(grid.children, aim);
  }
  document.addEventListener("pointermove", function (e) { if (e.pointerType === "touch") return; ev = e; if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
  document.addEventListener("pointerleave", function () { if (cur) cur.classList.remove("glow-on"); cur = null; if (curSolo) curSolo.classList.remove("glow-hot"); curSolo = null; }, true);
})();
