/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE. */
/* Nút "Có giúp ích không?" ở cuối bài kinh và mục từ, dùng chung cho mọi trang tĩnh (skin.js nạp hộ).
   Gửi đúng hai thứ (đường dẫn trang, có/không) tới /api/dpt/helpful; máy chủ chỉ cộng số đếm theo trang và ngày.
   Không cookie, không định danh ai. Thống kê lượt đọc do Cloudflare Web Analytics làm (bật ở Dashboard, không cần mã ở đây).
   Google Analytics và bảng xin phép cookie đã gỡ (Sư quyết 09/12/2026).
   Chữ do người dùng gửi không có ở đây; mọi chữ đưa vào trang bằng textContent. */
(function () {
  "use strict";
  var d = document, w = window;

  /* Ngôn ngữ: lang="en" như cũ; trang chủ theo dw-lang; riêng /dpt/ (lang="vi" cố định) theo data-ui do dpt.js đặt, hoặc ?lang=, dw-lang, ngôn ngữ trình duyệt */
  /* auto-lang:begin */
  // Chưa tự chọn ngôn ngữ thì theo trình duyệt; ngôn ngữ chưa có trên trang thì tiếng Anh
  function autoLang(){
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    for (var i = 0; i < list.length; i++) {
      var t = String(list[i]).toLowerCase().replace(/_/g, "-"), p = t.split("-")[0];
      if (p === "vi") return p;
      // Người Việt hay để trình duyệt tiếng Anh: múi giờ Việt Nam thì mở tiếng Việt (nhận biết trên máy, không dùng IP)
      if (p === "en") return /^Asia\/(Ho_Chi_Minh|Saigon)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? "vi" : "en";
      if (p === "zh") return /-hans\b/.test(t) ? "zh-hans" : /-(hant|tw|hk|mo)\b/.test(t) ? "zh-hant" : "zh-hans";
    }
    return "en";
  }
  /* auto-lang:end */
  function isEn() {
    var en = (d.documentElement.getAttribute("lang") || "vi").toLowerCase().indexOf("en") === 0;
    try {
      if (location.pathname === "/" && localStorage.getItem("dw-lang") === "en") en = true;
      if (location.pathname.indexOf("/dpt/") === 0 && /^zh-/.test(localStorage.getItem("dw-lang") || "")) en = true;
      if (location.pathname.indexOf("/dpt/") === 0) {
        var ui = d.documentElement.getAttribute("data-ui");
        if (ui === "en" || ui === "vi") return ui === "en";
        var q = new URLSearchParams(location.search).get("lang"), sv = localStorage.getItem("dw-lang");
        if (q === "en" || q === "vi") return q === "en";
        if (sv === "en" || sv === "vi") return sv === "en";
        return autoLang() !== "vi";
      }
    } catch (e) {}
    return en;
  }
  var TEXT = {
    en: { q: "Was this page helpful?", y: "Yes", n: "No", thanks: "Thank you. Only a count is kept; nothing about you." },
    vi: { q: "Trang này có giúp ích không?", y: "Có", n: "Không", thanks: "Cảm ơn. Chỉ một con số được ghi lại, không ghi gì về người bấm." }
  };
  var T = TEXT[isEn() ? "en" : "vi"];

  function store(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function el(tag, cls, text) { var e = d.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  var CSS = ".dw-hi{margin:28px 0 8px;padding:12px 0 0;border-top:1px solid var(--line,#D9C3D2);display:flex;flex-wrap:wrap;" +
    "gap:8px;align-items:center;color:var(--muted,#8C5A7C);font:15px/1.5 Inter,system-ui,sans-serif}" +
    ".dw-hi span{margin-right:4px}" +
    ".dw-hi button{font:inherit;cursor:pointer;border-radius:8px;padding:6px 14px;min-height:36px;border:1px solid var(--line,#D9C3D2);background:transparent;color:inherit}" +
    ".dw-hi button:focus-visible{outline:2px solid var(--brand,#4B1E3F);outline-offset:2px}";
  function addCss() { if (d.getElementById("dw-stats-css")) return; var s = el("style"); s.id = "dw-stats-css"; s.textContent = CSS; d.head.appendChild(s); }

  // ---------- Nút "Có giúp ích không?" ----------
  var PAGE_RE = /^\/(?:dpt|sadda|en\/sadda)\/[a-z0-9][a-z0-9.\-]{0,40}\/$/;
  function helpfulBox() {
    var path = location.pathname;
    if (!PAGE_RE.test(path) || /^\/dpt\/contribute\/$/.test(path)) return;
    T = TEXT[isEn() ? "en" : "vi"];
    var old = d.querySelector(".dw-hi"); if (old && old.parentNode) old.parentNode.removeChild(old);   // dựng lại khi đổi ngôn ngữ
    var host = d.querySelector("main article") || d.querySelector("main.read > div") || d.querySelector("main");
    if (!host) return;
    addCss();
    var box = el("div", "dw-hi"); box.setAttribute("role", "group"); box.setAttribute("aria-label", T.q);
    var key = "dw-hi:" + path;
    if (read(key)) { box.appendChild(el("span", "", T.thanks)); host.appendChild(box); return; }
    box.appendChild(el("span", "", T.q));
    function send(v) {
      store(key, "1");
      box.textContent = ""; box.appendChild(el("span", "", T.thanks));
      try {
        fetch("/api/dpt/helpful", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ page: path, vote: v }), credentials: "omit", keepalive: true }).catch(function () {});
      } catch (e) {}
    }
    var y = el("button", "", T.y); y.type = "button"; y.onclick = function () { send("yes"); };
    var n = el("button", "", T.n); n.type = "button"; n.onclick = function () { send("no"); };
    box.appendChild(y); box.appendChild(n); host.appendChild(box);
  }

  function start() { helpfulBox(); d.addEventListener("dw-ui", helpfulBox); }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", start); else start();
})();
