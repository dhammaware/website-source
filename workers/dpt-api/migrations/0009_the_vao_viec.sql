-- Thẻ "vào việc" cho email chưa có tài khoản (Sư dặn 04/12/2026: "làm cho mục đó có hiệu lực, có ý nghĩa và tự động").
-- Gửi khi: nhập email ở khung Vào việc mà chưa có tài khoản (hết hạn 15 phút), hoặc thư "Mời vào việc" (7 ngày).
-- Bấm liên kết: chọn tên hiển thị (điền sẵn tên đã ghi ở khung Liên hệ), đánh dấu đồng ý, rồi vào bài thử.
-- Chỉ lưu bản băm của mã. Tự xoá một ngày sau khi hết hạn.
CREATE TABLE signup_tokens (
  token_hash    TEXT PRIMARY KEY,
  email         TEXT NOT NULL,
  display_name  TEXT,
  created_at    INTEGER NOT NULL,
  expires_at    INTEGER NOT NULL,
  used_at       INTEGER
);
