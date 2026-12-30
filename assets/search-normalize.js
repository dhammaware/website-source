/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
   Chuẩn hoá chữ để tìm không dấu (DhammaSadda 1.0, bước S1d). Một khoá tìm là chữ thường, bỏ mọi dấu (Pāli và tiếng Việt),
   ṃ và ṁ về m, đ về d, khoảng trắng gộp thành một dấu cách. Ví dụ: "Saṅkhāra" -> "sankhara", "Đức Phật" -> "duc phat".
   Bản Python tương ứng: tools/search_normalize.py. Cả hai phải cho đúng các ca trong data/search-normalize-cases.json.
   Không gọi mạng, không lưu gì. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.dwSearchNormalize = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  // Dấu kết hợp (U+0300–U+036F) sau khi tách NFD: ā ī ū, ṃ ṁ, ṅ ñ, ṭ ḍ ṇ ḷ, dấu thanh tiếng Việt đều rơi vào đây.
  var MARKS = /[̀-ͯ]/g;
  function foldKey(s) {
    if (s == null) return "";
    return String(s).normalize("NFD").replace(MARKS, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/\s+/g, " ").trim();
  }
  return { foldKey: foldKey };
});
