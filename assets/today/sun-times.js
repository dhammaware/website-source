// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Giờ mặt trời theo công thức NOAA, tính ngay trên máy. Dùng chung cho trang (window.sunTimes) và kiểm thử Node.
(function (root) {
  "use strict";
  var R = Math.PI / 180, HORIZON = -0.833;   // mép trên mặt trời chạm chân trời, đã kể khúc xạ
  function sin(x) { return Math.sin(x * R); }
  function cos(x) { return Math.cos(x * R); }

  // Phút kể từ 0 giờ địa phương; altitude null là lúc đứng bóng. Trả null khi hôm ấy mặt trời không tới góc này.
  function minutesAt(date, place, altitude) {
    var day = Date.UTC(date.y, date.m - 1, date.d) / 864e5 + 2440587.5;
    function solar(min) {
      var T = (day + (min - date.offset) / 1440 - 2451545) / 36525;
      var L = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360, M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
      var ecc = 0.016708634 - T * 0.000042037, node = 125.04 - 1934.136 * T;
      var center = sin(M) * (1.914602 - T * 0.004817) + sin(2 * M) * (0.019993 - 0.000101 * T) + sin(3 * M) * 0.000289;
      var lon = L + center - 0.00569 - 0.00478 * sin(node);
      var tilt = 23 + (26 + (21.448 - T * 46.815) / 60) / 60 + 0.00256 * cos(node);
      var v = Math.pow(Math.tan(tilt * R / 2), 2);
      var eq = 4 / R * (v * sin(2 * L) - 2 * ecc * sin(M) + 4 * ecc * v * sin(M) * cos(2 * L) - 0.5 * v * v * sin(4 * L) - 1.25 * ecc * ecc * sin(2 * M));
      return { dec: Math.asin(sin(tilt) * sin(lon)) / R, noon: 720 - 4 * place.lon - eq + date.offset };
    }
    var noon = 720, i;
    for (i = 0; i < 3; i++) noon = solar(noon).noon;
    if (altitude == null) return noon;
    var t = noon - 360;
    for (i = 0; i < 4; i++) {
      var s = solar(t), c = (sin(altitude) - sin(place.lat) * sin(s.dec)) / (cos(place.lat) * cos(s.dec));
      if (c < -1 || c > 1) return null;
      t = s.noon - 4 * Math.acos(c) / R;
    }
    return t;
  }

  // Rạng đông làm tròn lên rồi cộng mức an toàn; đứng bóng làm tròn xuống rồi trừ: giờ hiện ra luôn nghiêng về phía giữ giới
  function dayTimes(date, place, method, margin) {
    var sunrise = minutesAt(date, place, HORIZON), dawn = null;
    if (method.angle != null) dawn = minutesAt(date, place, -method.angle);
    else if (sunrise != null) dawn = sunrise - method.minutes;
    return {
      dawn: dawn == null ? null : Math.ceil(dawn) + margin,
      noon: Math.floor(minutesAt(date, place, null)) - margin,
      sunrise: sunrise == null ? null : Math.ceil(sunrise)
    };
  }

  // Ngày và độ lệch giờ (phút) của một múi giờ ở một thời điểm, kể cả giờ mùa hè; bỏ trống múi giờ thì theo máy
  function localDate(now, zone) {
    var options = { year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23", calendar: "gregory", numberingSystem: "latn" };
    if (zone) options.timeZone = zone;
    function parts(at) {
      var o = {};
      new Intl.DateTimeFormat("en-US", options).formatToParts(at).forEach(function (p) { o[p.type] = +p.value; });
      return o;
    }
    function offset(at) { var p = parts(at); return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - at) / 6e4); }
    var p = parts(now);
    // Ngày đổi giờ mùa hè: lấy độ lệch vào buổi trưa, vì giờ đổi trước lúc trời rạng
    var midday = new Date(Date.UTC(p.year, p.month - 1, p.day, 12) - offset(now) * 6e4);
    return { y: p.year, m: p.month, d: p.day, offset: offset(midday) };
  }

  var api = { minutesAt: minutesAt, dayTimes: dayTimes, localDate: localDate };
  if (typeof module === "object" && module.exports) module.exports = api; else root.sunTimes = api;
})(this);
