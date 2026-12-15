/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
   Sao lưu danh sách từ riêng của DhammaSadda (Đợt 2, bước S2d): xuất và nhập tệp (.json), kèm sao chép và dán nội dung
   cho trình duyệt trong ứng dụng khác (ví dụ Zalo) không tải được tệp. Mọi việc diễn ra trên máy người đọc; không gọi mạng,
   không gửi gì đi. Việc kiểm dữ liệu nhập nằm ở assets/sadda-saved.js (importMerge); mọi thông báo đưa vào trang bằng textContent. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.dwSaddaBackup = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Thông báo kết quả nhập từ kết quả của store.importMerge (ok hoặc lý do lỗi)
  function importMessage(r, s) {
    if (r && r.ok) return { text: s.ok.replace("{added}", r.added).replace("{existing}", r.existing).replace("{skipped}", r.skipped), error: false };
    return { text: r && r.reason === "size" ? s.err_size : s.err_format, error: true };
  }

  function mount(doc, panel, store, win) {
    var s;
    try { s = JSON.parse(panel.getAttribute("data-i18n") || "{}"); } catch (e) { return; }
    var MAX_BYTES = 256 * 1024;

    function el(tag, cls, text) {
      var n = doc.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    }
    function info(text) {
      var w = el("span", "sd-i"), b = el("span", "sd-b", "i"), t = el("span", "sd-tip", text);
      b.tabIndex = 0; b.setAttribute("role", "button"); b.setAttribute("aria-label", s.tip_label);
      t.setAttribute("role", "tooltip");
      w.appendChild(b); w.appendChild(t); return w;
    }
    // Nút và (i) của nó luôn đi cùng nhau trên một hàng, kể cả ở màn hình hẹp
    function grp(b, tip) { var g = el("span", "sl-grp"); g.appendChild(b); g.appendChild(info(tip)); return g; }
    function btn(label) { var b = el("button", "sl-btn", label); b.type = "button"; return b; }

    var h = el("h2", null, s.title + " "); h.id = "bk-h"; h.appendChild(info(s.tip));
    panel.appendChild(h);

    // Thông báo chung của hộp (role=status khi thành công, role=alert khi lỗi)
    var msg = el("p", "sl-msg"); msg.hidden = true;
    function say(text, error) {
      msg.textContent = text; msg.hidden = false;
      msg.className = "sl-msg" + (error ? " err" : "");
      msg.setAttribute("role", error ? "alert" : "status");
    }

    // ---- Xuất ----
    var bx = el("div", "sl-box"); bx.appendChild(el("h3", null, s.export_h));
    var r1 = el("div", "sl-row");
    var bExport = btn(s.export); r1.appendChild(grp(bExport, s.tip_export));
    var bCopy = btn(s.copy); r1.appendChild(grp(bCopy, s.tip_copy));
    bx.appendChild(r1);
    var manual = el("textarea", "sl-ta"); manual.readOnly = true; manual.rows = 5; manual.hidden = true; manual.setAttribute("aria-label", s.copy);
    bx.appendChild(manual);
    panel.appendChild(bx);

    bExport.addEventListener("click", function () {
      try {
        var blob = new win.Blob([store.exportJson()], { type: "application/json" });
        var url = win.URL.createObjectURL(blob);
        var a = doc.createElement("a");
        a.href = url; a.download = s.file; doc.body.appendChild(a); a.click(); doc.body.removeChild(a);
        win.setTimeout(function () { win.URL.revokeObjectURL(url); }, 1000);
        say(s.done_export, false);
      } catch (e) { say(s.copy_manual, false); showManual(); }
    });
    function showManual() {
      manual.value = store.exportJson(); manual.hidden = false; manual.focus(); manual.select();
    }
    bCopy.addEventListener("click", function () {
      var text = store.exportJson();
      var nav = win.navigator;
      if (nav && nav.clipboard && nav.clipboard.writeText) {
        nav.clipboard.writeText(text).then(function () { manual.hidden = true; say(s.done_copy, false); },
          function () { say(s.copy_manual, false); showManual(); });
      } else { say(s.copy_manual, false); showManual(); }
    });

    // ---- Nhập ----
    var bi = el("div", "sl-box"); bi.appendChild(el("h3", null, s.import_h));
    var r2 = el("div", "sl-row");
    var pick = btn(s.choose), file = doc.createElement("input");
    file.type = "file"; file.accept = ".json,application/json"; file.hidden = true;
    r2.appendChild(grp(pick, s.tip_import)); r2.appendChild(file);
    bi.appendChild(r2);
    var lab = el("label", "sl-lbl", s.paste_label); lab.setAttribute("for", "bk-paste"); lab.appendChild(info(s.tip_paste));
    var ta = el("textarea", "sl-ta"); ta.id = "bk-paste"; ta.rows = 4; ta.spellcheck = false; ta.setAttribute("autocomplete", "off");
    var r3 = el("div", "sl-row"); var bPaste = btn(s.paste_btn); r3.appendChild(bPaste);
    bi.appendChild(lab); bi.appendChild(ta); bi.appendChild(r3);
    panel.appendChild(bi);
    panel.appendChild(msg);

    function report(r) { var m = importMessage(r, s); say(m.text, m.error); }
    pick.addEventListener("click", function () { file.click(); });
    file.addEventListener("change", function () {
      var f = file.files && file.files[0];
      if (!f) return;
      // Quá giới hạn thì không đọc
      if (f.size > MAX_BYTES) { report({ ok: false, reason: "size" }); file.value = ""; return; }
      var done = function (text) { report(store.importMerge(text)); file.value = ""; };
      var fail = function () { say(s.err_read, true); file.value = ""; };
      if (f.text) f.text().then(done, fail);
      else { var fr = new win.FileReader(); fr.onload = function () { done(String(fr.result)); }; fr.onerror = fail; fr.readAsText(f); }
    });
    bPaste.addEventListener("click", function () {
      var t = ta.value;
      if (!t.trim()) { say(s.err_empty, true); return; }
      var r = store.importMerge(t);
      if (r.ok) ta.value = "";
      report(r);
    });

    panel.hidden = false;
  }

  var api = { importMessage: importMessage, mount: mount };
  if (typeof document !== "undefined" && typeof window !== "undefined") {
    var go = function () {
      var panel = document.getElementById("saved-backup");
      var core = window.dwSaddaSaved;
      if (!panel || !core || !core.store) return;
      mount(document, panel, core.store, window);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  }
  return api;
});
