-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- Nút "Có giúp ích không?" ở cuối bài kinh và mục từ. CHỈ ĐẾM: mỗi dòng là một trang trong một ngày (giờ Việt Nam).
-- Không lưu người bấm, IP, cookie hay thời điểm từng lần bấm. Giới hạn số lần bấm dùng bảng rate_events sẵn có
-- (khoá là bản băm HMAC của IP, tự xoá sau 2 ngày).
CREATE TABLE IF NOT EXISTS helpful (
  page TEXT NOT NULL,          -- đường dẫn trang, ví dụ /dpt/dn22/ hay /sadda/samatha/
  day  TEXT NOT NULL,          -- YYYY-MM-DD giờ Việt Nam
  yes  INTEGER NOT NULL DEFAULT 0,
  no   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (page, day)
);
