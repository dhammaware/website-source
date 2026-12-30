-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- DhammaPāṭha: gắn "state" đăng nhập bằng hãng với chính trình duyệt đã bắt đầu (chống login CSRF).
-- bind_hash: băm SHA-256 của một mã ngẫu nhiên đặt trong cookie tạm 10 phút. Dòng cũ để NULL: hết hạn trong 10 phút, không khớp nên bị từ chối.
ALTER TABLE oauth_states ADD COLUMN bind_hash TEXT;
