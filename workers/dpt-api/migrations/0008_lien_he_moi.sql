-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- Vào việc ngay (Tổng Biên tập duyệt mẫu 04/12/2026, 11:22): mở tự đăng ký (PHASE "D"). Người đã gửi khung Liên hệ
-- tự có hiệu lực: máy gửi một thư "Mời vào việc" (liên kết tới trang đăng nhập) cho mỗi email chưa có tài khoản,
-- MỘT lần; invited_at ghi lúc đã gửi. Số 0008 để không trùng 0007 của nhánh góp từ điển.
ALTER TABLE lien_he ADD COLUMN invited_at INTEGER;
