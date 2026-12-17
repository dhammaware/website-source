-- Xác thực tại chỗ (B2, Sư chốt 17/12/2026): mã 6 số qua email. Chính sách mục 4 đã ghi (PR #243).
-- Một dòng mỗi email (khoá là bản băm HMAC của email, không lưu email): gửi mã mới thì ghi đè, nên mã cũ chưa dùng bị huỷ.
-- code_hash: bản băm HMAC của mã; attempts: số lần đã thử (khoá khi đủ 5); bản tạm tự xoá sau 2 ngày (housekeeping).
CREATE TABLE otp_codes (
  email_hash TEXT PRIMARY KEY,
  code_hash  TEXT NOT NULL,
  attempts   INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX otp_codes_expiry ON otp_codes(expires_at);
