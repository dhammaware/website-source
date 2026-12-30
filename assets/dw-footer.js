/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE. */
/* Chân trang dùng chung (Bước 1B, Sư duyệt mẫu 14/12/2026).
   Một nguồn chữ và liên kết cho trang chủ và mọi trang con. Hai kiểu:
   - đầy đủ (trang chủ, Giới thiệu, Hỏi đáp, Sampajañña): câu ngắn, hàng liên kết, hàng biểu tượng, Copyright;
   - gọn (trang đọc kinh, mục từ DhammaSadda): hàng liên kết ngắn và Copyright.
   Trang con: nạp từ skin.js, thay nội dung `footer.foot` có sẵn trong HTML (HTML tĩnh là dự phòng khi tắt JavaScript).
   Trang chủ: app.js gọi window.dwFooter.html("full", lang, true). Chữ đưa vào trang bằng textContent hoặc esc(). */
(function () {
  var TXT = {
    vi: { tag: "Ứng dụng nhỏ, đơn giản cho người học tiếng Pāli và kinh điển.", about: "Giới thiệu", faq: "Hỏi đáp", feedback: "Phản hồi", legal: "Bảo mật & Bản quyền", download: "Tải về", nav: "Chân trang" },
    en: { tag: "Small, simple apps for people learning Pāli and its texts.", about: "About", faq: "FAQ", feedback: "Feedback", legal: "Privacy & Copyright", download: "Download", nav: "Footer" }
  };
  var COPY = "© 2026 Devamanussānaṃ";
  var FB_URL = "https://www.facebook.com/DhammaWare.org/";
  // Nhãn đọc màn hình cho biểu tượng Facebook; ngôn ngữ khác dùng tiếng Anh
  var FB_LABEL = { vi: "DhammaWare trên Facebook", en: "DhammaWare on Facebook", "zh-hant": "DhammaWare Facebook 專頁", "zh-hans": "DhammaWare Facebook 专页", th: "DhammaWare บน Facebook", si: "Facebook හි DhammaWare", my: "Facebook ပေါ်ရှိ DhammaWare", km: "DhammaWare នៅលើ Facebook", lo: "DhammaWare ໃນ Facebook" };
  var EXTRA = /^(zh-hant|zh-hans|th|si|my|km|lo)$/;   // extra-langs: khớp assets/i18n/languages.json (ngoài vi, en)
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
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function svg(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; }
  /* Biểu tượng nhỏ, một màu: DhammaWare, DhammaPāṭha, DhammaSadda, DhammaKey, email, GitHub, Facebook */
  function icons(base, en, lang) {
    var sadda = en ? "/en/sadda/" : "/sadda/";
    return [
      [base + "#about", "DhammaWare", svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="1.8"/><path d="M12 3.5v6.7M12 13.8v6.7M3.5 12h6.7M13.8 12h6.7M6 6l4.7 4.7M13.3 13.3 18 18M18 6l-4.7 4.7M10.7 13.3 6 18"/>')],
      ["/dpt/", "DhammaPāṭha", svg('<path d="M3 6.2c3-1.4 6-1.4 9 .6 3-2 6-2 9-.6v11.6c-3-1.4-6-1.4-9 .6-3-2-6-2-9-.6z"/><path d="M12 6.8v11.6"/>')],
      [sadda, "DhammaSadda", svg('<circle cx="9.5" cy="15" r="4.5"/><path d="M14 8v11.5"/><path d="M14 8c1.5-3.5 5.5-3.8 6.5-.8"/><circle cx="20.6" cy="9" r="1.3" fill="currentColor"/>')],
      [base + "#software", "DhammaKey", svg('<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><path d="M8.5 15v-3.6a1.6 1.6 0 0 1 3.2 0V15M11.7 11.4a1.6 1.6 0 0 1 3.2 0V15"/><circle cx="11.7" cy="17.6" r=".5" fill="currentColor"/>')],
      ["mailto:contact@dhammaware.org", "contact@dhammaware.org", svg('<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>')],
      ["https://github.com/dhammaware", "GitHub", svg('<path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13"/>')],
      [FB_URL, FB_LABEL[lang] || FB_LABEL.en, svg('<path fill="currentColor" stroke="none" d="M13.6 21v-7.5h2.6l.45-3.2H13.6V8.4c0-.95.45-1.65 1.75-1.65h1.45V3.95c-.55-.1-1.4-.2-2.35-.2-2.55 0-4.15 1.55-4.15 4.2v2.35H7.6v3.2h2.7V21z"/>')]
    ];
  }
  /* Liên kết: ở trang chủ (home) mục #hash giữ nguyên trong trang; ở trang con trỏ về trang chủ. */
  function links(lang, home, text) {
    var en = lang !== "vi", extra = EXTRA.test(lang), t = text || TXT[en ? "en" : "vi"], base = home ? "" : extra ? "/" + lang + "/" : (en ? "/?lang=en" : "/");
    return {
      t: t, base: base, en: en,
      about: /^zh-/.test(lang) ? "/" + lang + "/about/" : en ? "/en/about/" : "/about/", faq: /^zh-/.test(lang) ? "/" + lang + "/faq/" : en ? "/en/faq/" : "/faq/",
      feedback: base + "#feedback", legal: base + "#privacy", download: base + "#software"
    };
  }
  function html(kind, lang, home, text) {
    var L = links(lang, home, text), t = L.t;
    if (kind === "compact") {
      var parts = [[EXTRA.test(lang) ? L.base : "/", "DhammaWare"], [L.about, t.about], [L.faq, t.faq], [L.legal, t.legal]];
      return '<p class="f-row">' + parts.map(function (p, i) { return (i ? '<span class="sep">•</span>' : "") + '<a href="' + esc(p[0]) + '">' + esc(p[1]) + "</a>"; }).join("") + "</p><p>" + COPY + "</p>";
    }
    var row = [[L.about, t.about], [L.faq, t.faq], [L.feedback, t.feedback], [L.legal, t.legal], [L.download, t.download]];
    var ic = icons(L.base, L.en, lang);
    return '<div class="f-mark" aria-hidden="true"></div><p class="f-tag">' + esc(t.tag) + '</p>' +
      '<nav class="f-links" aria-label="' + esc(t.nav) + '">' + row.map(function (p, i) { return '<span class="fl">' + (i ? '<i aria-hidden="true">•</i>' : "") + '<a href="' + esc(p[0]) + '">' + esc(p[1]) + "</a></span>"; }).join("") + "</nav>" +
      '<div class="f-icons">' + ic.map(function (x) { return '<a href="' + esc(x[0]) + '" title="' + esc(x[1]) + '" aria-label="' + esc(x[1]) + '"' + (x[0].indexOf("http") === 0 ? ' target="_blank" rel="noopener noreferrer"' : "") + ">" + x[2] + "</a>"; }).join("") + "</div>" +
      '<div class="f-fine">' + COPY + "</div>";
  }
  window.dwFooter = { html: html };
  /* Ngôn ngữ của trang con: /en/ và lang="en" như cũ; riêng /dpt/ (lang="vi" cố định) theo ?lang=, khoá dw-lang, rồi ngôn ngữ trình duyệt, giống dpt.js */
  function pageEn() {
    var p = location.pathname;
    if (p.indexOf("/en/") === 0 || document.documentElement.lang === "en") return true;
    if (p.indexOf("/dpt/") !== 0) return false;
    var ui = document.documentElement.getAttribute("data-ui");
    if (ui === "en" || ui === "vi") return ui === "en";
    try {
      var q = new URLSearchParams(location.search).get("lang");
      if (q === "en" || q === "vi") return q === "en";
      var s = localStorage.getItem("dw-lang");
      if (s === "en" || s === "vi") return s === "en";
      if (EXTRA.test(s || "")) return true;
      return autoLang() !== "vi";
    } catch (e) { return false; }
  }

  /* Trang con: kiểu đầy đủ cho các trang thông tin, gọn cho phần còn lại. */
  function apply() {
    var p = location.pathname;
    if (p === "/" || p === "/index.html" || EXTRA.test(p.split("/")[1])) return;   // trang chủ ngôn ngữ khác giữ chân trang đã dựng sẵn
    var f = document.querySelector("footer.foot");
    if (!f) return;
    var full = /^(\/en)?\/(faq|about|sampajanna)\//.test(p);
    var w = f.querySelector(".wrap") || f;
    // Đã chọn tiếng Hoa mà trang hiện tiếng Anh thay: chữ tiếng Anh, liên kết tới bản tiếng Hoa
    function footLang() {
      if (!pageEn()) return "vi";
      var s = ""; try { s = localStorage.getItem("dw-lang") || ""; } catch (e) {}
      return EXTRA.test(s) ? s : "en";
    }
    w.innerHTML = html(full ? "full" : "compact", footLang(), false);
    // Trang kinh /dpt/ đổi ngôn ngữ ngay trong trang (dpt.js phát sự kiện dw-ui): dựng lại chữ chân trang
    document.addEventListener("dw-ui", function () { w.innerHTML = html(full ? "full" : "compact", footLang(), false); });
    var st = document.createElement("style");
    if (!full) {
      f.classList.add("f-compact");
      st.textContent = "footer.f-compact a{color:var(--muted);white-space:nowrap}footer.f-compact .f-row{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 0}footer.f-compact a:hover{color:var(--ink);text-decoration:underline}@media (max-width:640px){footer.f-compact .f-row{gap:4px 14px;padding:0 12px}footer.f-compact .f-row .sep{display:none}}";
      document.head.appendChild(st);
    } else {
      f.classList.add("f-full");
      st.textContent = "footer.f-full{text-align:center;padding:36px 0 28px;background:var(--bg);background:color-mix(in srgb,var(--ink) 3.5%,var(--bg));border-top:1px solid var(--line)}" +
        "footer.f-full .f-mark{width:150px;height:28px;margin:0 auto;background:var(--muted);opacity:.6;-webkit-mask:url(/assets/dhammaware-wordmark-mask.svg) center/contain no-repeat;mask:url(/assets/dhammaware-wordmark-mask.svg) center/contain no-repeat}" +
        "footer.f-full .f-tag{font-family:var(--read,Georgia,serif);font-size:1.25rem;line-height:1.35;color:var(--muted);max-width:780px;margin:12px auto 18px;text-wrap:balance}" +
        "footer.f-full .f-links{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:6px 10px;font-size:.88rem;margin:0 auto 18px;max-width:600px}" +
        "footer.f-full .f-links a,footer.f-full .f-icons a{color:var(--muted);text-decoration:none}footer.f-full .f-links a:hover{color:var(--ink);text-decoration:underline}" +
        "footer.f-full .f-links .fl{white-space:nowrap}footer.f-full .f-links i{font-style:normal;color:var(--muted);opacity:.45;font-size:.7rem;margin:0 10px 0 0}" +
        "footer.f-full .f-icons{display:flex;justify-content:center;flex-wrap:wrap;gap:22px;margin-bottom:18px}" +
        "footer.f-full .f-icons a{display:grid;place-items:center;width:28px;height:28px}footer.f-full .f-icons a:hover{color:var(--brand)}footer.f-full .f-icons svg{width:20px;height:20px;shape-rendering:geometricPrecision}" +
        "footer.f-full .f-fine{font-size:.75rem;color:var(--muted);opacity:.9}" +
        "@media (max-width:640px){footer.f-full .f-tag{font-size:1.1rem}footer.f-full .f-icons{gap:12px}footer.f-full .f-links .fl i{display:none}footer.f-full .f-links{gap:6px 18px}}";
      document.head.appendChild(st);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply); else apply();
})();
