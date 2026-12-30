-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- DhammaPāṭha: xem lại lượt hai. Một phần nhỏ bản sửa người kiểm đã chấp nhận được giữ lại (chưa vào bản công khai) để một người kiểm
-- khác xem thêm một lần. Chỉ lưu mã người (đã có sẵn ở bảng submissions); không thêm email, không thêm IP.
CREATE TABLE rechecks (
  id                 INTEGER PRIMARY KEY,
  submission_id      INTEGER NOT NULL UNIQUE REFERENCES submissions(id),
  first_reviewer_id  INTEGER NOT NULL REFERENCES volunteers(id),
  second_reviewer_id INTEGER REFERENCES volunteers(id),
  status             TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','kept','returned')),  -- chờ | giữ nguyên | trả lại
  note               TEXT,
  created_at         INTEGER NOT NULL,
  decided_at         INTEGER
);
CREATE INDEX rechecks_wait ON rechecks(status, created_at);
