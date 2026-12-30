-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- Đếm máy dùng DhammaKey theo loại máy (Tổng Biên tập quyết 03/12/2026: cách B, không công tắc; cộng thêm đếm lượt tải).
-- CHỈ ĐẾM: mỗi dòng là một tổ hợp (ngày, loại, hệ điều hành, đời, chip, phiên bản, lý do) và một con số.
-- Không lưu IP, không lưu nguyên nhãn User-Agent, không mã máy, không cookie, không thời điểm từng lần.
CREATE TABLE IF NOT EXISTS dem_may (
  day     TEXT NOT NULL,              -- YYYY-MM-DD giờ Việt Nam
  kind    TEXT NOT NULL,              -- 'kiem' (ứng dụng đọc latest.json) | 'tai' (tải bộ cài)
  os      TEXT NOT NULL,              -- windows | macos | linux | cu (bản cũ, chưa gửi loại máy)
  os_ver  TEXT NOT NULL DEFAULT '',   -- đời hệ điều hành, ví dụ 10.0.22631, 14.5, ubuntu-22.04
  arch    TEXT NOT NULL DEFAULT '',   -- x64 | x86 | arm64
  app_ver TEXT NOT NULL DEFAULT '',   -- số bản DhammaKey, ví dụ 0.4.1.22
  ly_do   TEXT NOT NULL DEFAULT '',   -- tuan (tự kiểm 7 ngày một lần) | ngay (kiểm bản vá) | tay (người dùng bấm)
  n       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind, os, os_ver, arch, app_ver, ly_do)
);
