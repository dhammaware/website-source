-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- "Góp ý cho máy" (Sư duyệt mẫu 08/12/2026): người góp sức ghi vài dòng về chỗ máy rà chữ chưa đúng, kèm hàng và chữ đang xem,
-- để cải tiến thuật toán DhammaPāṭha sau này. KHÔNG email, KHÔNG IP, KHÔNG mã người dùng; chỉ Quản trị đọc; tự xoá sau 365 ngày.
CREATE TABLE IF NOT EXISTS algo_feedback (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  kind        TEXT NOT NULL,      -- nghi_nham | bo_sot | goi_y_sai | kho_dung | khac
  note        TEXT NOT NULL,
  sutta       TEXT,               -- chỉ khi người góp để "kèm hàng và chữ đang xem"
  row_label   TEXT,
  ctx         TEXT,               -- JSON: chữ đang mở, chữ máy nghi, chữ đã đổi
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS algo_feedback_by_time ON algo_feedback(created_at);
