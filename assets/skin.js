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
