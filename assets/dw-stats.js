/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE. */
/* Thống kê truy cập và nút "Có giúp ích không?" — dùng chung cho mọi trang.
   Trang chủ gọi tệp này trong index.html; các trang tĩnh (/dpt/, /sadda/, /en/sadda/) được skin.js nạp hộ.

   1. Cloudflare Web Analytics: Cloudflare tự chèn trên mọi trang, không cookie. Tệp này không đụng tới.
   2. Google Analytics 4: CHỈ nạp sau khi người đọc bấm "Đồng ý" trên bảng xin phép. Chưa bấm, hoặc bấm
      "Không", thì không có mã nào của Google chạy và không có cookie nào được đặt. GA_ID trống thì
      không hiện bảng và không làm gì (Sư dán mã đo lường "G-…" vào GA_ID khi đã tạo thuộc tính GA4).
      Lựa chọn lưu trong trình duyệt (localStorage "dw-consent"); đổi được ở trang Chính sách.
   3. Nút "Có giúp ích không?" ở cuối bài kinh và mục từ: gửi đúng hai thứ (đường dẫn trang, có/không)
      tới /api/dpt/helpful; máy chủ chỉ cộng số đếm theo trang và ngày. Không cần đồng ý vì không định danh ai.
   Chữ do người dùng gửi không có ở đây; mọi chữ đưa vào trang bằng textContent. */
(function () {
  "use strict";
  var GA_ID = "G-CH6NEDJ9BD";      // luồng web dhammaware.org (Sư gửi 30/11/2026); để trống = tắt Google Analytics
  var CONSENT_KEY = "dw-consent";  // "yes" | "no"
  var CONSENT_VER = "1";          // đổi khi nội dung xin phép đổi, để hỏi lại
  var d = document, w = window;

  var en = (d.documentElement.getAttribute("lang") || "vi").toLowerCase().indexOf("en") === 0;
  try { if (location.pathname === "/" && localStorage.getItem("dw-lang") === "en") en = true; } catch (e) {}
  var T = en ? {
    msg: "DhammaWare would like to use Google Analytics to learn which pages are read and improve them. It sets cookies and sends visit data to Google. Reading works the same either way.",
    yes: "Allow", no: "No, thanks", more: "Details", q: "Was this page helpful?",
    y: "Yes", n: "No", thanks: "Thank you. Only a count is kept; nothing about you.", policy: "/#bao-mat"
  } : {
    msg: "DhammaWare muốn dùng Google Analytics để biết trang nào được đọc và làm cho tốt hơn. Công cụ này đặt cookie và gửi dữ liệu lượt xem về Google. Đồng ý hay không, việc đọc vẫn như nhau.",
    yes: "Đồng ý", no: "Không, cảm ơn", more: "Chi tiết", q: "Trang này có giúp ích không?",
    y: "Có", n: "Không", thanks: "Cảm ơn. Chỉ một con số được ghi lại, không ghi gì về người bấm.", policy: "/#bao-mat"
  };

  function store(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function el(tag, cls, text) { var e = d.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  var CSS = ".dw-cc{position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:640px;margin:0 auto;" +
    "background:var(--surface,#fff);color:var(--ink,#2A0F24);border:1px solid var(--line,#D9C3D2);border-radius:12px;" +
    "box-shadow:0 6px 24px rgba(42,15,36,.18);padding:14px 16px;font:15px/1.5 Inter,system-ui,sans-serif}" +
    ".dw-cc p{margin:0 0 10px}.dw-cc .dw-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}" +
    ".dw-cc button,.dw-hi button{font:inherit;cursor:pointer;border-radius:8px;padding:6px 14px;min-height:36px;" +
    "border:1px solid var(--line,#D9C3D2);background:transparent;color:inherit}" +
    ".dw-cc a{color:inherit;margin-left:auto}" +
    ".dw-hi{margin:28px 0 8px;padding:12px 0 0;border-top:1px solid var(--line,#D9C3D2);display:flex;flex-wrap:wrap;" +
    "gap:8px;align-items:center;color:var(--muted,#8C5A7C);font:15px/1.5 Inter,system-ui,sans-serif}" +
    ".dw-hi span{margin-right:4px}.dw-cc button:focus-visible,.dw-hi button:focus-visible{outline:2px solid var(--brand,#4B1E3F);outline-offset:2px}";
  function addCss() { if (d.getElementById("dw-stats-css")) return; var s = el("style"); s.id = "dw-stats-css"; s.textContent = CSS; d.head.appendChild(s); }

  // ---------- Google Analytics, chỉ khi đã đồng ý ----------
  var gaLoaded = false;
  function loadGA() {
    if (gaLoaded || !GA_ID) return; gaLoaded = true;
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () { w.dataLayer.push(arguments); };
    w.gtag("js", new Date());
    w.gtag("config", GA_ID, {
      page_location: location.href, page_title: d.title,
      allow_google_signals: false, allow_ad_personalization_signals: false
    });
    var s = el("script"); s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_ID);
    d.head.appendChild(s);
    // Trang chủ đổi mục bằng #… (Hỏi đáp, Giới thiệu…): gửi một lượt xem cho mỗi mục; mỗi mục có tiêu đề riêng
    // (TITLES trong app.js), xem ở báo cáo theo "Tiêu đề trang". Trong GA4 phải TẮT "Thay đổi trang dựa trên
    // sự kiện lịch sử trình duyệt" (Đo lường nâng cao) để khỏi đếm hai lần.
    w.addEventListener("hashchange", function () {
      setTimeout(function () { w.gtag("event", "page_view", { page_location: location.href, page_title: d.title }); }, 80);
    });
  }
  function clearGaCookies() {
    var host = location.hostname, doms = ["", host, "." + host, "." + host.replace(/^www\./, "")];
    d.cookie.split(";").forEach(function (c) {
      var name = c.split("=")[0].trim();
      if (!/^_ga/.test(name)) return;
      doms.forEach(function (dm) { d.cookie = name + "=; Max-Age=0; Path=/" + (dm ? "; Domain=" + dm : ""); });
    });
  }

  var banner = null;
  function closeBanner() { if (banner) { banner.remove(); banner = null; } }
  function choose(v) {
    store(CONSENT_KEY, v + ":" + CONSENT_VER); closeBanner();
    if (v === "yes") loadGA();
    else if (gaLoaded) { clearGaCookies(); location.reload(); }
    else clearGaCookies();
  }
  function showBanner() {
    if (!GA_ID || banner) return; addCss();
    banner = el("div", "dw-cc"); banner.setAttribute("role", "region"); banner.setAttribute("aria-label", "Cookie");
    banner.appendChild(el("p", "", T.msg));
    var row = el("div", "dw-row");
    var b1 = el("button", "", T.yes); b1.type = "button"; b1.onclick = function () { choose("yes"); };
    var b2 = el("button", "", T.no); b2.type = "button"; b2.onclick = function () { choose("no"); };
    var a = el("a", "", T.more); a.href = T.policy; a.onclick = function () { closeBanner(); };
    row.appendChild(b1); row.appendChild(b2); row.appendChild(a); banner.appendChild(row);
    d.body.appendChild(banner);
  }
  // Trang Chính sách gọi hàm này từ nút "Đổi lựa chọn".
  w.dwConsentOpen = function () { store(CONSENT_KEY, null); showBanner(); };
  w.dwConsentState = function () { var c = read(CONSENT_KEY) || ""; return !GA_ID ? "off" : c.indexOf("yes:") === 0 ? "yes" : c.indexOf("no:") === 0 ? "no" : "ask"; };

  // ---------- Nút "Có giúp ích không?" ----------
  var PAGE_RE = /^\/(?:dpt|sadda|en\/sadda)\/[a-z0-9][a-z0-9.\-]{0,40}\/$/;
  function helpfulBox() {
    var path = location.pathname;
    if (!PAGE_RE.test(path) || /^\/dpt\/tinh-nguyen\/$/.test(path)) return;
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
      if (gaLoaded) w.gtag("event", "helpful_vote", { vote: v });
    }
    var y = el("button", "", T.y); y.type = "button"; y.onclick = function () { send("yes"); };
    var n = el("button", "", T.n); n.type = "button"; n.onclick = function () { send("no"); };
    box.appendChild(y); box.appendChild(n); host.appendChild(box);
  }

  function start() {
    var c = read(CONSENT_KEY) || "";
    if (GA_ID) {
      if (c === "yes:" + CONSENT_VER) loadGA();
      else if (c !== "no:" + CONSENT_VER) showBanner();
    }
    helpfulBox();
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", start); else start();
})();
