-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- Email của tài khoản bị khoá vì làm hỏng có chủ ý (Sư đồng ý 05/12/2026): chỉ giữ mã băm HMAC, không giữ email.
CREATE TABLE blocked_emails (
  email_hash TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL
);
