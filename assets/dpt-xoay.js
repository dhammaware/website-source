/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE. */
/* Sư duyệt 05/12/2026: điện thoại cầm dọc có dòng nhắc xoay ngang (tắt được);
   xoay ngang (màn thấp) thì đầu trang ẩn khi cuộn xuống, hiện lại khi cuộn lên. */
(function () {
  var T = {
    vi: { h: "Xoay ngang điện thoại để xem đủ ba cột.", go: "Xem ngang", out: "Thoát xem ngang", short: "Thoát", no: "Trình duyệt này không cho trang tự xoay. Xin xoay máy, và tắt khoá xoay màn hình nếu cần.", off: "Tắt dòng nhắc", i: "Cầm dọc thì ba cột xếp chồng. Xoay ngang thì ba cột đứng cạnh nhau. Nút Xem ngang (nếu có) mở toàn màn hình và tự chuyển ngang; nút Thoát ở đầu trang đưa về như cũ (đầu trang đang ẩn thì vuốt xuống một chút). Không có nút mà máy không xoay thì tắt khoá xoay màn hình. Bấm × thì tắt đến lần mở trang sau." },
    en: { h: "Turn your phone sideways to see all three columns.", go: "View sideways", out: "Leave sideways view", short: "Exit", no: "This browser does not let the page turn itself. Please turn the phone, and switch off rotation lock if needed.", off: "Hide this hint", i: "Held upright, the three columns are stacked. Sideways, they sit side by side. The View sideways button, where shown, goes full screen and turns the page; Exit, at the top of the page, returns to normal (if the top bar is hidden, swipe down a little). Without it, switch off rotation lock if the screen does not turn. Press × to hide it until you next open the page." }
  };
  var st = document.createElement("style");
  st.textContent = ".xoay{display:none}" +
    "@media (max-width:640px) and (orientation:portrait) and (pointer:coarse){.xoay.hien{display:flex;position:fixed;z-index:40;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));box-shadow:0 6px 24px rgba(0,0,0,.35);flex-wrap:wrap;align-items:center;gap:6px;margin:0;padding:8px 8px 8px 10px;border:0;border-radius:10px;background:var(--brand);color:var(--bg);font:600 .82rem/1.35 var(--ui,system-ui,sans-serif)}}" +
    ".xoay>span{flex:1 1 90px;min-width:0}.xoay button{flex:none;width:28px;height:28px;border-radius:50%;border:1px solid currentColor;background:transparent;color:inherit;font:600 .85rem var(--ui,system-ui,sans-serif);cursor:pointer;padding:0}" +
    ".xoay p{flex-basis:100%;margin:0;font-weight:400}.xoay p[hidden]{display:none}" +
    ".xoay svg{flex:none;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;animation:xoay 2.6s ease-in-out infinite}" +
    "@media (max-width:340px){.xoay svg{display:none}}" +
    "@keyframes xoay{0%,25%{transform:rotate(0)}55%,80%{transform:rotate(-90deg)}100%{transform:rotate(0)}}" +
    "@media (orientation:landscape) and (max-height:500px) and (pointer:coarse){header.top{transition:transform .2s}header.top.an{transform:translateY(-100%)}}";
  st.textContent += ".xoay button.xn{width:auto;height:32px;padding:0 10px;white-space:nowrap;border-radius:8px;background:var(--bg);color:var(--ink);border:0;font:600 .82rem var(--ui,system-ui,sans-serif)}" +
    ".xthoat{flex:none;display:inline-flex;align-items:center;gap:5px;height:36px;padding:0 10px;border-radius:8px;border:1px solid var(--brand);background:transparent;color:var(--brand);font:600 .82rem var(--ui,system-ui,sans-serif);white-space:nowrap;cursor:pointer}" +
    ".xthoat svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}" +
    /* đầu trang có thêm nút Thoát: khít lại để nút bảng màu không bị đẩy ra ngoài */
    "@media (max-width:760px){.top-in.has-exit #user-nm,.top-in.has-exit .homebtn [data-t]{display:none}}" +
    ".top-in.has-exit{gap:8px;padding-left:10px;padding-right:10px}.top-in.has-exit .langs-switch .full{display:none}.top-in.has-exit .langs-switch .short{display:inline}" +
    ":root:fullscreen{background:var(--bg)}";
  document.head.appendChild(st);
  // Xem ngang bằng một lần chạm (Sư duyệt 05/12/2026): toàn màn hình rồi khoá hướng ngang. Chỉ hiện nút ở máy có cả hai khả năng.
  var root = document.documentElement, so = window.screen && window.screen.orientation;
  var canTurn = !!(root.requestFullscreen && document.exitFullscreen && so && so.lock), mine = false, exit = null;
  function leave() { if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); }
  // Nút thoát nằm TRONG đầu trang (không nổi đè lên thẻ trả lời, Sư gửi ảnh máy thật 13/12/2026); đầu trang ẩn khi cuộn xuống,
  // vuốt xuống một chút là hiện lại, nút Quay lại của máy cũng thoát được.
  function exitButton() {
    var t = T[uiLang()];
    var b = document.createElement("button"), NS = "http://www.w3.org/2000/svg", ico = document.createElementNS(NS, "svg"), ph = document.createElementNS(NS, "path");
    b.type = "button"; b.className = "xthoat"; b.title = t.out; b.setAttribute("aria-label", t.out); b.onclick = leave;
    ico.setAttribute("viewBox", "0 0 24 24"); ico.setAttribute("aria-hidden", "true");
    ph.setAttribute("d", "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"); ico.appendChild(ph);
    b.append(ico, document.createTextNode(t.short));
    var head = document.querySelector("header.top"), row = head && head.querySelector(".top-in");
    if (!row) { document.body.prepend(b); return b; }
    row.classList.add("has-exit");
    row.insertBefore(b, row.querySelector(":scope > #lang, :scope > .langs-switch"));
    head.classList.remove("an");
    return b;
  }
  function turn(t, fail) {
    root.requestFullscreen({ navigationUI: "hide" }).then(function () {
      mine = true;
      return so.lock("landscape").then(function () {
        if (exit || !document.fullscreenElement) return;
        exit = exitButton();
      });
    }).catch(function () { leave(); fail(); });
  }
  document.addEventListener("fullscreenchange", function () {
    if (document.fullscreenElement || !mine) return;
    mine = false;
    try { so.unlock(); } catch (e) {}
    if (exit) { if (exit.parentNode.classList) exit.parentNode.classList.remove("has-exit"); exit.remove(); exit = null; }
  });

  // Tự nhận biết (Sư dặn 05/12/2026): hễ cầm dọc mà trang đang có khung ba cột thì thanh nhắc nổi ở cuối màn,
  // bất kể lúc nào (mới vào, cuộn tới, đổi hàng, xoay lại dọc). Bấm × chỉ tắt đến lần mở trang sau.
  var off = false, box = null;
  // Thanh nổi che cuối trang: chừa lề dưới đúng bằng chiều cao thanh để cuộn qua được (ẩn thì bỏ).
  function fit() { var h = box ? box.offsetHeight : 0; document.body.style.paddingBottom = h ? h + 20 + "px" : ""; }
  // Trang kinh giữ lang="vi" cả khi đọc bản Anh nên xét data-ui trước
  function uiLang() { return (root.getAttribute("data-ui") || root.lang) === "en" ? "en" : "vi"; }
  // Đổi ngôn ngữ thì dựng lại thanh nhắc
  document.addEventListener("dw-ui", function () { if (box) { box.remove(); box = null; look(); } });
  function make() {
    var t = T[uiLang()];
    function el(tag, txt) { var x = document.createElement(tag); if (txt) x.textContent = txt; return x; }
    box = el("div"); box.className = "xoay";
    var info = el("button", "i"), close = el("button", "×"), tip = el("p", t.i);
    info.type = close.type = "button"; info.className = "xoay-i"; info.setAttribute("aria-label", t.i); info.setAttribute("aria-expanded", "false");
    close.title = t.off; close.setAttribute("aria-label", t.off); tip.hidden = true;
    (window.infoTips = window.infoTips || []).push([".xoay-i", function () { return T[uiLang()].i; }]);   // hộp nổi: assets/info-tip.js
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
