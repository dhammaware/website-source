-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- Bài đang làm (Sư chọn 02/12/2026, 07:44): mỗi tình nguyện viên có thể chọn một bài; máy đưa lần lượt từng hàng
-- của bài ấy, từ trên xuống. Chỉ ghi khi người ấy đổi bài. NULL: để máy chọn hàng theo thứ tự chung.
-- Tiến độ (đã làm đến đâu) tính từ bảng submissions và tasks đã có, không cần bảng mới.
ALTER TABLE volunteers ADD COLUMN focus_sutta TEXT;
CREATE INDEX IF NOT EXISTS submissions_by_task ON submissions(task_id);
