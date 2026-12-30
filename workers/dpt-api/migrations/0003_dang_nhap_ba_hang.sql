-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- Đăng nhập bằng tài khoản Google, Microsoft, Yahoo (Sư chọn 30/11/2026, 23:01). Xem src/oidc.js.

-- Một tình nguyện viên có thể có nhiều cách đăng nhập. Chỉ lưu bản băm HMAC của (hãng, mã định danh do hãng cấp);
-- không lưu email, tên hay ảnh từ hãng. Khoá tài khoản thì xoá các dòng này.
CREATE TABLE identities (
  id_hash       TEXT PRIMARY KEY,
  provider      TEXT NOT NULL,               -- google | microsoft | yahoo
  volunteer_id  INTEGER NOT NULL REFERENCES volunteers(id),
  created_at    INTEGER NOT NULL,
  last_used_at  INTEGER NOT NULL
);
CREATE INDEX identities_by_volunteer ON identities(volunteer_id);

-- Phiên đăng nhập đang dở (một lần, 10 phút). state chỉ lưu dạng băm; invite_code là bản băm mã mời.
CREATE TABLE oauth_states (
  state_hash    TEXT PRIMARY KEY,
  provider      TEXT NOT NULL,
  nonce         TEXT NOT NULL,
  verifier      TEXT NOT NULL,
  intent        TEXT NOT NULL CHECK (intent IN ('login','register')),
  display_name  TEXT,
  invite_code   TEXT,
  created_at    INTEGER NOT NULL,
  expires_at    INTEGER NOT NULL
);
