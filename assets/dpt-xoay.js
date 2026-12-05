/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE. */
/* Sư duyệt 05/12/2026: điện thoại cầm dọc có dòng nhắc xoay ngang (tắt được);
   xoay ngang (màn thấp) thì đầu trang ẩn khi cuộn xuống, hiện lại khi cuộn lên. */
(function () {
  var T = {
    vi: { h: "Xoay ngang điện thoại để xem đủ ba cột.", off: "Tắt dòng nhắc", i: "Cầm dọc thì ba cột xếp chồng. Xoay ngang thì ba cột đứng cạnh nhau. Nếu máy không xoay, hãy tắt khoá xoay màn hình. Bấm × thì tắt đến lần mở trang sau." },
    en: { h: "Turn your phone sideways to see all three columns.", off: "Hide this hint", i: "Held upright, the three columns are stacked. Sideways, they sit side by side. If the screen does not turn, switch off rotation lock. Press × to hide it until you next open the page." }
  };
  var st = document.createElement("style");
  st.textContent = ".xoay{display:none}" +
    "@media (max-width:640px) and (orientation:portrait) and (pointer:coarse){.xoay.hien{display:flex;position:fixed;z-index:40;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));box-shadow:0 6px 24px rgba(0,0,0,.35);flex-wrap:wrap;align-items:center;gap:8px;margin:0;padding:10px 12px;border:0;border-radius:10px;background:var(--brand);color:var(--bg);font:600 .95rem/1.4 var(--ui,system-ui,sans-serif)}}" +
    ".xoay>span{flex:1;min-width:0}.xoay button{flex:none;width:30px;height:30px;border-radius:50%;border:1px solid currentColor;background:transparent;color:inherit;font:600 .85rem var(--ui,system-ui,sans-serif);cursor:pointer;padding:0}" +
    ".xoay p{flex-basis:100%;margin:0;font-weight:400}.xoay p[hidden]{display:none}" +
    ".xoay svg{flex:none;width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;animation:xoay 2.6s ease-in-out infinite}" +
    "@keyframes xoay{0%,25%{transform:rotate(0)}55%,80%{transform:rotate(-90deg)}100%{transform:rotate(0)}}" +
    "@media (orientation:landscape) and (max-height:500px) and (pointer:coarse){header.top{transition:transform .2s}header.top.an{transform:translateY(-100%)}}";
  document.head.appendChild(st);

  // Tự nhận biết (Sư dặn 05/12/2026): hễ cầm dọc mà trang đang có khung ba cột thì thanh nhắc nổi ở cuối màn,
  // bất kể lúc nào (mới vào, cuộn tới, đổi hàng, xoay lại dọc). Bấm × chỉ tắt đến lần mở trang sau.
  var off = false, box = null;
  function make() {
    var t = T[document.documentElement.lang === "en" ? "en" : "vi"];
    function el(tag, txt) { var x = document.createElement(tag); if (txt) x.textContent = txt; return x; }
    box = el("div"); box.className = "xoay";
    var info = el("button", "i"), close = el("button", "×"), tip = el("p", t.i);
    info.type = close.type = "button"; info.title = t.i; info.setAttribute("aria-label", t.i); info.setAttribute("aria-expanded", "false");
    close.title = t.off; close.setAttribute("aria-label", t.off); tip.hidden = true;
    info.onclick = function () { tip.hidden = !tip.hidden; info.setAttribute("aria-expanded", String(!tip.hidden)); };
    close.onclick = function () { off = true; box.classList.remove("hien"); };
    var NS = "http://www.w3.org/2000/svg", ico = document.createElementNS(NS, "svg"), ph = document.createElementNS(NS, "path");
    ico.setAttribute("viewBox", "0 0 24 24"); ico.setAttribute("aria-hidden", "true");
    ph.setAttribute("d", "M9 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 18h2");
    ico.appendChild(ph);
    [ico, el("span", t.h), info, close, tip].forEach(function (x) { box.appendChild(x); });
    document.body.appendChild(box);
  }
  function look() {
    var all = document.querySelectorAll("main .cols, #task .tnv-3, #qtask .tnv-3"), on = false;
    for (var i = 0; i < all.length && !on; i++) {
      var r = all[i].getBoundingClientRect();
      on = r.height > 0;
    }
    if (on && !off && !box) make();
    if (box) box.classList.toggle("hien", on && !off);
  }
  var wait = 0;
  function soon() { if (!wait) wait = setTimeout(function () { wait = 0; look(); }, 120); }
  ["scroll", "resize", "orientationchange", "load"].forEach(function (n) { window.addEventListener(n, soon, { passive: true }); });
  var main = document.querySelector("main");
  if (main && window.MutationObserver) new MutationObserver(soon).observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "style", "class"] });
  look();

  var last = window.scrollY || 0;
  window.addEventListener("scroll", function () {
    var h = document.querySelector("header.top"), y = window.scrollY || 0;
    if (h && Math.abs(y - last) > 8) { h.classList.toggle("an", y > last && y > 80 && !h.querySelector('[aria-expanded="true"]')); last = y; }
  }, { passive: true });
})();
