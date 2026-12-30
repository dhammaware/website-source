/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE. */
/* Trang Báo cáo /dpt/report/ (Sư giao 30/12/2026): mở bộ nào mới tải danh sách của bộ ấy (/dpt/report/<bộ>.json), mỗi lần vẽ
   PAGE dòng cho máy yếu. Mọi chữ đưa vào trang bằng textContent. Chữ Anh được assets/dpt-zh.js đổi sang tiếng Hoa. */
(function () {
  var PAGE = 50;
  var TYPES = { typo: ["Gõ nhầm, chính tả", "Typing and spelling"], punctuation: ["Viết hoa, dấu câu", "Capitals and punctuation"],
    omission: ["Sót, thừa chữ", "Missing or extra words"], name: ["Tên riêng", "Proper names"],
    meaning: ["Nghĩa lệch bản Pāli", "Meaning differs from the Pāli"], consistency: ["Chưa nhất quán", "Inconsistent wording"], diacritics: ["Dấu chữ Pāli", "Pāli diacritics"] };
  var BASES = { typo: ["Lỗi gõ", "Typing error"], pali: ["Theo chữ Pāli", "Follows the Pāli"], parallel: ["Theo câu lặp", "Follows the parallel sentence"],
    uniform: ["Viết thống nhất trong bài", "Made uniform within the sutta"] };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function bi(tag, cls, pair) {
    var e = el(tag, cls);
    e.appendChild(el("span", null, pair[0])).setAttribute("lang", "vi"); e.appendChild(el("span", null, pair[1])).setAttribute("lang", "en"); return e;
  }
  function lang(e, code) { e.setAttribute("lang", code); return e; }
  function label(sutta, seg) { return sutta.replace(/^([a-z]+)/, function (m) { return m.toUpperCase() + " "; }) + (seg ? " · " + seg : ""); }
  function link(sutta, seg, hl) {
    var a = el("a", null, label(sutta, seg));
    a.href = "/dpt/" + encodeURIComponent(sutta) + "/" + (hl ? "?hl=" + encodeURIComponent(hl) : "") + (seg ? "#" + encodeURIComponent(seg) : ""); return a;
  }
  function pairOf(oldText, newText, code) {
    var p = el("p", "rp-pair");
    p.appendChild(lang(el("del", "rp-old", oldText), code)); p.appendChild(el("span", "rp-arrow", "→")); p.appendChild(lang(el("ins", "rp-new", newText), code)); return p;
  }
  function approvedRow(r) {
    var li = el("li"), where = el("div", "rp-where"), body = el("div"), b = el("p", "rp-basis");
    where.appendChild(link(r.sutta, r.seg, r.hl)); where.appendChild(bi("span", "rp-kind", TYPES[r.type]));
    body.appendChild(pairOf(r.wrong, r.right, "vi"));
    b.appendChild(bi("span", null, BASES[r.basis]));
    if (r.pali) { b.appendChild(document.createTextNode(": ")); b.appendChild(lang(el("span", null, r.pali), "pi")); }
    if (r.see) {
      b.appendChild(document.createTextNode(" · ")); b.appendChild(bi("span", null, ["Xem", "See"]));
      r.see.forEach(function (s, i) { var at = s.split(":"); b.appendChild(document.createTextNode(i ? ", " : " ")); b.appendChild(link(at[0], at[1], r.hl)); });
    }
    body.appendChild(b); li.appendChild(where); li.appendChild(body); return li;
  }
  function machineRow(r) {
    var li = el("li"), where = el("div", "rp-where"), body = el("div");
    where.appendChild(link(r[3], r[4], r[1]));
    where.appendChild(bi("span", "rp-kind", [r[2].toLocaleString("vi-VN") + " chỗ", r[2].toLocaleString("en-US") + (r[2] === 1 ? " place" : " places")]));
    body.appendChild(pairOf(r[0], r[1], "pi")); li.appendChild(where); li.appendChild(body); return li;
  }
  // Danh sách vẽ từng đợt, nút "Xem thêm" ở cuối
  function list(box, rows, draw) {
    var ul = el("ul", "rp-list"), more = bi("button", "rp-more", ["Xem thêm", "Show more"]), at = 0;
    more.type = "button"; box.textContent = "";
    function next() { rows.slice(at, at + PAGE).forEach(function (r) { ul.appendChild(draw(r)); }); at += PAGE; more.hidden = at >= rows.length; }
    more.addEventListener("click", next); box.appendChild(ul); box.appendChild(more); next();
  }
  function show(box, data) {
    box.textContent = "";
    var tabs = el("div", "rp-tabs"), note = el("div"), out = el("div"), views = [
      [["Đã duyệt", "Approved"], data.approved, approvedRow, data.approved.length ? null : ["Bộ này chưa có chỗ nào được duyệt.", "No approved corrections in this collection yet."]],
      [["Máy sửa", "Fixed by machine"], data.machine, machineRow, ["Mỗi cặp chữ một dòng, kèm số chỗ và liên kết tới chỗ đầu tiên. Lỗi bảng mã (Ð thay cho Đ) chỉ đếm tổng, không liệt kê.",
        "One line for each pair of words, with the number of places and a link to the first one. Encoding errors (Ð in place of Đ) are only counted, not listed."]]];
    views.forEach(function (v, i) {
      var b = bi("button", null, v[0]); b.type = "button";
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(tabs.children, function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        note.textContent = ""; if (v[3]) note.appendChild(bi("p", "rp-note", v[3]));
        list(out, v[1], v[2]);
      });
      tabs.appendChild(b); v.push(b);
    });
    box.appendChild(tabs); box.appendChild(note); box.appendChild(out);
    views[data.approved.length ? 0 : 1][4].click();
  }
  Array.prototype.forEach.call(document.querySelectorAll("details[data-group]"), function (d) {
    var box = d.querySelector("[data-list]"), state = "";
    d.addEventListener("toggle", function () {
      if (!d.open || state) return;
      state = "loading"; box.textContent = ""; box.appendChild(bi("p", "rp-note", ["Đang tải danh sách…", "Loading the list…"]));
      fetch("/dpt/report/" + d.getAttribute("data-group") + ".json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (data) { state = "done"; show(box, data); })
        .catch(function () { state = ""; box.textContent = ""; box.appendChild(bi("p", "rp-note", ["Chưa tải được danh sách. Xin đóng rồi mở lại mục này.", "The list could not be loaded. Please close and reopen this section."])); });
    });
  });
})();
