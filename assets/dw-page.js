/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   Trang tĩnh Hỏi đáp (tools/build_dw_pages.mjs): ô tìm câu hỏi, mở câu theo địa chỉ #…, tô chủ đề đang đọc.
   Không có JavaScript thì trang vẫn đọc đủ (ô tìm ẩn, cột chủ đề là liên kết thường). */
(function () {
  "use strict";
  function ready(f) { if (document.readyState !== "loading") f(); else document.addEventListener("DOMContentLoaded", f); }
  // Mã mục cũ trên trang Giới thiệu, Sampajañña đổi sang mã mới (Sư duyệt 12/12/2026), rồi cuộn tới đúng mục.
  var OLD_HASH = { "#ung-dung": "apps", "#lo-trinh": "roadmap", "#tai-ve": "download" };
  function renameHash() {
    var id = OLD_HASH[location.hash], el = id && document.getElementById(id);
    if (el) { history.replaceState(null, "", location.pathname + location.search + "#" + id); el.scrollIntoView(); }
  }
  window.addEventListener("hashchange", renameHash);
  ready(function () {
    renameHash();
    var box = document.querySelector(".dwp .search"), q = document.getElementById("dwq");
    var secs = [].slice.call(document.querySelectorAll(".dwp .sec"));
    var side = [].slice.call(document.querySelectorAll(".dwp .side a"));
    if (!secs.length) return;
    // mở đúng câu khi địa chỉ có #mã-câu
    function openHash() {
      var id = decodeURIComponent(location.hash.slice(1)), d = id && document.getElementById(id);
      if (d && d.tagName === "DETAILS") { d.open = true; }
    }
    openHash(); window.addEventListener("hashchange", openHash);
    // ô tìm: lọc theo câu hỏi và câu trả lời, không phân biệt dấu
    var fold = function (s) { return s.toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/[̀-ͯ]/g, ""); };
    var items = [].slice.call(document.querySelectorAll(".dwp .box details")).map(function (d) { return { d: d, t: fold(d.textContent) }; });
    if (box && q) {
      box.hidden = false;
      var empty = document.getElementById("dwempty");
      q.addEventListener("input", function () {
        var k = fold(q.value.trim()), shown = 0;
        items.forEach(function (it) { var hit = !k || it.t.indexOf(k) >= 0; it.d.hidden = !hit; it.d.open = !!k && hit; });
        secs.forEach(function (s) { var n = s.querySelectorAll("details:not([hidden])").length; s.hidden = !n; shown += n; });
        if (empty) empty.hidden = shown > 0;
      });
    }
    // tô chủ đề đang đọc trong cột trái
    if ("IntersectionObserver" in window && side.length) {
      var mark = function (id) { side.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + id); }); };
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) mark(e.target.id); });
      }, { rootMargin: "0px 0px -70% 0px" });
      secs.forEach(function (s) { io.observe(s); });
    }
  });
})();
