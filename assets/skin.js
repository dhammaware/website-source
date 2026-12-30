/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE. */
/* Áp giao diện (màu nền) người xem đã chọn ở trang chủ (khoá dw-skin trong localStorage).
   Đặt đầu <head>, chạy đồng bộ để trang không nháy màu. Tự động = theo hệ thống (không đặt gì). */
(function () {
  try {
    var s = localStorage.getItem("dw-skin"), m = { light: "light", dark: "dark", oled: "dark", dusk: "dark", mangosteen: "dark", classic: "light" };
    if (s && m[s]) { var r = document.documentElement; r.setAttribute("data-skin", s); r.setAttribute("data-mode", m[s]); }
  } catch (e) {}
})();
/* Nạp mã dùng chung (bảng xin phép thống kê, nút "Có giúp ích không?") cho các trang tĩnh /dpt/, /sadda/, /en/sadda/.
   Trang chủ tự gọi dw-stats.js trong index.html nên ở đây bỏ qua. Đổi dw-stats.js thì đổi số ?v= dưới đây. */
(function () {
  try {
    if (location.pathname === "/" || document.querySelector('script[src*="/assets/dw-stats.js"]')) return;
    var s = document.createElement("script"); s.defer = true; s.src = "/assets/dw-stats.js?v=20261230c";
    document.head.appendChild(s);
  } catch (e) {}
})();
/* Nút giải thích (i) dùng chung (Sư dặn 23/12/2026): rê chuột là hiện hộp nổi. Mã ở info-tip.js, y hệt bản của tipitaka-source; hai tệp info-tip.* không gắn ?v= (xem _headers).
   .sd-b (DhammaSadda) và .dpt-i (trang kinh) có sẵn lời giải trong HTML; các loại khác tự khai trong tệp của mình. */
(function () {
  try {
    if (location.pathname === "/") return;
    (window.infoTips = window.infoTips || []).push(
      [".sd-b", function (b) { return b.parentNode.querySelector(".sd-tip"); }],
      [".dwv-h button", function () { return document.getElementById("dwv-skin-tip"); }],
      [".dpt-i", function (b) {
        var tip = b.querySelector(".dpt-tip"), en = document.documentElement.getAttribute("data-ui") === "en";
        if (!tip) return null;
        tip.style.display = "none";
        return tip.querySelector(':scope > [lang="' + (en ? "en" : "vi") + '"]') || tip;
      }]);
    // Lời giải kiểu cũ hiện ngay trong dòng (đẩy chữ bên dưới) chỉ còn cho trang tắt JavaScript; ở đây khoá hẳn, trừ khi không tải được info-tip.js
    var old = document.createElement("style"); old.textContent = ".sd-tip,.dpt-tip{display:none!important}"; document.head.appendChild(old);
    var s = document.createElement("script"); s.src = "/assets/info-tip.js"; s.onerror = function () { old.remove(); }; document.head.appendChild(s);
  } catch (e) {}
})();
/* Chân trang dùng chung (Bước 1B, 14/12/2026): thay nội dung footer.foot tĩnh bằng chân trang chung; HTML tĩnh là dự phòng khi tắt JavaScript. */
(function () {
  try {
    if (location.pathname === "/" || document.querySelector('script[src*="/assets/dw-footer.js"]')) return;
    var s = document.createElement("script"); s.defer = true; s.src = "/assets/dw-footer.js?v=20261230m";
    document.head.appendChild(s);
  } catch (e) {}
})();
/* Ngôn ngữ trên mọi trang con (Sư chốt 29/12/2026): một nút quả địa cầu như trang chủ, nhớ lựa chọn khi qua lại giữa các trang. */
(function () {
  try {
    if (location.pathname === "/") return;
    var EXTRA = /^(zh-hant|zh-hans|th|si|my|km|lo)$/;   // extra-langs: khớp assets/i18n/languages.json (ngoài vi, en)
    var page = document.documentElement.lang || "";
    // Đang đọc trang ngôn ngữ khác thì ghi nhớ, để sang DhammaPāṭha, DhammaSadda vẫn giữ lựa chọn ấy
    if (EXTRA.test(page.toLowerCase())) localStorage.setItem("dw-lang", page.toLowerCase());
    var saved = localStorage.getItem("dw-lang") || "";
    // DhammaSadda và hướng dẫn cài từng bước chưa có trang tiếng Hoa riêng: dùng trang tiếng Anh rồi đổi chữ (assets/dpt-zh.js)
    if (/^zh-han[st]$/.test(saved) && /^\/(sadda|install-guide\/steps)\//.test(location.pathname)) { location.replace("/en" + location.pathname + location.search + location.hash); return; }
    function saddaZh() {
      if (!/^\/en\/(sadda|install-guide\/steps)\//.test(location.pathname)) return;
      var code = function () { var s = ""; try { s = localStorage.getItem("dw-lang") || ""; } catch (e) {} return /^zh-han[st]$/.test(s) ? s : "en"; };
      window.dwLang = code;
      function show() {
        if (window.dptZh) return window.dptZh(code());
        if (code() === "en" || document.querySelector("script[data-dpt-zh]")) return;
        var sc = document.createElement("script"); sc.src = "/assets/dpt-zh.js?v=20261230k"; sc.setAttribute("data-dpt-zh", "");
        sc.onload = function () { window.dptZh(code()); }; document.head.appendChild(sc);
      }
      document.addEventListener("dw-lang", show);
      show();
    }
    function ready() {
      saddaZh();
      // Liên kết về trang chủ, Hỏi đáp, Giới thiệu đi theo ngôn ngữ đã chọn
      if (EXTRA.test(saved) && !EXTRA.test(page.toLowerCase())) {
        var to = { "/": "", "/?lang=en": "", "/?lang=en#install-guide": "#install-guide", "/about/": "about/", "/en/about/": "about/", "/faq/": "faq/", "/en/faq/": "faq/" };
        [].forEach.call(document.querySelectorAll("a[href]"), function (a) {
          var h = a.getAttribute("href");
          // Tiếng Beta mới có trang chủ: Giới thiệu, Hỏi đáp giữ bản tiếng Anh
          if (!/^zh-/.test(saved) && /\/$/.test(to[h])) return;
          if (to.hasOwnProperty(h) && !a.closest(".langs-switch, .lang-pair, .lang-menu")) a.setAttribute("href", "/" + saved + "/" + to[h]);
        });
      }
      if (!document.querySelector("header .langs-switch, header .lang-pair") || document.querySelector('script[src*="/assets/lang-menu.js"]')) return;
      var css = document.createElement("link"); css.rel = "stylesheet"; css.href = "/assets/lang-menu.css?v=20261230k"; document.head.appendChild(css);
      var js = document.createElement("script"); js.src = "/assets/lang-menu.js?v=20261230j"; document.head.appendChild(js);
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
  } catch (e) {}
})();
/* Hai nút của trang chủ trên mọi trang con (Sư dặn 05/12/2026): cỡ chữ, phông (Aa) và giao diện (bảng màu).
   Dùng chung khoá dw-zoom, dw-font, dw-skin với trang chủ; trang chủ có nút riêng trong app.js. */
(function () {
  if (location.pathname === "/") return;
  var Z = [1, 1.12, 1.25, 1.4], SK = ["auto", "light", "dark", "oled", "dusk", "mangosteen", "classic"], DARK = { light: "light", dark: "dark", oled: "dark", dusk: "dark", mangosteen: "dark", classic: "light" };
  var SW = { auto: "linear-gradient(135deg,#F1E9D9 50%,#0B0A09 50%)", light: "#F1E9D9", dark: "#0B0A09", oled: "#000000", dusk: "#1A1C30", mangosteen: "#4B1E3F", classic: "#E3CF9F" };
  var T = {
    vi: { skin: "Giao diện", skins: ["Tự động (theo máy)", "Sáng", "Tối", "OLED", "Chạng vạng", "Măng cụt", "Cổ kính"], si: "Chọn màu nền cho trang. Tự động theo máy; OLED là nền đen thuần, hợp màn hình OLED; Chạng vạng là nền chàm dịu. Lựa chọn chỉ lưu trong trình duyệt này.", sl: "Giải thích các giao diện", read: "Cỡ chữ và phông", size: "Cỡ chữ", sizes: ["Nhỏ", "Vừa", "Lớn", "Rất lớn"], font: "Phông chữ", fonts: { serif: "Có chân", sans: "Không chân", system: "Phông của máy" }, hd: "Ẩn dấu nghi lỗi khi đọc", hh: "Chỉ ẩn gạch sóng ở thẻ Chỉ Việt và Pāli – Việt; thẻ Rà soát vẫn hiện đủ. Máy này nhớ lựa chọn.", hr: "Chỉnh chữ cho dễ đọc. Máy này nhớ lựa chọn." },
    en: { skin: "Appearance", skins: ["Auto (match device)", "Light", "Dark", "OLED", "Dusk", "Mangosteen", "Classic"], si: "Choose the page colours. Auto follows your device; OLED is pure black, suited to OLED screens; Dusk is a soft indigo. The choice is kept only in your browser.", sl: "About these appearances", read: "Text size and font", size: "Size", sizes: ["Small", "Medium", "Large", "Extra large"], font: "Font", fonts: { serif: "Serif", sans: "Sans", system: "Device font" }, hd: "Hide doubt marks while reading", hh: "Only hides the wavy lines in the Vietnamese and Pāli – Vietnamese tabs; the Review tab still shows everything. This device remembers your choice.", hr: "Make text easier to read. This device remembers your choice." },
    "zh-Hant": { skin: "外觀", skins: ["自動（依裝置）", "淺色", "深色", "OLED", "暮色", "山竹紫", "古典"], si: "選擇頁面顏色。「自動」依裝置設定；OLED 為純黑，適合 OLED 螢幕；暮色是柔和的靛藍。所做選擇只保存在您的瀏覽器中。", sl: "關於這些外觀", read: "字級與字型", size: "字級", sizes: ["小", "中", "大", "特大"], font: "字型", fonts: { serif: "襯線體", sans: "無襯線體", system: "系統字型" }, hd: "閱讀時隱藏疑似錯字標記", hh: "本機會記住您的選擇。", hr: "調整文字使閱讀更舒適。本機會記住您的選擇。" },
    "zh-Hans": { skin: "外观", skins: ["自动（依设备）", "浅色", "深色", "OLED", "暮色", "山竹紫", "古典"], si: "选择页面颜色。“自动”依设备设置；OLED 为纯黑，适合 OLED 屏幕；暮色是柔和的靛蓝。所做选择只保存在您的浏览器中。", sl: "关于这些外观", read: "字号与字体", size: "字号", sizes: ["小", "中", "大", "特大"], font: "字体", fonts: { serif: "衬线体", sans: "无衬线体", system: "系统字体" }, hd: "阅读时隐藏疑似错字标记", hh: "本机会记住您的选择。", hr: "调整文字使阅读更舒适。本机会记住您的选择。" }
  };
  function get(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var skin = get("dw-skin", "auto"), zi = Math.min(3, Math.max(0, +get("dw-zoom", "0") || 0)), font = get("dw-font", "serif"), hideDoubt = get("dpt-hide-doubt", "") === "1";
  if (SK.indexOf(skin) < 0) skin = "auto";
  var css = document.createElement("style");
  css.textContent = ".top-in .tools .dwv{margin-left:0}.dwv{display:flex;gap:6px;margin-left:auto;position:relative;flex:none}.top-in>.dwv~*{margin-left:0}" +
    ".dwv>button{width:36px;height:36px;display:inline-flex;gap:3px;align-items:center;justify-content:center;border:1px solid var(--line,#8886);border-radius:8px;background:transparent;color:var(--muted,inherit);cursor:pointer;padding:0;font:600 17px Georgia,serif}.dwv>button small{font:400 12px system-ui}.dwv svg{width:20px;height:20px}" +
    ".dwv-m{position:absolute;right:0;top:46px;width:230px;max-width:90vw;background:var(--surface,#fff);color:var(--ink,#111);border:1px solid var(--line,#8886);border-radius:10px;padding:8px;z-index:30;box-shadow:0 8px 24px #0003;font:400 14px/1.4 system-ui}.dwv-m[hidden]{display:none}" +
    ".dwv-m p{margin:4px 6px 6px;font-weight:600}.dwv-m p.h{font-weight:400;font-size:12px;opacity:.75}.dwv-m button{display:flex;align-items:center;gap:8px;width:100%;border:0;background:none;color:inherit;font:inherit;padding:7px 8px;border-radius:6px;cursor:pointer;text-align:left}" +
    ".dwv-m button[aria-pressed=true]{background:var(--soft,#8883);font-weight:600}.dwv-m i{width:16px;height:16px;border-radius:50%;border:1px solid #8888;flex:none}.dwv-s{display:flex;align-items:center;gap:4px}.dwv-s button{justify-content:center;width:56px;border:1px solid var(--line,#8886)}.dwv-s span{flex:1;text-align:center}.dwv-s button:disabled{opacity:.35}" +
    ".dwv-m .dwv-h{display:flex;align-items:center;gap:8px;margin:4px 6px 6px}.dwv-m .dwv-h p{margin:0}.dwv-m .dwv-h button{width:22px;height:22px;flex:none;justify-content:center;padding:0;border:1px solid var(--muted,#888);border-radius:50%;color:var(--muted,inherit);font:italic 600 12px/1 Georgia,serif}.dwv-m .dwv-h button:hover,.dwv-m .dwv-h button:focus-visible,.dwv-m .dwv-h button.on{color:var(--brand,inherit);border-color:var(--brand,#888)}" +
    ".dwv-m .dwv-t{display:none;}";
  function apply() {
    var r = document.documentElement;
    if (skin === "auto") { r.removeAttribute("data-skin"); r.removeAttribute("data-mode"); } else { r.setAttribute("data-skin", skin); r.setAttribute("data-mode", DARK[skin]); }
    if (hideDoubt) r.setAttribute("data-hide-doubt", ""); else r.removeAttribute("data-hide-doubt");   // công tắc "Ẩn dấu nghi lỗi khi đọc" (B5): chỉ trang kinh dùng thuộc tính này
    r.style.setProperty("--z", Z[zi]); r.setAttribute("data-font", font);
  }
  var zoomCss = "@media (max-width:520px){.top-in{gap:4px!important;padding-left:8px!important;padding-right:8px!important}.top-in .homebtn{width:34px;height:34px;padding:0;justify-content:center;flex:none}.top-in .homebtn .hb-txt{display:none}.top-in a>img.only-light,.top-in a>img.only-dark{height:22px!important;width:auto}.dwv{gap:4px!important}.dwv>button{width:32px!important;height:32px!important}.top-in .tools{gap:4px}.top-in .tool[disabled]{display:none}.top-in .tnv-link{padding:0;font-size:.8rem}}" + "main,footer{zoom:var(--z,1)}html[data-font=sans][data-font] body{--font:Inter,system-ui,sans-serif;font-family:var(--font)}html[data-font=system][data-font] body{--font:system-ui,sans-serif;--ui:system-ui,sans-serif;font-family:var(--font)}";
  apply();
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function build() {
    var head = document.querySelector("header.top");
    if (!head || head.querySelector(".dwv, #skin-btn, #read-btn")) return;
    var host = head.querySelector(".top-in") || head.firstElementChild || head;
    css.textContent += zoomCss; document.head.appendChild(css);
    var cu = head.querySelector('button.tool[disabled][aria-label="Đổi cỡ chữ"]'); if (cu) cu.remove();   // nút Aa "đang phát triển" trên trang kinh
    var box = el("div", "dwv"), rb = el("button"), sb = el("button"), rm = el("div", "dwv-m"), sm = el("div", "dwv-m");
    rb.type = sb.type = "button"; rm.hidden = sm.hidden = true;
    rb.appendChild(document.createTextNode("A")); rb.appendChild(el("small", null, "a"));
    var NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("fill", "none"); svg.setAttribute("stroke", "currentColor"); svg.setAttribute("stroke-width", "1.7"); svg.setAttribute("aria-hidden", "true");
    [["path", { d: "M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.8-1.7h2.1A4.3 4.3 0 0 0 21 11c0-4.4-4-8-9-8z" }], ["circle", { cx: 7.5, cy: 11, r: 1 }], ["circle", { cx: 10, cy: 7, r: 1 }], ["circle", { cx: 14.5, cy: 7, r: 1 }]].forEach(function (s) {
      var n = document.createElementNS(NS, s[0]); for (var k in s[1]) n.setAttribute(k, s[1][k]); svg.appendChild(n);
    });
    sb.appendChild(svg);
    // Trang kinh giữ lang="vi" (lời kinh là tiếng Việt) và ghi ngôn ngữ giao diện ở data-ui, nên xét cả hai; đổi ngôn ngữ thì viết lại bảng
    function L() { var r = document.documentElement; return T[/^zh-/.test(r.lang) && T[r.lang] ? r.lang : r.lang === "en" || r.getAttribute("data-ui") === "en" ? "en" : "vi"]; }
    function item(menu, label, on, fn, sw) {
      var b = el("button"); b.type = "button"; b.setAttribute("aria-pressed", String(on));
      if (sw) { var i = el("i"); i.style.background = sw; b.appendChild(i); }
      b.appendChild(document.createTextNode(label)); b.addEventListener("click", function (ev) { ev.stopPropagation(); fn(); apply(); paint(); }); menu.appendChild(b); return b;
    }
    function paint() {
      var C = L();
      rb.title = C.read; rb.setAttribute("aria-label", C.read); sb.title = C.skin; sb.setAttribute("aria-label", C.skin);
      sm.textContent = "";
      // Nút (i) cạnh nhãn (Sư duyệt 23/12/2026): rê chuột hiện, bấm thì ghim; lời giải nổi trên danh sách nên các dòng không nhảy chỗ
      var hd = el("div", "dwv-h"), ib = el("button", null, "i"), tip = el("span", "dwv-t", C.si);
      ib.type = "button"; ib.setAttribute("aria-label", C.sl); ib.setAttribute("aria-expanded", "false"); tip.id = "dwv-skin-tip"; tip.setAttribute("role", "tooltip");
      hd.appendChild(el("p", null, C.skin)); hd.appendChild(ib); hd.appendChild(tip); sm.appendChild(hd);
      SK.forEach(function (k, i) { item(sm, C.skins[i], k === skin, function () { skin = k; put("dw-skin", k); }, SW[k]); });
      rm.textContent = ""; rm.appendChild(el("p", null, C.size));
      var row = el("div", "dwv-s");
      var less = item(row, "A−", false, function () { zi = Math.max(0, zi - 1); put("dw-zoom", zi); }); row.appendChild(el("span", null, C.sizes[zi]));
      var more = item(row, "A+", false, function () { zi = Math.min(3, zi + 1); put("dw-zoom", zi); });
      less.disabled = zi === 0; more.disabled = zi === 3; rm.appendChild(row); rm.appendChild(el("p", null, C.font));
      Object.keys(C.fonts).forEach(function (k) { item(rm, C.fonts[k], k === font, function () { font = k; put("dw-font", k); }); });
      rm.appendChild(el("p", "h", C.hr));
      if (document.querySelector("main.read .cols, main.read .para")) {   // chỉ trang kinh: công tắc ẩn dấu nghi lỗi (khoá dpt-hide-doubt, giá trị 1)
        item(rm, C.hd, hideDoubt, function () { hideDoubt = !hideDoubt; if (hideDoubt) put("dpt-hide-doubt", "1"); else try { localStorage.removeItem("dpt-hide-doubt"); } catch (e) {} });
        rm.appendChild(el("p", "h", C.hh));
      }
    }
    function open(m) { [rm, sm].forEach(function (x) { x.hidden = x === m ? !x.hidden : true; }); rb.setAttribute("aria-expanded", String(!rm.hidden)); sb.setAttribute("aria-expanded", String(!sm.hidden)); paint(); }
    rb.addEventListener("click", function (ev) { ev.stopPropagation(); open(rm); });
    sb.addEventListener("click", function (ev) { ev.stopPropagation(); open(sm); });
    document.addEventListener("click", function (ev) { if (!box.contains(ev.target)) rm.hidden = sm.hidden = true; });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") rm.hidden = sm.hidden = true; });
    [rb, sb, rm, sm].forEach(function (x) { box.appendChild(x); });
    var tools = host.querySelector(".tools"); if (tools) tools.appendChild(box); else host.appendChild(box); paint();
    if (window.MutationObserver) new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "data-ui"] });
  }
  // Nút Tìm kiếm trên mọi trang tĩnh (Sư dặn 06/12/2026: "Bất cứ tab nào cũng cho phép tìm kiếm"). Chỉ thêm nút ở đầu trang
  // và nạp hộp tìm; KHÔNG sửa nội dung trang. Trang kinh đã có nút "đang phát triển" thì bật nút ấy lên.
  function searchBtn() {
    var head = document.querySelector("header.top");
    if (!head || head.querySelector("[data-dw-search]")) return;
    var en = document.documentElement.lang === "en", lab = { "zh-Hant": "搜尋", "zh-Hans": "搜索" }[document.documentElement.lang] || (en ? "Search" : "Tìm kiếm");
    var b = head.querySelector('button.tool[disabled][aria-label^="Tìm kiếm"]');
    if (b) { b.disabled = false; b.removeAttribute("disabled"); b.title = lab + " ( / )"; b.setAttribute("aria-label", lab); b.style.cursor = "pointer"; }
    else {
      b = el("button", "tool dws-tool"); b.type = "button"; b.title = lab + " ( / )"; b.setAttribute("aria-label", lab);
      var NS = "http://www.w3.org/2000/svg", v = document.createElementNS(NS, "svg");
      v.setAttribute("viewBox", "0 0 24 24"); v.setAttribute("width", "18"); v.setAttribute("height", "18"); v.setAttribute("fill", "none"); v.setAttribute("stroke", "currentColor"); v.setAttribute("stroke-width", "1.7"); v.setAttribute("stroke-linecap", "round"); v.setAttribute("aria-hidden", "true");
      var c = document.createElementNS(NS, "circle"); c.setAttribute("cx", "11"); c.setAttribute("cy", "11"); c.setAttribute("r", "6.5"); v.appendChild(c);
      var d = document.createElementNS(NS, "path"); d.setAttribute("d", "M16 16l4.5 4.5"); v.appendChild(d);
      b.appendChild(v);
      var st = document.createElement("style");
      st.textContent = ".dws-tool{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;border:1px solid var(--line,#8886);border-radius:8px;background:transparent;color:var(--muted,inherit);cursor:pointer;flex:none}.dws-tool:hover{color:var(--ink,inherit)}@media (max-width:520px){.dws-tool{width:32px;height:32px}}";
      document.head.appendChild(st);
      var host = head.querySelector(".top-in") || head.querySelector(".wrap") || head.firstElementChild || head, box = head.querySelector(".dwv");
      if (box && box.parentNode) box.parentNode.insertBefore(b, box); else host.appendChild(b);
    }
    b.setAttribute("data-dw-search", "");
    if (!document.querySelector('script[src*="/assets/dw-search.js"]')) { var sc = document.createElement("script"); sc.defer = true; sc.src = "/assets/dw-search.js?v=20261229c"; document.head.appendChild(sc); }
  }
  function init() { build(); searchBtn(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
