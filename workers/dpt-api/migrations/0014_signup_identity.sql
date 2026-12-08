-- Đăng nhập Google/Microsoft/Yahoo lần đầu khi chưa điền tên: giữ danh tính đã xác minh trong thẻ vào việc
-- (chỉ bản băm HMAC của hãng + sub, như bảng identities) để người dùng điền tên rồi vào tiếp, không phải bấm hãng lần nữa.
ALTER TABLE signup_tokens ADD COLUMN id_hash TEXT;
ALTER TABLE signup_tokens ADD COLUMN provider TEXT;
