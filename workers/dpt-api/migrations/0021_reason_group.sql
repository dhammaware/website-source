-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- DhammaPāṭha: nhóm lý do chọn nhanh khi sửa một chữ (diacritic | typo | pali_form | other). Chỉ người kiểm thấy, dùng cho thống kê chung;
-- không công khai (Chính sách mục 4). Hàng cũ và hàng "đồng ý bản máy" để trống. Không thêm email, không thêm IP.
ALTER TABLE submissions ADD COLUMN reason_group TEXT;
