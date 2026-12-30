/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE. */
/* DhammaPāṭha ↔ DhammaSadda (Sư cho phép 09/12/2026).
   1) Trong cột Pāli, chữ nào có mục từ DhammaSadda ĐÃ ĐĂNG thì thành liên kết tới /sadda/<id>/ ở lần xuất hiện đầu tiên
      của mục ấy trong trang (không rải liên kết). Không đổi chữ của kinh: chỉ bọc chữ bằng thẻ <a>.
   2) Chiều ngược (Sư cho phép 09/12/2026): ở cột Việt, chữ Việt tương ứng (ví dụ "tứ" cho vicāra) liên kết tới cùng mục từ, CHỈ khi
      câu Pāli cùng cặp (cùng data-b) có chữ của mục ấy; nhờ vậy "tứ" nghĩa là "bốn" không bị liên kết nhầm. Mỗi mục một lần trong mỗi cột.
   3) Trang có #<mã câu> (từ liên kết ở mục từ) thì cuộn tới câu Pāli ấy và làm nổi trong vài giây.
   Dữ liệu: /sadda/forms.json do tools/build_sadda.py sinh mỗi ngày; chữ thuộc hai mục thì đã bị bỏ, không đoán nghĩa. */
(function () {
  var ST = ".ds-link{color:inherit;text-decoration:underline dotted;text-decoration-color:var(--brand,#0969DA);text-underline-offset:3px}" +
    ".ds-link:hover,.ds-link:focus-visible{color:var(--brand,#0969DA);text-decoration-style:solid}" +
    ".sg.ds-target{background:var(--hl,#FFF1B8);outline:2px solid var(--brand,#0969DA);outline-offset:2px;border-radius:3px}";
  var st = document.createElement("style"); st.textContent = ST; document.head.appendChild(st);

  function norm(w) { return w.toLowerCase().replace(/ṁ/g, "ṃ"); }

  // ---- 2) nhảy tới câu theo #<mã câu> ----
  function jump() {
    var id = decodeURIComponent((location.hash || "").slice(1));
    if (!id) return;
    var els = document.querySelectorAll(".para.pali .sg");
    for (var i = 0; i < els.length; i++) {
      if (els[i].getAttribute("data-id") === id) {
        var t = els[i]; t.classList.add("ds-target");
        t.scrollIntoView({ block: "center" });
        setTimeout(function () { t.classList.remove("ds-target"); }, 4000);
        return;
      }
    }
  }

  // ---- 1) liên kết chữ Pāli tới mục từ ----
  var TOK = /[A-Za-zĀāĪīŪūṀṃṂṁṅñṭḍṇḷḹṛṝṣśṆṬḌḶ]+/g;
  function link(data) {
    var forms = data.forms || {}, words = data.words || {}, used = {};
    var roots = document.querySelectorAll(".para.pali");
    // Cột Pāli có dấu ngắt âm tiết (i.sy) chen giữa chữ: gỡ trước khi nối chữ, đặt lại sau
    var S = window.paliShy;
    if (S) for (var sr = 0; sr < roots.length; sr++) S.strip(roots[sr]);
    for (var r = 0; r < roots.length; r++) {
      var walker = document.createTreeWalker(roots[r], NodeFilter.SHOW_TEXT, null), nodes = [], n;
      while ((n = walker.nextNode())) { if (!n.parentNode.closest("a")) nodes.push(n); }
      for (var k = 0; k < nodes.length; k++) {
        var node = nodes[k], text = node.nodeValue, m, last = 0, frag = null;
        TOK.lastIndex = 0;
        while ((m = TOK.exec(text))) {
          var id = forms[norm(m[0])];
          if (!id || used[id]) continue;
          used[id] = 1;
          if (!frag) frag = document.createDocumentFragment();
          frag.appendChild(document.createTextNode(text.slice(last, m.index)));
          var a = document.createElement("a"), w = words[id] || {};
          a.className = "ds-link"; a.href = "/sadda/" + id + "/"; a.textContent = m[0];
          a.title = (w.l ? w.l + ": " : "") + (w.vi || "") + " · DhammaSadda";
          frag.appendChild(a); last = m.index + m[0].length;
        }
        if (frag) { frag.appendChild(document.createTextNode(text.slice(last))); node.parentNode.replaceChild(frag, node); }
      }
    }
    if (S) for (var sa = 0; sa < roots.length; sa++) S.apply(roots[sa]);
  }

  // ---- 2) chiều ngược: chữ Việt -> mục từ, chỉ khi câu Pāli cùng cặp có chữ của mục ấy ----
  function isLetter(ch) { return !!ch && /[A-Za-zÀ-ỹĀ-ſḀ-ỿ]/.test(ch); }
  function linkVi(data) {
    var forms = data.forms || {}, words = data.words || {}, vi = data.vi || {}, terms = Object.keys(vi);
    if (!terms.length) return;
    // mục từ có mặt trong câu Pāli của từng cặp
    // chữ ghép (savicāraṃ, rūpavicāro…) không có trong bảng dạng chữ; dùng gốc của chữ chuẩn (vicār-) cho riêng việc đối chiếu cặp này
    var stems = [];
    Object.keys(words).forEach(function (id) {
      var st = norm(words[id].l || "").replace(/[aāiīuū]+$/, "");
      if (st.length >= 4) stems.push([st, id]);
    });
    var pali = {}, ps = document.querySelectorAll(".para.pali .s[data-b]");
    for (var i = 0; i < ps.length; i++) {
      var b = ps[i].getAttribute("data-b"), t = ps[i].textContent, m; TOK.lastIndex = 0;
      while ((m = TOK.exec(t))) {
        var wd = norm(m[0]), id = forms[wd];
        if (id) (pali[b] = pali[b] || {})[id] = 1;
        for (var z = 0; z < stems.length; z++) if (wd.indexOf(stems[z][0]) !== -1) (pali[b] = pali[b] || {})[stems[z][1]] = 1;
      }
    }
    var used = {}, sns = document.querySelectorAll(".para[lang='vi'] .sn, .c3t .sn");
    for (var q = 0; q < sns.length; q++) {
      var sn = sns[q], s = sn.closest(".s"), bb = s && s.getAttribute("data-b"), ok = bb && pali[bb];
      if (!ok) continue;
      var col = sn.closest(".c3t") ? "c3" : "c2";
      var walker = document.createTreeWalker(sn, NodeFilter.SHOW_TEXT, null), nodes = [], n;
      while ((n = walker.nextNode())) { if (!n.parentNode.closest("a, .fx, .fq, .orig")) nodes.push(n); }
      for (var k = 0; k < nodes.length; k++) {
        var node = nodes[k], text = node.nodeValue, low = text.toLowerCase(), hits = [];
        for (var u = 0; u < terms.length; u++) {
          var tid = vi[terms[u]]; if (!ok[tid] || used[col + tid]) continue;
          var from = 0, at;
          while ((at = low.indexOf(terms[u], from)) !== -1) {
            if (!isLetter(low.charAt(at - 1)) && !isLetter(low.charAt(at + terms[u].length))) { hits.push([at, terms[u].length, tid]); break; }
            from = at + 1;
          }
        }
        if (!hits.length) continue;
        hits.sort(function (x, y) { return x[0] - y[0] || y[1] - x[1]; });
        var frag = document.createDocumentFragment(), last = 0;
        for (var h = 0; h < hits.length; h++) {
          var ht = hits[h]; if (ht[0] < last || used[col + ht[2]]) continue;
          used[col + ht[2]] = 1;
          frag.appendChild(document.createTextNode(text.slice(last, ht[0])));
          var a = document.createElement("a"), w = words[ht[2]] || {};
          a.className = "ds-link"; a.href = "/sadda/" + ht[2] + "/"; a.textContent = text.slice(ht[0], ht[0] + ht[1]);
          a.title = (w.l ? w.l + ": " : "") + (w.vi || "") + " · DhammaSadda";
          frag.appendChild(a); last = ht[0] + ht[1];
        }
        frag.appendChild(document.createTextNode(text.slice(last))); node.parentNode.replaceChild(frag, node);
      }
    }
  }

  jump();
  if (!document.querySelector(".para.pali")) return;
  fetch("/sadda/forms.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { if (d) { link(d); linkVi(d); jump(); } }).catch(function () {});
})();
