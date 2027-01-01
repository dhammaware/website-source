// SPDX-FileCopyrightText: 2027 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Mốc An cư: lấy ngày trong bảng rồi chồng lên ngày người dùng tự chỉnh. Không tính theo trăng.
(function (root) {
  "use strict";
  var KEYS = ["enter1", "pavarana1", "enter2", "pavarana2"];
  function toDay(iso) { return Date.parse(iso + "T00:00:00Z") / 864e5; }
  function toIso(day) { return new Date(day * 864e5).toISOString().slice(0, 10); }
  function valid(iso, year) {
    return typeof iso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(iso) && iso.slice(0, 4) === String(year) && toIso(toDay(iso)) === iso;
  }
  // Ngày sai dạng, sai năm, hoặc Tự tứ không sau ngày nhập Hạ thì bỏ, dùng lại ngày trong bảng
  function merge(base, own, year) {
    var out = {}, changed = {};
    KEYS.forEach(function (k) {
      var v = own && own[k];
      out[k] = valid(v, year) ? v : base[k];
    });
    [["enter1", "pavarana1"], ["enter2", "pavarana2"]].forEach(function (pair) {
      if (out[pair[1]] <= out[pair[0]]) { out[pair[0]] = base[pair[0]]; out[pair[1]] = base[pair[1]]; }
    });
    KEYS.forEach(function (k) { if (out[k] !== base[k]) changed[k] = true; });
    // Mùa Kaṭhina bắt đầu hôm sau Tự tứ Hạ trước, dài đúng như trong bảng
    out.kathinaStart = toIso(toDay(out.pavarana1) + 1);
    out.kathinaEnd = toIso(toDay(out.pavarana1) + toDay(base.kathinaEnd) - toDay(base.pavarana1));
    return { dates: out, changed: changed };
  }
  var api = { KEYS: KEYS, merge: merge, toDay: toDay, toIso: toIso };
  if (typeof module === "object" && module.exports) module.exports = api; else root.vassa = api;
})(this);
