-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- DhammaPāṭha — bỏ bài thử, làm quen 3 hàng rồi vào việc; 10 hàng thật đầu được xem kỹ (Sư chốt 13/12/2026).
-- newcomer: 1 = đang ở giai đoạn mới; 0 = bình thường (mọi tài khoản cũ). Chỉ thêm một cột, không ghi lại hàng nào.
-- Bảng quiz_items, quiz_attempts để nguyên, không dùng nữa.
ALTER TABLE volunteers ADD COLUMN newcomer INTEGER NOT NULL DEFAULT 0;
