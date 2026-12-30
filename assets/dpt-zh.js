/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE. */
/* Giao diện tiếng Hoa cho DhammaPāṭha, DhammaSadda và trang hướng dẫn cài từng bước (Sư duyệt 29/12/2026). Trang chỉ có sẵn chữ Việt và Anh nên chữ giao diện
   tiếng Anh được đổi ngay trên trình duyệt theo assets/i18n/dpt-zh-*.json hoặc sadda-zh-*.json, không phải dựng lại trang.
   Lời kinh Pāli, bản dịch Việt giữ nguyên; nghĩa từ và lời giải DhammaSadda tạm giữ tiếng Anh. Chữ vào trang bằng textContent/nodeValue. */
(function () {
  if (window.dptZh) return;
  var root = document.documentElement, dict = {}, cache = {}, active = "", observer = null;
  var ATTRS = ["title", "aria-label", "placeholder", "data-l"];
  var SET = /^\/en\/sadda\//.test(location.pathname) ? "sadda" : /^\/en\/install-guide\//.test(location.pathname) ? "steps" : "dpt";
  function find(s) {
    var key = s.replace(/\s+/g, " ").trim();
    if (!key) return null;
    if (Object.prototype.hasOwnProperty.call(dict.text, key)) return dict.text[key];
    for (var i = 0; i < dict.patterns.length; i++) {
      var p = dict.patterns[i];
      if (p[0].test(key)) return key.replace(p[0], p[1]);
    }
    return null;
  }
  // Lời kinh và chữ Việt giữ nguyên; riêng nhãn trạng thái (.ph) ở cột 3 là chữ giao diện
  function skipped(el) {
    if (el.closest("script, style, .lang-menu")) return true;
    if (el.closest(".para")) return !el.closest(".ph");
    var l = el.closest("[lang]");
    return !!l && l !== root && /^(vi|pi)/i.test(l.getAttribute("lang"));
  }
  function mark(el) {
    var box = el.closest('[lang="en"]');
    // Trang tiếng Anh hẳn (lang="en" ở gốc) thì gắn ngôn ngữ ngay ở phần tử, không đổi gốc vì mã khác đọc nó
    if (!box || box === root) { if (root.getAttribute("lang") !== "en" || el.hasAttribute("lang")) return; box = el; }
    box.setAttribute("data-zh-lang", box.getAttribute("lang") || ""); box.setAttribute("lang", active === "zh-hans" ? "zh-Hans" : "zh-Hant");
  }
  function text(n) {
    var el = n.parentElement;
    if (!el || n.__zh === n.nodeValue || skipped(el)) return;
    // Tên bộ bằng Pāli (Dīgha Nikāya…) giữ nguyên; chỉ đổi ở thanh vị trí và cây mục lục, nơi bản Anh dùng nó thay tên Việt
    if (/^(.* Nikāya|Khuddakapāṭha|Suttanipāta)$/.test(n.nodeValue.trim()) && !el.closest("nav.crumb, aside.side")) return;
    var out = find(n.nodeValue);
    if (out === null) return;
    n.__en = n.nodeValue; n.__zh = out; mark(el); n.nodeValue = out;
  }
  function attrs(el) {
    if (el.closest(".lang-menu") || (el.closest(".para") && !el.closest(".ph"))) return;
    ATTRS.forEach(function (a) {
      var v = el.getAttribute(a);
      if (!v || (el.__zhAttr && el.__zhAttr[a] === v)) return;
      var out = find(v);
      if (out === null) return;
      (el.__enAttr = el.__enAttr || {})[a] = v; (el.__zhAttr = el.__zhAttr || {})[a] = out; el.setAttribute(a, out);
    });
  }
  function walk(node) {
    if (node.nodeType === 3) { text(node); return; }
    if (node.nodeType !== 1) return;
    attrs(node);
    var w = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) text(n); else attrs(n); }
  }
  function restore() {
    if (observer) { observer.disconnect(); observer = null; }
    if (!root.hasAttribute("data-zh")) return;
    root.removeAttribute("data-zh");
    if (document.__enTitle) { document.title = document.__enTitle; document.__enTitle = ""; }
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) { if (n.__zh !== undefined && n.nodeValue === n.__zh) n.nodeValue = n.__en; n.__zh = undefined; }
      else {
        if (n.__zhAttr) ATTRS.forEach(function (a) { if (n.getAttribute(a) === n.__zhAttr[a]) n.setAttribute(a, n.__enAttr[a]); });
        n.__zhAttr = undefined;
        if (n.hasAttribute("data-zh-lang")) {
          var was = n.getAttribute("data-zh-lang");
          if (was) n.setAttribute("lang", was); else n.removeAttribute("lang");
          n.removeAttribute("data-zh-lang");
        }
      }
    }
  }
  function run(code) {
    if (active !== code) return;   // người đọc đã đổi ngôn ngữ trong lúc tải
    dict = cache[code];
    root.setAttribute("data-zh", code.slice(3));
    walk(document.body);
    var title = find(document.title); if (title !== null) { document.__enTitle = document.title; document.title = title; }
    observer = new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.type === "characterData") text(m.target);
        else if (m.type === "attributes") attrs(m.target);
        else [].forEach.call(m.addedNodes, walk);
      });
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  // code: "zh-hant", "zh-hans"; chữ khác thì trả giao diện về như cũ
  window.dptZh = function (code) {
    var next = /^zh-han[st]$/.test(code) ? code : "";
    if (next === active) return;
    restore(); active = next;
    if (!next) return;
    if (cache[next]) return run(next);
    fetch("/assets/i18n/" + SET + "-" + next + ".json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d) return;
      d.patterns = d.patterns.map(function (p) { return [new RegExp(p[0]), p[1]]; });
      cache[next] = d; run(next);
    }).catch(function () {});
  };
})();
