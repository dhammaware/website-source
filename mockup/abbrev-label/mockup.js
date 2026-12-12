/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   Mẫu nhãn "Có lược văn": chạy sau dpt.js, chỉ thêm phần tử mới cạnh nhãn trạng thái; không đổi chữ nhãn cũ,
   không đổi HTML tĩnh của trang kinh (tools/dpt_tasks.py đọc HTML tĩnh ấy). */
(function () {
  var MARK = [/…|\.{3,}/, /(^|[^\p{L}])pe(?![\p{L}])/u, /[Nn]hư (ở )?trên/];
  var TEXT = {
    vi: { label: "Có lược văn", help: "Giải thích nhãn Có lược văn",
          tip: "Đoạn này có chỗ lược bớt (dấu …, chữ pe, “như trên”), nên hai cột có thể dài ngắn khác nhau. Nhãn chỉ để biết, không có nghĩa là ghép sai." },
    en: { label: "Abbreviated text", help: "About the Abbreviated text label",
          tip: "Part of this passage is abbreviated (…, pe, “as above”), so the two columns may differ in length. The label is for information only; it does not mean the pairing is wrong." }
  };
  function raw(p) {
    var c = p.cloneNode(true), n = c.querySelector(".n");
    if (n) n.remove();
    return c.textContent.normalize("NFC");
  }
  function has(t) { return MARK.some(function (r) { return r.test(t); }); }
  var tags = [];
  document.querySelectorAll(".cols > .para.pali").forEach(function (pi) {
    var vi = pi.nextElementSibling, c3 = vi.nextElementSibling;
    if (!has(raw(pi)) && !has(raw(vi))) return;
    var tag = document.createElement("span"), lab = document.createElement("span"),
        i = document.createElement("span"), tip = document.createElement("span");
    tag.className = "abbr-tag"; lab.className = "abbr-label";
    i.className = "dpt-i"; i.tabIndex = 0; i.setAttribute("role", "button"); i.textContent = "i";
    tip.className = "dpt-tip"; i.appendChild(tip);
    tag.appendChild(lab); tag.appendChild(i);
    c3.querySelector(".ph").insertAdjacentElement("afterend", tag);
    tags.push([lab, i, tip]);
  });
  function paint() {
    var t = TEXT[document.documentElement.getAttribute("data-ui") === "en" ? "en" : "vi"];
    tags.forEach(function (x) { x[0].textContent = t.label; x[1].setAttribute("aria-label", t.help); x[2].textContent = t.tip; });
  }
  paint();
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-ui"] });
})();
