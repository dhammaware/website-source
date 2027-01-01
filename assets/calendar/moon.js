// SPDX-FileCopyrightText: 2027 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Pha trăng thật của một ngày (Meeus, Astronomical Algorithms, chương 48, công thức gọn). Chỉ để vẽ vầng trăng;
// ngày Bố-tát vẫn lấy từ bảng, không suy từ trăng.
(function (root) {
  "use strict";
  var R = Math.PI / 180;
  // Trả về phần đĩa được chiếu sáng (0..1) và trăng đang tròn dần hay khuyết dần
  function phase(time) {
    var T = (time / 864e5 + 2440587.5 - 2451545) / 36525;
    var D = (297.8501921 + 445267.1114034 * T) * R, M = (357.5291092 + 35999.0502909 * T) * R, m = (134.9633964 + 477198.8675055 * T) * R;
    var i = 180 * R - D + R * (-6.289 * Math.sin(m) + 2.1 * Math.sin(M) - 1.274 * Math.sin(2 * D - m) - 0.658 * Math.sin(2 * D) - 0.214 * Math.sin(2 * m) - 0.11 * Math.sin(D));
    return { lit: (1 + Math.cos(i)) / 2, waxing: Math.sin(i) > 0 };
  }
  // Đường viền phần sáng trên đĩa tâm (c,c) bán kính r, nhìn từ bắc bán cầu: tròn dần sáng bên phải
  function litPath(p, c, r) {
    var rx = Math.abs(1 - 2 * p.lit) * r, edge = p.waxing ? 1 : 0, back = (p.lit > 0.5) === p.waxing ? 1 : 0;
    return "M" + c + " " + (c - r) + "A" + r + " " + r + " 0 0 " + edge + " " + c + " " + (c + r) +
      "A" + rx.toFixed(2) + " " + r + " 0 0 " + back + " " + c + " " + (c - r) + "z";
  }
  var api = { phase: phase, litPath: litPath };
  if (typeof module === "object" && module.exports) module.exports = api; else root.moonPhase = api;
})(this);
