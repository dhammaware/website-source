/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE. */
/* Ô tìm không dấu của trang chỉ mục DhammaSadda (S1e-2).
   Dữ liệu: sadda/index-lemma.json và sadda/index-forms.json (S1d-2); nghĩa ngắn lấy từ chính danh sách từ trên trang.
   Chữ gõ chỉ xử lý trên máy, không gửi đi đâu; kết quả đưa vào trang bằng textContent. */
(function () {
  "use strict";
  var MAX_RESULTS = 8;
  var box = document.querySelector(".sd-search");
  if (!box || !window.dwSearchNormalize) return;
  var fold = window.dwSearchNormalize.foldKey;
  var input = box.querySelector(".sd-q");
  var list = box.querySelector(".sd-results");
  var status = box.querySelector(".sd-status");
  
  // Danh sách từ đã đăng ngay trên trang: mã mục, chữ Pāli, nghĩa ngắn.
  var words = {};
  Array.prototype.forEach.call(document.querySelectorAll("ul.wordlist li"), function (li) {
    var a = li.querySelector("a"), m = li.querySelector("span");
    if (!a) return;
    var parts = a.getAttribute("href").split("/").filter(Boolean);
    words[parts[parts.length - 1]] = { lemma: a.textContent, meaning: m ? m.textContent : "", href: a.getAttribute("href") };
  });

  // Nghĩa ngắn: lấy các vế đầu (cách nhau dấu chấm phẩy) cho tới khoảng 60 chữ, cắt ở câu đầu nếu có.
  function shortMeaning(text) {
    var first = text.split(/\.\s/)[0].replace(/\.$/, ""), parts = first.split(/;\s*/), out = parts[0];
    for (var i = 1; i < parts.length && (out + "; " + parts[i]).length <= 60; i++) out += "; " + parts[i];
    return out;
  }

  var data = null, loading = null;
  function load() {
    if (data) return Promise.resolve(data);
    if (!loading) {
      loading = Promise.all([
        fetch("/sadda/index-lemma.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }),
        fetch("/sadda/index-forms.json").then(function (r) { if (!r.ok) throw 0; return r.json(); })
      ]).then(function (r) { data = { lemma: r[0].keys, forms: r[1].keys }; return data; });
    }
    return loading;
  }

  // Xếp hạng: 0 = đúng chữ Pāli chính, 1 = đầu chữ Pāli chính, 2 = đúng một dạng biến cách, 3 = đầu một dạng biến cách.
  function search(q) {
    var best = {};
    function add(ids, rank) {
      ids.forEach(function (id) { if (words[id] && (best[id] === undefined || rank < best[id])) best[id] = rank; });
    }
    Object.keys(data.lemma).forEach(function (k) {
      if (k === q) add(data.lemma[k], 0); else if (k.indexOf(q) === 0) add(data.lemma[k], 1);
    });
    Object.keys(data.forms).forEach(function (k) {
      if (k === q) add(data.forms[k], 2); else if (k.indexOf(q) === 0) add(data.forms[k], 3);
    });
    return Object.keys(best).sort(function (a, b) {
      return best[a] - best[b] || fold(words[a].lemma).localeCompare(fold(words[b].lemma));
    });
  }

  function render(ids) {
    list.textContent = "";
    ids.slice(0, MAX_RESULTS).forEach(function (id) {
      var w = words[id], li = document.createElement("li"), a = document.createElement("a");
      a.href = w.href;
      var l = document.createElement("span"); l.className = "sd-rl"; l.lang = "pi"; l.textContent = w.lemma;
      var m = document.createElement("span"); m.className = "sd-rm"; m.textContent = shortMeaning(w.meaning);
      a.appendChild(l); a.appendChild(m); li.appendChild(a); list.appendChild(li);
    });
    status.textContent = ids.length ? box.getAttribute("data-count").replace("{n}", ids.length) : box.getAttribute("data-none");
  }

  function run() {
    var q = fold(input.value);
    if (!q) { list.textContent = ""; status.textContent = ""; return; }
    load().then(function () { if (fold(input.value) === q) render(search(q)); }, function () {
      list.textContent = ""; status.textContent = box.getAttribute("data-err");
    });
  }

  input.addEventListener("focus", function () { load().catch(function () {}); });
  input.addEventListener("input", run);
  // Mũi tên xuống vào danh sách kết quả, mũi tên lên xuống đi giữa các dòng; Esc về ô gõ (lần hai thì xoá).
  box.addEventListener("keydown", function (e) {
    var links = Array.prototype.slice.call(list.querySelectorAll("a")), i = links.indexOf(document.activeElement);
    if (e.key === "ArrowDown" && links.length) { e.preventDefault(); links[Math.min(i + 1, links.length - 1)].focus(); }
    else if (e.key === "ArrowUp" && i >= 0) { e.preventDefault(); (i === 0 ? input : links[i - 1]).focus(); }
    else if (e.key === "Escape") {
      if (document.activeElement === input && input.value) { input.value = ""; run(); } else input.focus();
    }
  });
})();
