/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE. */
/* Áp giao diện (màu nền) người xem đã chọn ở trang chủ (khoá dw-skin trong localStorage).
   Đặt đầu <head>, chạy đồng bộ để trang không nháy màu. Tự động = theo hệ thống (không đặt gì). */
(function () {
  try {
    var s = localStorage.getItem("dw-skin"), m = { light: "light", dark: "dark", mangosteen: "dark", classic: "light" };
    if (s && m[s]) { var r = document.documentElement; r.setAttribute("data-skin", s); r.setAttribute("data-mode", m[s]); }
  } catch (e) {}
})();
/* Nạp mã dùng chung (bảng xin phép thống kê, nút "Có giúp ích không?") cho các trang tĩnh /dpt/, /sadda/, /en/sadda/.
   Trang chủ tự gọi dw-stats.js trong index.html nên ở đây bỏ qua. Đổi dw-stats.js thì đổi số ?v= dưới đây. */
(function () {
  try {
    if (location.pathname === "/" || document.querySelector('script[src*="/assets/dw-stats.js"]')) return;
    var s = document.createElement("script"); s.defer = true; s.src = "/assets/dw-stats.js?v=20261130a";
    document.head.appendChild(s);
  } catch (e) {}
})();
