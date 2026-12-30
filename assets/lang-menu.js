// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
//
// Nút quả địa cầu chọn ngôn ngữ (cùng cách làm với Tipiṭaka). Danh sách ngôn ngữ ở assets/i18n/languages.json.
// Nhóm VI | EN cũ vẫn nằm trong trang làm nguồn địa chỉ từng bản; không tải được danh sách thì giữ nguyên nhóm ấy.
(function () {
  "use strict";
  var source = document.querySelector("header .langs-switch, header .lang-pair");
  if (!source || !window.fetch) return;
  var root = document.documentElement, NS = "http://www.w3.org/2000/svg";
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  // Phần tử của một ngôn ngữ trong nhóm cũ: liên kết (trang tĩnh), nhãn đang chọn, hoặc nút (trang chủ)
  function entry(lang) {
    return [].slice.call(source.children).filter(function (n) {
      var v = n.getAttribute("hreflang") || n.getAttribute("data-lang") || n.getAttribute("lang") || "";
      return v.toLowerCase() === lang.code || v.toLowerCase() === lang.hreflang.toLowerCase();
    })[0];
  }
  function stored() { try { return localStorage.getItem("dw-lang") || ""; } catch (e) { return ""; } }
  function remember(code) {
    try { localStorage.setItem("dw-lang", code); } catch (e) {}
    document.dispatchEvent(new CustomEvent("dw-lang", { detail: { code: code } }));
  }
  // Ngôn ngữ đang xem: trang đổi chữ tại chỗ tự báo; trang tiếng Anh mở thay cho tiếng Hoa thì vẫn tính là tiếng Hoa
  function currentLang() {
    if (window.dwLang) return window.dwLang();
    var page = root.lang.toLowerCase(), saved = stored();
    return page === "en" && isExtra(saved) ? saved : page;
  }
  var codes = [];   // mã ngoài vi, en, đọc từ languages.json
  function isExtra(code) { return codes.indexOf(code) >= 0; }
  function build(config) {
    codes = config.languages.map(function (l) { return l.code; }).filter(function (c) { return c !== "vi" && c !== "en"; });
    var box = el("div", "lang-menu"), btn = el("button", "lang-btn"), list = el("div", "lang-list");
    var label = "Ngôn ngữ / Language";
    btn.type = "button"; btn.title = label; btn.setAttribute("aria-label", label); btn.setAttribute("aria-expanded", "false");
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("width", "20"); svg.setAttribute("height", "20"); svg.setAttribute("aria-hidden", "true");
    var circle = document.createElementNS(NS, "circle"); circle.setAttribute("cx", "12"); circle.setAttribute("cy", "12"); circle.setAttribute("r", "9");
    var path = document.createElementNS(NS, "path"); path.setAttribute("d", "M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18");
    svg.appendChild(circle); svg.appendChild(path); btn.appendChild(svg);
    list.hidden = true;

    function close() { list.hidden = true; btn.setAttribute("aria-expanded", "false"); }
    function fill() {
      list.textContent = "";
      var current = currentLang();
      config.languages.forEach(function (lang) {
        if (!lang.live && current !== lang.code) return;   // đang đứng ở trang ấy thì vẫn hiện
        var from = entry(lang), app = window.dwSetLang;   // trang chủ đổi chữ tại chỗ, trang tĩnh đi theo liên kết
        // Trang chưa có bản của ngôn ngữ ấy (DhammaSadda): tạm mở bản tiếng Anh, vẫn nhớ lựa chọn
        var spare = !from && !app && isExtra(lang.code) && entry(config.languages[1]);
        if (!from && !app && !spare) return;
        var href = (from || spare) && (from || spare).getAttribute("href"), on = current === lang.code;
        var item = el(href ? "a" : "button", "lang-item");
        if (href) { item.href = href; item.hreflang = lang.hreflang; } else item.type = "button";
        if (on) item.setAttribute("aria-current", "true");
        var badge = el("span", "lang-badge", lang.badge); badge.setAttribute("aria-hidden", "true");
        var name = el("span", null, lang.name); name.lang = lang.hreflang;
        item.appendChild(badge); item.appendChild(name);
        if (lang.beta) item.appendChild(el("span", "lang-beta", "Beta"));   // máy dịch, chưa có người bản ngữ rà
        item.addEventListener("click", function () {
          remember(lang.code);
          if (!href) { close(); if (app) app(lang.code); btn.focus(); }
        });
        list.appendChild(item);
      });
    }
    // Danh sách đứng dưới nút, canh giữa và không tràn mép màn hình
    function place() {
      if (list.hidden) return;
      var b = btn.getBoundingClientRect(), o = box.getBoundingClientRect(), width = root.clientWidth, w = list.offsetWidth;
      list.style.left = Math.max(8, Math.min(b.left + b.width / 2 - w / 2, width - w - 8)) - o.left + "px";
    }
    btn.addEventListener("click", function () {
      var opening = list.hidden;
      if (opening) fill();
      list.hidden = !opening; btn.setAttribute("aria-expanded", String(opening)); place();
    });
    document.addEventListener("click", function (e) { if (!box.contains(e.target)) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !list.hidden) { close(); btn.focus(); } });
    window.addEventListener("resize", place);
    box.appendChild(btn); box.appendChild(list);
    source.parentNode.insertBefore(box, source);
    source.hidden = true; source.style.display = "none";
  }
  fetch("/assets/i18n/languages.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(build)
    .catch(function () {});
})();
