-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- DhammaPāṭha — lược đồ D1 cho tài khoản tình nguyện viên, hàng việc và đính chính.
-- Thời gian lưu bằng mili giây UTC (INTEGER). Email chỉ nằm ở bảng volunteers; khoá tài khoản thì xoá email.
-- Không có bảng nào lưu mật khẩu, mã đăng nhập gốc, hay địa chỉ IP dạng thường.

CREATE TABLE volunteers (
  id            INTEGER PRIMARY KEY,
  display_name  TEXT NOT NULL,
  email         TEXT UNIQUE,                 -- chữ thường; NULL khi đã khoá
  role          TEXT NOT NULL DEFAULT 'ra_soat' CHECK (role IN ('ra_soat','kiem_duyet','quan_tri')),
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('trial','active','paused','locked')),
  can_invite    INTEGER NOT NULL DEFAULT 1,  -- 0: quyền mời đang tạm dừng (trách nhiệm dây chuyền)
  invited_by    INTEGER REFERENCES volunteers(id),
  status_note   TEXT,                        -- lý do tạm dừng/khoá (chỉ Quản trị thấy)
  lock_reason   TEXT CHECK (lock_reason IN ('yeu_cau','pha_hoai','khac')),
  created_at    INTEGER NOT NULL,
  activated_at  INTEGER,
  locked_at     INTEGER
);

CREATE TABLE login_tokens (
  token_hash    TEXT PRIMARY KEY,            -- SHA-256 của mã; không lưu mã gốc
  volunteer_id  INTEGER NOT NULL REFERENCES volunteers(id),
  expires_at    INTEGER NOT NULL,
  used_at       INTEGER
);

CREATE TABLE sessions (
  id_hash       TEXT PRIMARY KEY,
  volunteer_id  INTEGER NOT NULL REFERENCES volunteers(id),
  created_at    INTEGER NOT NULL,
  expires_at    INTEGER NOT NULL,
  refreshed_at  INTEGER NOT NULL
);
CREATE INDEX sessions_by_volunteer ON sessions(volunteer_id);

CREATE TABLE invites (
  code_hash     TEXT PRIMARY KEY,
  created_by    INTEGER NOT NULL REFERENCES volunteers(id),
  created_at    INTEGER NOT NULL,
  expires_at    INTEGER NOT NULL,
  used_by       INTEGER REFERENCES volunteers(id),
  used_at       INTEGER
);
CREATE INDEX invites_by_creator ON invites(created_by);

-- Hàng việc do máy dựng sẵn từ trang đọc (tools/dpt_tasks.py). Một hàng ứng với một hàng của trang /dpt/<bài>/.
CREATE TABLE tasks (
  id            INTEGER PRIMARY KEY,
  sutta         TEXT NOT NULL,               -- dn1, mn10…
  row_no        INTEGER NOT NULL,            -- thứ tự hàng trên trang, từ 1
  row_label     TEXT NOT NULL,               -- số đoạn như trên trang (1.1.1–1.1.6, hoặc —)
  kind          TEXT NOT NULL,               -- ghep_doan | thieu_pali | thieu_viet | ra_soat
  priority      INTEGER NOT NULL DEFAULT 0,  -- lớn trước
  pali          TEXT NOT NULL,
  vi            TEXT NOT NULL,
  machine_note  TEXT,                        -- điều máy nghi
  status        TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','claimed','submitted','done')),
  claimed_by    INTEGER REFERENCES volunteers(id),
  claim_expires INTEGER,
  updated_at    INTEGER NOT NULL,
  UNIQUE (sutta, row_no)
);
CREATE INDEX tasks_queue ON tasks(status, priority DESC, id);

CREATE TABLE submissions (
  id            INTEGER PRIMARY KEY,
  task_id       INTEGER NOT NULL REFERENCES tasks(id),
  volunteer_id  INTEGER NOT NULL REFERENCES volunteers(id),
  decision      TEXT NOT NULL CHECK (decision IN ('keep','change')),
  proposal      TEXT,                        -- chữ đề xuất (khi 'change')
  note          TEXT,                        -- lý do, bằng chứng
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','returned')),
  reviewer_id   INTEGER REFERENCES volunteers(id),
  review_note   TEXT,
  created_at    INTEGER NOT NULL,
  reviewed_at   INTEGER
);
CREATE INDEX submissions_by_volunteer ON submissions(volunteer_id, created_at);
CREATE INDEX submissions_pending ON submissions(status, created_at);

-- Đính chính đã chấp nhận: đúng phần sẽ công khai (đường /api/dpt/corrections và kho website).
CREATE TABLE corrections (
  id            INTEGER PRIMARY KEY,
  submission_id INTEGER NOT NULL UNIQUE REFERENCES submissions(id),
  sutta         TEXT NOT NULL,
  row_no        INTEGER NOT NULL,
  row_label     TEXT NOT NULL,
  kind          TEXT NOT NULL,
  decision      TEXT NOT NULL,
  old_text      TEXT,
  new_text      TEXT,
  note          TEXT,
  by_name       TEXT NOT NULL,               -- tên hiển thị người rà soát (người dùng tự chọn, công khai)
                                             -- Tên người kiểm lượt hai KHÔNG công khai (chỉ ở submissions.reviewer_id).
  accepted_at   INTEGER NOT NULL
);

-- Bài thử cho cửa tự đăng ký (giai đoạn D). Đáp án chỉ nằm ở đây, không gửi về trình duyệt.
CREATE TABLE quiz_items (
  id            INTEGER PRIMARY KEY,
  pali          TEXT NOT NULL,
  vi            TEXT NOT NULL,
  prompt        TEXT NOT NULL,               -- câu hỏi: chữ/cặp cần xét
  answer        TEXT NOT NULL CHECK (answer IN ('keep','change')),
  active        INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE quiz_attempts (
  id            INTEGER PRIMARY KEY,
  volunteer_id  INTEGER NOT NULL REFERENCES volunteers(id),
  item_ids      TEXT NOT NULL,               -- JSON
  score         INTEGER,
  started_at    INTEGER NOT NULL,
  finished_at   INTEGER
);

-- Đếm số lần thử để giới hạn (khoá là bản băm HMAC của email/IP theo ngày); xoá sau 2 ngày.
CREATE TABLE rate_events (
  key           TEXT NOT NULL,
  at            INTEGER NOT NULL
);
CREATE INDEX rate_events_key ON rate_events(key, at);

-- Điều bất thường cho bản tóm tắt tuần của Quản trị.
CREATE TABLE flags (
  id            INTEGER PRIMARY KEY,
  volunteer_id  INTEGER REFERENCES volunteers(id),
  kind          TEXT NOT NULL,               -- tam_dung_ty_le | nhieu_tai_khoan_cung_ip | nguoi_moi_bi_khoa | dung_quyen_moi
  detail        TEXT,
  created_at    INTEGER NOT NULL,
  resolved_at   INTEGER
);
