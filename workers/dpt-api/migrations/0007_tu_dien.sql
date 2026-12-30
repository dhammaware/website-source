-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- Tình nguyện viên góp bổ sung từ điển tên riêng (data/dpt/ten-rieng.tsv), có kiểm duyệt
-- (Tổng Biên tập duyệt mẫu 04/12/2026, 07:58; đề xuất ở kho docs de-xuat/dhammapatha-gop-tu-dien.md).
-- Góp → hàng chờ → Quản trị hoặc người được giao quyền duyệt → mỗi đêm workflow dpt-tu-dien.yml mở PR → Sư gộp.
-- Không lưu email, IP. Đường công khai /api/dpt/tu-dien/da-nhan chỉ trả mục đã nhận, không tên người.

CREATE TABLE IF NOT EXISTS tu_dien_de_xuat (
  id              INTEGER PRIMARY KEY,
  viet            TEXT NOT NULL,              -- đúng như người dịch viết
  viet_key        TEXT NOT NULL,              -- chữ thường, bỏ gạch nối, như td_key của fix_words.py
  pali            TEXT,                       -- NULL khi viec = 'giu'
  loai            TEXT CHECK (loai IN ('nguoi','noi','khac')),
  viec            TEXT NOT NULL CHECK (viec IN ('sua','di_ban','giu')),
  sutta           TEXT NOT NULL,
  row_no          INTEGER NOT NULL,
  note            TEXT,                       -- bằng chứng người góp ghi
  kiem            TEXT,                       -- JSON kết quả máy kiểm lúc nhận đề xuất
  volunteer_id    INTEGER NOT NULL REFERENCES volunteers(id),
  status          TEXT NOT NULL DEFAULT 'cho' CHECK (status IN ('cho','nhan','khong')),
  trang_thai_nhan TEXT CHECK (trang_thai_nhan IN ('duyet','di-ban','giu')),
  pali_nhan       TEXT,
  loai_nhan       TEXT CHECK (loai_nhan IN ('nguoi','noi','khac')),
  reviewer_id     INTEGER REFERENCES volunteers(id),
  reviewer_admin  INTEGER NOT NULL DEFAULT 0, -- 1: Quản trị duyệt (cần cho dòng Sư đã quyết)
  review_note     TEXT,
  created_at      INTEGER NOT NULL,
  reviewed_at     INTEGER
);
CREATE INDEX IF NOT EXISTS tu_dien_cho ON tu_dien_de_xuat (status, created_at);
CREATE INDEX IF NOT EXISTS tu_dien_nguoi ON tu_dien_de_xuat (volunteer_id, created_at);
CREATE INDEX IF NOT EXISTS tu_dien_khoa ON tu_dien_de_xuat (viet_key, status);

-- Người cùng ý với một đề xuất đang chờ (đề xuất trùng không thành dòng mới).
CREATE TABLE IF NOT EXISTS tu_dien_cung_y (
  de_xuat_id   INTEGER NOT NULL REFERENCES tu_dien_de_xuat(id),
  volunteer_id INTEGER NOT NULL REFERENCES volunteers(id),
  created_at   INTEGER NOT NULL,
  PRIMARY KEY (de_xuat_id, volunteer_id)
);

-- Quyền duyệt từ điển Quản trị giao riêng; nút góp tạm khoá khi đề xuất bị "không nhận" nhiều.
ALTER TABLE volunteers ADD COLUMN duyet_tu_dien INTEGER NOT NULL DEFAULT 0;
ALTER TABLE volunteers ADD COLUMN gop_tam_dung INTEGER NOT NULL DEFAULT 0;
