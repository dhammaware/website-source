/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
   Danh sách từ riêng của DhammaSadda (Đợt 2, bước S2a): lõi lưu cục bộ và nút "Lưu từ này".
   Dữ liệu chỉ nằm trong localStorage của trình duyệt, khoá "dw_sadda_saved_v1", dạng
   {"v":1,"items":{"<id>":"review"|"known"}}. Không lưu ngày giờ, không đếm lần xem, không gọi mạng.
   Trình duyệt chặn lưu (chế độ riêng tư, v.v.): vẫn dùng tạm trong phiên đang mở, kèm một dòng báo nhẹ. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.dwSaddaSaved = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var KEY = "dw_sadda_saved_v1";
  var STATES = { review: 1, known: 1 };
  // Mã mục từ chỉ gồm chữ thường, số và gạch nối; chặn mọi mã lạ (kể cả "__proto__") khi đọc dữ liệu từ ngoài vào
  var ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
  var MAX_ITEMS = 2000;
  // Giới hạn tệp sao lưu (S2d): quá lớn thì từ chối ngay, không đọc
  var MAX_BYTES = 256 * 1024;
  var APP = "dhammasadda";

  // Đọc và kiểm chặt chuỗi JSON đã lưu; hỏng thì coi như danh sách trống, không ném lỗi
  function parse(raw) {
    var out = {};
    if (typeof raw !== "string" || raw.length > 200000) return out;
    var data;
    try { data = JSON.parse(raw); } catch (e) { return out; }
    if (!data || typeof data !== "object" || data.v !== 1) return out;
    var items = data.items;
    if (!items || typeof items !== "object" || Array.isArray(items)) return out;
    var n = 0;
    Object.keys(items).forEach(function (id) {
      if (n >= MAX_ITEMS || !ID_RE.test(id)) return;
      var s = items[id];
      if (typeof s !== "string" || !Object.prototype.hasOwnProperty.call(STATES, s)) return;
      out[id] = s; n++;
    });
    return out;
  }

  // Kiểm tệp sao lưu do người dùng đưa vào: {"app":"dhammasadda","v":1,"items":{...}}.
  // Trả {ok:false, reason:"size"|"format"} hoặc {ok:true, items:{id:state}, skipped:n}; mục sai mã hoặc sai trạng thái chỉ bị bỏ qua.
  function parseBackup(text) {
    if (typeof text !== "string" || text.length > MAX_BYTES) return { ok: false, reason: "size" };
    var data;
    try { data = JSON.parse(text); } catch (e) { return { ok: false, reason: "format" }; }
    if (!data || typeof data !== "object" || Array.isArray(data) || data.app !== APP || data.v !== 1) return { ok: false, reason: "format" };
    var items = data.items;
    if (!items || typeof items !== "object" || Array.isArray(items)) return { ok: false, reason: "format" };
    var keys = Object.keys(items);
    if (keys.length > MAX_ITEMS) return { ok: false, reason: "size" };
    var out = {}, skipped = 0;
    keys.forEach(function (id) {
      var st = items[id];
      if (ID_RE.test(id) && typeof st === "string" && Object.prototype.hasOwnProperty.call(STATES, st)) out[id] = st; else skipped++;
    });
    return { ok: true, items: out, skipped: skipped };
  }

  // storage: đối tượng giống localStorage (getItem, setItem), hoặc null khi trình duyệt không cho dùng
  function createStore(getStorage) {
    var items = {};
    var blocked = false;
    var listeners = [];

    function storage() {
      try { return getStorage(); } catch (e) { return null; }
    }
    function load() {
      var st = storage(), raw = null;
      if (!st) { blocked = true; return; }
      try { raw = st.getItem(KEY); } catch (e) { blocked = true; return; }
      items = parse(raw);
    }
    function save() {
      var st = storage();
      if (!st) { blocked = true; return false; }
      try { st.setItem(KEY, JSON.stringify({ v: 1, items: items })); return true; }
      catch (e) { blocked = true; return false; }
    }
    function emit() {
      listeners.slice().forEach(function (fn) { try { fn(); } catch (e) { /* một người nghe lỗi không làm hỏng người khác */ } });
    }
    function validId(id) { return typeof id === "string" && ID_RE.test(id); }

    load();

    return {
      key: KEY,
      isBlocked: function () { return blocked; },
      state: function (id) { return validId(id) && Object.prototype.hasOwnProperty.call(items, id) ? items[id] : null; },
      has: function (id) { return this.state(id) !== null; },
      // Từ mới lưu mặc định "Cần xem lại"; từ đã có thì giữ nguyên trạng thái
      save: function (id) {
        if (!validId(id)) return false;
        if (!Object.prototype.hasOwnProperty.call(items, id)) {
          if (Object.keys(items).length >= MAX_ITEMS) return false;
          items[id] = "review";
        }
        save(); emit(); return true;
      },
      setState: function (id, s) {
        if (!validId(id) || !Object.prototype.hasOwnProperty.call(STATES, s)) return false;
        if (!Object.prototype.hasOwnProperty.call(items, id)) return false;
        items[id] = s; save(); emit(); return true;
      },
      remove: function (id) {
        if (!validId(id) || !Object.prototype.hasOwnProperty.call(items, id)) return false;
        delete items[id]; save(); emit(); return true;
      },
      toggle: function (id) { return this.has(id) ? (this.remove(id), false) : this.save(id); },
      all: function () { var c = {}; Object.keys(items).forEach(function (k) { c[k] = items[k]; }); return c; },
      subscribe: function (fn) { listeners.push(fn); },
      // Nội dung sao lưu (S2d): chỉ mã và trạng thái, không ngày giờ
      exportJson: function () { return JSON.stringify({ app: APP, v: 1, items: items }, null, 1); },
      // Nhập luôn là gộp: từ đã có giữ nguyên trạng thái, không ghi đè; từ mới nhận trạng thái trong tệp
      importMerge: function (text) {
        var r = parseBackup(text);
        if (!r.ok) return r;
        var added = 0, existing = 0, skipped = r.skipped, changed = false;
        Object.keys(r.items).forEach(function (id) {
          if (Object.prototype.hasOwnProperty.call(items, id)) { existing++; return; }
          if (Object.keys(items).length >= MAX_ITEMS) { skipped++; return; }
          items[id] = r.items[id]; added++; changed = true;
        });
        if (changed) { save(); emit(); }
        return { ok: true, added: added, existing: existing, skipped: skipped };
      },
      // Thẻ tab khác đổi danh sách thì nạp lại và báo cho giao diện (đồng bộ qua sự kiện storage)
      onStorageEvent: function (e) {
        if (!e || (e.key !== null && e.key !== KEY)) return;
        // Bản đã nạp lại; không ghi ngược để tránh vòng lặp giữa các thẻ
        var st = storage(), raw = null;
        try { raw = st ? st.getItem(KEY) : null; } catch (err) { raw = null; }
        items = parse(raw); emit();
      }
    };
  }

  // Giao diện: gắn mọi khối .sv[data-sv] trong trang. Chữ lấy từ thuộc tính data-* do tools/build_sadda.py dựng sẵn (Việt hoặc Anh)
  function bind(doc, store) {
    var blocks = doc.querySelectorAll(".sv[data-sv]");
    if (!blocks.length) return;
    function refresh() {
      Array.prototype.forEach.call(blocks, function (b) {
        var id = b.getAttribute("data-sv"), on = store.has(id);
        var btn = b.querySelector(".sv-btn"), lbl = b.querySelector(".sv-lbl");
        var link = b.querySelector(".sv-list"), tip = b.querySelector(".sd-tip"), msg = b.querySelector(".sv-msg");
        if (btn) { btn.setAttribute("aria-pressed", on ? "true" : "false"); btn.classList.toggle("on", on); }
        if (lbl) lbl.textContent = b.getAttribute(on ? "data-t-on" : "data-t-off") || lbl.textContent;
        if (link) link.hidden = !on;
        if (tip) {
          var t = b.getAttribute(on ? "data-tip-on" : "data-tip-off");
          if (t) tip.textContent = t;
        }
        if (msg) msg.hidden = !store.isBlocked();
      });
    }
    Array.prototype.forEach.call(blocks, function (b) {
      var btn = b.querySelector(".sv-btn");
      if (!btn) return;
      btn.addEventListener("click", function () { store.toggle(b.getAttribute("data-sv")); });
    });
    store.subscribe(refresh);
    refresh();
  }

  function init() {
    var store = createStore(function () { return window.localStorage; });
    window.addEventListener("storage", function (e) { store.onStorageEvent(e); });
    bind(document, store);
    return store;
  }

  var api = { KEY: KEY, MAX_BYTES: MAX_BYTES, parse: parse, parseBackup: parseBackup, createStore: createStore, bind: bind };
  if (typeof document !== "undefined" && typeof window !== "undefined") {
    var go = function () { api.store = init(); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  }
  return api;
});
