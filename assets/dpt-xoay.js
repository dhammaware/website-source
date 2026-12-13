/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE. */
/* Sư duyệt 05/12/2026: điện thoại cầm dọc có dòng nhắc xoay ngang (tắt được);
   xoay ngang (màn thấp) thì đầu trang ẩn khi cuộn xuống, hiện lại khi cuộn lên. */
(function () {
  var T = {
    vi: { h: "Xoay ngang điện thoại để xem đủ ba cột.", go: "Xem ngang", out: "Thoát xem ngang", no: "Trình duyệt này không cho trang tự xoay. Xin xoay máy, và tắt khoá xoay màn hình nếu cần.", off: "Tắt dòng nhắc", i: "Cầm dọc thì ba cột xếp chồng. Xoay ngang thì ba cột đứng cạnh nhau. Nút Xem ngang (nếu có) mở toàn màn hình và tự chuyển ngang; bấm Thoát để về như cũ. Không có nút mà máy không xoay thì tắt khoá xoay màn hình. Bấm × thì tắt đến lần mở trang sau." },
    en: { h: "Turn your phone sideways to see all three columns.", go: "View sideways", out: "Leave sideways view", no: "This browser does not let the page turn itself. Please turn the phone, and switch off rotation lock if needed.", off: "Hide this hint", i: "Held upright, the three columns are stacked. Sideways, they sit side by side. The View sideways button, where shown, goes full screen and turns the page; Leave returns to normal. Without it, switch off rotation lock if the screen does not turn. Press × to hide it until you next open the page." }
  };
  var st = document.createElement("style");
  st.textContent = ".xoay{display:none}" +
    "@media (max-width:640px) and (orientation:portrait) and (pointer:coarse){.xoay.hien{display:flex;position:fixed;z-index:40;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));box-shadow:0 6px 24px rgba(0,0,0,.35);flex-wrap:wrap;align-items:center;gap:6px;margin:0;padding:8px 8px 8px 10px;border:0;border-radius:10px;background:var(--brand);color:var(--bg);font:600 .82rem/1.35 var(--ui,system-ui,sans-serif)}}" +
    ".xoay>span{flex:1 1 130px;min-width:0}.xoay button{flex:none;width:28px;height:28px;border-radius:50%;border:1px solid currentColor;background:transparent;color:inherit;font:600 .85rem var(--ui,system-ui,sans-serif);cursor:pointer;padding:0}" +
    ".xoay p{flex-basis:100%;margin:0;font-weight:400}.xoay p[hidden]{display:none}" +
    ".xoay svg{flex:none;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;animation:xoay 2.6s ease-in-out infinite}" +
    "@keyframes xoay{0%,25%{transform:rotate(0)}55%,80%{transform:rotate(-90deg)}100%{transform:rotate(0)}}" +
    "@media (orientation:landscape) and (max-height:500px) and (pointer:coarse){header.top{transition:transform .2s}header.top.an{transform:translateY(-100%)}}";
  st.textContent += ".xoay button.xn{width:auto;height:32px;padding:0 10px;white-space:nowrap;border-radius:8px;background:var(--bg);color:var(--ink);border:0;font:600 .82rem var(--ui,system-ui,sans-serif)}" +
    ".xthoat{position:fixed;z-index:41;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));min-height:40px;padding:0 14px;border-radius:999px;border:0;background:var(--brand);color:var(--bg);font:600 .88rem var(--ui,system-ui,sans-serif);box-shadow:0 4px 16px rgba(0,0,0,.35);cursor:pointer}" +
    ":root:fullscreen{background:var(--bg)}";
  document.head.appendChild(st);
  // Xem ngang bằng một lần chạm (Sư duyệt 05/12/2026): toàn màn hình rồi khoá hướng ngang. Chỉ hiện nút ở máy có cả hai khả năng.
  var root = document.documentElement, so = window.screen && window.screen.orientation;
  var canTurn = !!(root.requestFullscreen && document.exitFullscreen && so && so.lock), mine = false, exit = null;
  function leave() { if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); }
  function turn(t, fail) {
    root.requestFullscreen({ navigationUI: "hide" }).then(function () {
      mine = true;
      return so.lock("landscape").then(function () {
        if (exit || !document.fullscreenElement) return;
        exit = document.createElement("button"); exit.type = "button"; exit.className = "xthoat"; exit.textContent = t.out; exit.onclick = leave;
        document.body.appendChild(exit);
      });
    }).catch(function () { leave(); fail(); });
  }
  document.addEventListener("fullscreenchange", function () {
    if (document.fullscreenElement || !mine) return;
    mine = false;
    try { so.unlock(); } catch (e) {}
    if (exit) { exit.remove(); exit = null; }
  });

  // Tự nhận biết (Sư dặn 05/12/2026): hễ cầm dọc mà trang đang có khung ba cột thì thanh nhắc nổi ở cuối màn,
  // bất kể lúc nào (mới vào, cuộn tới, đổi hàng, xoay lại dọc). Bấm × chỉ tắt đến lần mở trang sau.
  var off = false, box = null;
  // Thanh nổi che cuối trang: chừa lề dưới đúng bằng chiều cao thanh để cuộn qua được (ẩn thì bỏ).
  function fit() { var h = box ? box.offsetHeight : 0; document.body.style.paddingBottom = h ? h + 20 + "px" : ""; }
  function make() {
    var t = T[document.documentElement.lang === "en" ? "en" : "vi"];
    function el(tag, txt) { var x = document.createElement(tag); if (txt) x.textContent = txt; return x; }
    box = el("div"); box.className = "xoay";
    var info = el("button", "i"), close = el("button", "×"), tip = el("p", t.i);
    info.type = close.type = "button"; info.title = t.i; info.setAttribute("aria-label", t.i); info.setAttribute("aria-expanded", "false");
    close.title = t.off; close.setAttribute("aria-label", t.off); tip.hidden = true;
    info.onclick = function () { tip.hidden = !tip.hidden; info.setAttribute("aria-expanded", String(!tip.hidden)); fit(); };
    close.onclick = function () { off = true; box.classList.remove("hien"); fit(); };
    var NS = "http://www.w3.org/2000/svg", ico = document.createElementNS(NS, "svg"), ph = document.createElementNS(NS, "path");
    ico.setAttribute("viewBox", "0 0 24 24"); ico.setAttribute("aria-hidden", "true");
    ph.setAttribute("d", "M9 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 18h2");
    ico.appendChild(ph);
    var parts = [ico, el("span", t.h), info, close, tip];
    if (canTurn) {
      var go = el("button", t.go); go.type = "button"; go.className = "xn";
      go.onclick = function () { turn(t, function () { tip.textContent = t.no; tip.hidden = false; go.remove(); fit(); }); };
      parts.splice(2, 0, go);
    }
    parts.forEach(function (x) { box.appendChild(x); });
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
    fit();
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
