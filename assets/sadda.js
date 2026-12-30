/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE. */
/* Liên kết giữ danh sách (#list=...): đọc rồi gỡ khỏi thanh địa chỉ ngay khi trang bắt đầu chạy, để phần này không nằm lại
   trong lịch sử hay địa chỉ trang. Chỉ ở hai trang chỉ mục; assets/sadda-backup.js lấy giá trị ở window.dwListLink. */
(function () {
  var p = location.pathname, h = location.hash;
  if (h.indexOf("#list=") !== 0 || !/^\/(en\/)?sadda\/(index\.html)?$/.test(p)) return;
  window.dwListLink = h.slice(6);
  try { history.replaceState(null, "", p + location.search); } catch (e) { /* không đổi được thì thôi */ }
})();
/* Nguồn của từng nghĩa: hiện khung theo chuột khi rê vào nghĩa đó; rời chuột thì ẩn.
   Không có JavaScript thì dòng nguồn vẫn hiện sẵn dưới mỗi nghĩa. */
(function () {
  var d = document, root = d.documentElement;
  root.className += " js";
  d.addEventListener("DOMContentLoaded", function () {
    var tip = d.createElement("div");
    tip.className = "srctip"; tip.setAttribute("role", "tooltip"); tip.hidden = true;
    d.body.appendChild(tip);
    function place(x, y) {
      var w = tip.offsetWidth, h = tip.offsetHeight, vw = root.clientWidth, vh = root.clientHeight;
      var left = x + 14, top = y + 18;
      if (left + w > vw - 8) left = Math.max(8, vw - w - 8);
      if (top + h > vh - 8) top = Math.max(8, y - h - 12);
      tip.style.left = left + "px"; tip.style.top = top + "px";
    }
    function show(li, x, y) {
      var s = li.querySelector(".src"); if (!s) return;
      tip.textContent = s.textContent; tip.hidden = false; place(x, y);
    }
    var items = d.querySelectorAll("ol.mean li, .tipx");
    Array.prototype.forEach.call(items, function (li) {
      li.setAttribute("tabindex", "0");
      li.addEventListener("mouseenter", function (e) { show(li, e.clientX, e.clientY); });
      li.addEventListener("mousemove", function (e) { if (!tip.hidden) place(e.clientX, e.clientY); });
      li.addEventListener("mouseleave", function () { tip.hidden = true; });
      li.addEventListener("focus", function () { var r = li.getBoundingClientRect(); show(li, r.left + 24, r.bottom - 6); });
      li.addEventListener("blur", function () { tip.hidden = true; });
    });
  });
})();

/* Dấu (i) tĩnh của trang chỉ mục (S1e): Esc hoặc chạm chỗ khác thì đóng (bỏ tiêu điểm); rê chuột hiện bằng CSS. */
(function () {
  var d = document;
  d.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && d.activeElement && d.activeElement.classList.contains("sd-b")) d.activeElement.blur();
  });
})();

/* Bảng biến cách trên trang mục từ (G1): mở sẵn; màn hình hẹp (≤640px) thì thu lại lúc tải trang để trang không quá dài.
   Chỉ xét một lần khi tải, không theo dõi đổi kích thước. Tắt JavaScript thì các bảng vẫn mở. */
(function () {
  var d = document;
  d.addEventListener("DOMContentLoaded", function () {
    if (!window.matchMedia || !window.matchMedia("(max-width:640px)").matches) return;
    Array.prototype.forEach.call(d.querySelectorAll("details.gdecl"), function (x) { x.removeAttribute("open"); });
  });
})();
