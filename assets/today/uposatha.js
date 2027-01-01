// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Đọc bảng ngày Bố-tát đã đối chiếu (uposatha-days.json). Ngoài khoảng bảng có thì trả null, không đoán theo trăng.
(function (root) {
  "use strict";
  function toDay(iso) { return Date.parse(iso + "T00:00:00Z") / 864e5; }
  function toIso(day) { return new Date(day * 864e5).toISOString().slice(0, 10); }

  function describe(table, name, iso) {
    if (iso < table.from || iso > table.until) return null;
    var calendar = table.calendars[name], today = toDay(iso), last = null, next = [], i;
    calendar.days.forEach(function (e) {
      if (e[0] <= iso) last = e;
      if (e[0] >= iso) next.push({ date: e[0], phase: e[1], day: e[2], inDays: toDay(e[0]) - today });
    });
    var year = null;
    calendar.yearBE.forEach(function (b) { if (b[0] <= iso) year = b[1]; });
    var past = last ? today - toDay(last[0]) : 0, now = null;
    if (last && !past) now = { phase: last[1], day: last[2] };
    else if (last) {
      // Âm lịch Việt đếm 1 đến 30; các nước kia đếm hai nửa tháng, mỗi nửa từ 1 đến 14 hoặc 15
      if (last[1] === "new") now = { phase: "waxing", day: past };
      else if (last[1] === "full") now = { phase: "waning", day: name === "vietnam" ? 15 + past : past };
      else now = { phase: last[1], day: last[2] + past };
    }
    return { yearBE: year, now: now, next: next };
  }

  var PALI = { hemanta: "Hemanta", gimhana: "Gimhāna", vassana: "Vassāna" };
  // Kỳ tụng giới trong mùa: kỳ đang kể là kỳ hôm nay hoặc sắp tới; danh sách từng mùa nằm sẵn trong bảng
  function season(table, name, iso) {
    if (iso < table.from || iso > table.until) return null;
    var list = table.calendars[name].seasons, i, k, days;
    for (i = 0; i < list.length; i++) {
      days = list[i][1];
      if (days[days.length - 1] < iso) continue;
      for (k = 0; days[k] < iso; k++);
      return { id: list[i][0], pali: PALI[list[i][0]], date: days[k], no: k + 1, total: days.length };
    }
    return null;
  }

  var api = { describe: describe, season: season, toDay: toDay, toIso: toIso };
  if (typeof module === "object" && module.exports) module.exports = api; else root.uposatha = api;
})(this);
