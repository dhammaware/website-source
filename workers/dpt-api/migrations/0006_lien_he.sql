-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- Khung "Liên hệ để tham gia" ở thư mời và trang Việc của bạn (Tổng Biên tập duyệt mẫu 04/12/2026, 06:43):
-- gửi thẳng trên trang, không mở ứng dụng thư. Máy chủ chuyển thư về contact@ và lưu một bản phòng khi thư không tới.
-- Chỉ lưu những gì người gửi tự ghi. Không lưu IP. Tự xoá sau 90 ngày (housekeeping).
CREATE TABLE IF NOT EXISTS lien_he (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at   INTEGER NOT NULL,
  display_name TEXT NOT NULL,
  email        TEXT NOT NULL,
  note         TEXT,
  lang         TEXT NOT NULL DEFAULT 'vi',
  mailed       INTEGER NOT NULL DEFAULT 0   -- 1: đã chuyển thư tới contact@
);
CREATE INDEX IF NOT EXISTS lien_he_created ON lien_he (created_at);
