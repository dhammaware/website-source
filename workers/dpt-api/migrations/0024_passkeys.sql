-- Passkey (B6 P1, Sư duyệt kế hoạch 17/12/2026). Chính sách mục 4 đã ghi trước khi có mã.
-- Chỉ tạo bảng, CHƯA có mã nào đọc hay ghi: gộp PR này không đổi hành vi của Worker.
-- Không lưu email, không lưu tên thiết bị, không lưu IP.

-- Mỗi dòng một Passkey của một tình nguyện viên: khoá công khai, mã nhận dạng, lần dùng gần nhất.
-- cred_id và public_key để dạng base64url; alg là số COSE (-7 ES256, -257 RS256, -8 EdDSA).
-- transports: danh sách gợi ý của trình duyệt (usb, nfc, internal, hybrid), dạng chuỗi cách nhau bằng dấu phẩy, có thể rỗng.
-- sign_count chỉ ghi lại, không dùng để từ chối: khoá đồng bộ (iCloud, Google) luôn báo 0.
CREATE TABLE passkeys (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  volunteer_id INTEGER NOT NULL REFERENCES volunteers(id) ON DELETE CASCADE,
  cred_id      TEXT NOT NULL UNIQUE,
  public_key   TEXT NOT NULL,
  alg          INTEGER NOT NULL,
  sign_count   INTEGER NOT NULL DEFAULT 0,
  transports   TEXT NOT NULL DEFAULT '',
  created_at   INTEGER NOT NULL,
  last_used_at INTEGER
);
CREATE INDEX passkeys_volunteer ON passkeys(volunteer_id);

-- Mã thử ngắn hạn, dùng một lần (kind: register | login). volunteer_id rỗng khi đăng nhập không cần gõ email.
-- Tự xoá khi quá hạn (việc dọn nhà sẽ thêm ở PR Worker).
CREATE TABLE webauthn_challenges (
  id           TEXT PRIMARY KEY,
  kind         TEXT NOT NULL CHECK (kind IN ('register','login')),
  volunteer_id INTEGER REFERENCES volunteers(id) ON DELETE CASCADE,
  expires_at   INTEGER NOT NULL
);
CREATE INDEX webauthn_challenges_expiry ON webauthn_challenges(expires_at);
