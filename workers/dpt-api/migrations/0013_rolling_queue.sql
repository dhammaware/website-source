-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- Cuốn chiếu (Sư duyệt 08/12/2026): hàng dễ phát trước (cột ease, càng cao càng dễ) và ghi mọi nghi ngờ ngay tại hàng.
-- Bảng doubts: không email, không IP; chỉ mã người rà để Quản trị biết ai ghi.
ALTER TABLE tasks ADD COLUMN ease INTEGER NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS doubts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id       INTEGER NOT NULL REFERENCES tasks(id),
  volunteer_id  INTEGER NOT NULL REFERENCES volunteers(id),
  why           TEXT NOT NULL,     -- word | split | source | other | key_gap (đáp án có thể thiếu, bài thử)
  note          TEXT,
  created_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS doubts_by_task ON doubts(task_id);
CREATE INDEX IF NOT EXISTS doubts_by_time ON doubts(created_at);
CREATE INDEX IF NOT EXISTS tasks_by_ease ON tasks(status, ease DESC, priority DESC);
