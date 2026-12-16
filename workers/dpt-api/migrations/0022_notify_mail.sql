-- Thư thông báo (kế hoạch Sư duyệt 16/12/2026; Chính sách mục 4 "Thư thông báo", áp dụng từ 20/12/2026).
-- notify_off: người dùng đã tắt thư thông báo (liên kết tắt trong thư). notified_at: mốc kết quả việc đã báo trong thư gần nhất.
-- queue_notified_at: mốc hàng chờ đã báo cho người kiểm và Quản trị. Không lưu nội dung thư.
ALTER TABLE volunteers ADD COLUMN notify_off INTEGER NOT NULL DEFAULT 0;
ALTER TABLE volunteers ADD COLUMN notified_at INTEGER;
ALTER TABLE volunteers ADD COLUMN queue_notified_at INTEGER;

-- Số thư thông báo đã gửi mỗi ngày (giờ Việt Nam), để chặn trần cứng; thư đăng nhập không đi qua bộ đếm này.
CREATE TABLE mail_counter (
  day        TEXT PRIMARY KEY,           -- YYYY-MM-DD
  sent_count INTEGER NOT NULL DEFAULT 0
);

-- Mốc nhỏ khác của việc gửi thư (ví dụ mốc hàng chờ đã báo cho địa chỉ vận hành trong NOTIFY_TO).
CREATE TABLE mail_state (
  name  TEXT PRIMARY KEY,
  value INTEGER NOT NULL
);
