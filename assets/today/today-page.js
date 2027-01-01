// SPDX-FileCopyrightText: 2027 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Trang /today/: đặt ngôn ngữ và nền theo lựa chọn đã có ở trang chủ (cùng bảng nền với assets/skin.js).
// Chạy đồng bộ trong <head> để trang không nháy màu.
(function () {
  "use strict";
  var root = document.documentElement, lang = "", skin = "";
  try { lang = localStorage.getItem("dw-lang") || ""; skin = localStorage.getItem("dw-skin") || ""; } catch (e) {}
  if (!lang) {
    var n = (navigator.language || "vi").toLowerCase();
    lang = /^vi/.test(n) ? "vi" : /^zh/.test(n) ? (/hant|tw|hk|mo/.test(n) ? "zh-Hant" : "zh-Hans") : "en";
  }
  root.lang = lang;
  var mode = { light: "light", dark: "dark", oled: "dark", dusk: "dark", mangosteen: "dark", classic: "light" }[skin];
  if (mode) { root.setAttribute("data-skin", skin); root.setAttribute("data-mode", mode); }
})();
