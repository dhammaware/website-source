/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE. */
/* Sư duyệt 05/12/2026: điện thoại cầm dọc có dòng nhắc xoay ngang (tắt được);
   xoay ngang (màn thấp) thì đầu trang ẩn khi cuộn xuống, hiện lại khi cuộn lên. */
(function () {
  var T = {
    vi: { h: "Xoay ngang điện thoại để xem đủ ba cột.", off: "Tắt dòng nhắc", i: "Cầm dọc thì ba cột xếp chồng. Xoay ngang thì ba cột đứng cạnh nhau. Nếu máy không xoay, hãy tắt khoá xoay màn hình. Bấm × thì máy này không nhắc nữa." },
    en: { h: "Turn your phone sideways to see all three columns.", off: "Hide this hint", i: "Held upright, the three columns are stacked. Sideways, they sit side by side. If the screen does not turn, switch off rotation lock. Press × and this device will not show the hint again." }
  };
  var st = document.createElement("style");
  st.textContent = ".xoay{display:none}" +
    "@media (max-width:640px) and (orientation:portrait) and (pointer:coarse){.xoay{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 12px;padding:6px 10px;border:1px solid var(--line);border-radius:8px;background:var(--soft);color:var(--ink);font:400 .86rem/1.45 var(--ui,system-ui,sans-serif)}}" +
    ".xoay>span{flex:1;min-width:0}.xoay button{flex:none;width:30px;height:30px;border-radius:50%;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:600 .85rem var(--ui,system-ui,sans-serif);cursor:pointer;padding:0}" +
    ".xoay p{flex-basis:100%;margin:0;color:var(--muted)}.xoay p[hidden]{display:none}" +
    "@media (orientation:landscape) and (max-height:500px) and (pointer:coarse){header.top{transition:transform .2s}header.top.an{transform:translateY(-100%)}}";
  document.head.appendChild(st);

  var off = false;
  try { off = localStorage.getItem("dpt-xoay") === "off"; } catch (e) {}
  function hint(before) {
    if (off || document.querySelector(".xoay")) return;
    var t = T[document.documentElement.lang === "en" ? "en" : "vi"];
    function el(tag, txt) { var x = document.createElement(tag); if (txt) x.textContent = txt; return x; }
    var box = el("div"); box.className = "xoay";
    var info = el("button", "i"), close = el("button", "×"), tip = el("p", t.i);
    info.type = close.type = "button"; info.title = t.i; info.setAttribute("aria-label", t.i); info.setAttribute("aria-expanded", "false");
    close.title = t.off; close.setAttribute("aria-label", t.off); tip.hidden = true;
    info.onclick = function () { tip.hidden = !tip.hidden; info.setAttribute("aria-expanded", String(!tip.hidden)); };
    close.onclick = function () { off = true; box.remove(); try { localStorage.setItem("dpt-xoay", "off"); } catch (e) {} };
    [el("span", t.h), info, close, tip].forEach(function (x) { box.appendChild(x); });
    before.parentNode.insertBefore(box, before);
  }
  function look() {
    var c = document.querySelector("main .cols, #task .tnv-3, #qtask .tnv-3");
    if (c) hint(c);
  }
  look();
  var main = document.querySelector("main");
  if (main && window.MutationObserver) new MutationObserver(look).observe(main, { childList: true, subtree: true });

  var last = window.scrollY || 0;
  window.addEventListener("scroll", function () {
    var h = document.querySelector("header.top"), y = window.scrollY || 0;
    if (h && Math.abs(y - last) > 8) { h.classList.toggle("an", y > last && y > 80 && !h.querySelector('[aria-expanded="true"]')); last = y; }
  }, { passive: true });
})();
