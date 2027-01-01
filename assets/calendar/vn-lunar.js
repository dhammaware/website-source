// SPDX-FileCopyrightText: 2027 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Âm lịch Việt Nam (giờ UTC+7), tính tại chỗ theo thiên văn (Meeus, Astronomical Algorithms, chương 25 và 49).
// Tháng bắt đầu vào ngày có sóc; tháng 11 chứa Đông chí; năm có 13 tháng thì tháng đầu tiên thiếu trung khí là tháng nhuận.
// Chỉ trả ngày, tháng và dấu nhuận; chỉ dùng cho truyền thống Việt Nam.
(function (root) {
  "use strict";
  var R = Math.PI / 180, MONTH = 29.530588861, ZONE = 7 / 24;

  // Thời điểm sóc thứ k tính từ sóc đầu năm 2000, đổi ra ngày Julius giờ UT
  function newMoon(k) {
    var T = k / 1236.85, jde = 2451550.09766 + MONTH * k + 0.00015437 * T * T;
    var E = 1 - 0.002516 * T, M = (2.5534 + 29.1053567 * k) * R, m = (201.5643 + 385.81693528 * k + 0.0107582 * T * T) * R;
    var F = (160.7108 + 390.67050284 * k - 0.0016118 * T * T) * R, O = (124.7746 - 1.56375588 * k) * R;
    jde += -0.4072 * Math.sin(m) + 0.17241 * E * Math.sin(M) + 0.01608 * Math.sin(2 * m) + 0.01039 * Math.sin(2 * F) +
      0.00739 * E * Math.sin(m - M) - 0.00514 * E * Math.sin(m + M) + 0.00208 * E * E * Math.sin(2 * M) - 0.00111 * Math.sin(m - 2 * F) -
      0.00057 * Math.sin(m + 2 * F) + 0.00056 * E * Math.sin(2 * m + M) - 0.00042 * Math.sin(3 * m) + 0.00042 * E * Math.sin(M + 2 * F) +
      0.00038 * E * Math.sin(M - 2 * F) - 0.00024 * E * Math.sin(2 * m - M) - 0.00017 * Math.sin(O);
    return jde - 70 / 86400;
  }
  // Kinh độ biểu kiến của mặt trời (độ)
  function sunLongitude(jd) {
    var T = (jd - 2451545) / 36525, M = (357.52911 + 35999.05029 * T) * R;
    var C = (1.914602 - 0.004817 * T) * Math.sin(M) + 0.019993 * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
    var L = 280.46646 + 36000.76983 * T + C - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * T) * R);
    return ((L % 360) + 360) % 360;
  }
  // Số thứ tự ngày địa phương của sóc thứ k
  function start(k) { return Math.floor(newMoon(k) + ZONE + 0.5); }
  // Cung 30° mà mặt trời đang ở lúc 0 giờ địa phương
  function sector(day) { return Math.floor(sunLongitude(day - 0.5 - ZONE) / 30); }
  // Chỉ số sóc mở đầu tháng 11 âm lịch của một năm dương
  function month11(year) {
    var k = Math.floor((Date.UTC(year, 11, 31) / 864e5 + 2440588 - 2451550.09766) / MONTH);
    while (start(k) > Date.UTC(year, 11, 31) / 864e5 + 2440588) k--;
    return sector(start(k)) >= 9 ? k - 1 : k;
  }

  function fromSolar(iso) {
    var year = +iso.slice(0, 4), day = Date.parse(iso + "T00:00:00Z") / 864e5 + 2440588;
    var k = Math.floor((day - 2451550.09766) / MONTH) + 1;
    while (start(k) > day) k--;
    var a = month11(year - 1), b = month11(year);
    if (k >= b) { a = b; b = month11(year + 1); }
    var index = k - a, leapAt = 0;
    if (b - a === 13) for (var i = 1; i < 13; i++) if (sector(start(a + i)) === sector(start(a + i + 1))) { leapAt = i; break; }
    var month = (10 + index - (leapAt && index >= leapAt ? 1 : 0)) % 12 + 1;
    return { day: day - start(k) + 1, month: month, leap: leapAt > 0 && index === leapAt };
  }

  var api = { fromSolar: fromSolar };
  if (typeof module === "object" && module.exports) module.exports = api; else root.vnLunar = api;
})(this);
