-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- Trả lại tên bảng và cột như trước 0016. PR #132 đã được triển khai (D1 thật đã chạy 0016) rồi chỉ mã nguồn
-- được hoàn tác, nên Worker tìm bảng volunteers mà D1 còn là contributors, đăng nhập báo server_error.
-- Chỉ đổi tên, không đổi dữ liệu. SQLite tự cập nhật khoá ngoại.
-- Giữ nguyên tệp 0016: D1 thật đã ghi nhận nên bỏ qua; cơ sở dữ liệu mới chạy 0016 rồi 0017.
ALTER TABLE contributors RENAME TO volunteers;
ALTER TABLE login_tokens RENAME COLUMN contributor_id TO volunteer_id;
ALTER TABLE sessions RENAME COLUMN contributor_id TO volunteer_id;
ALTER TABLE submissions RENAME COLUMN contributor_id TO volunteer_id;
ALTER TABLE quiz_attempts RENAME COLUMN contributor_id TO volunteer_id;
ALTER TABLE flags RENAME COLUMN contributor_id TO volunteer_id;
ALTER TABLE identities RENAME COLUMN contributor_id TO volunteer_id;
ALTER TABLE ghep_loi RENAME COLUMN contributor_id TO volunteer_id;
ALTER TABLE tu_dien_de_xuat RENAME COLUMN contributor_id TO volunteer_id;
ALTER TABLE tu_dien_cung_y RENAME COLUMN contributor_id TO volunteer_id;
ALTER TABLE doubts RENAME COLUMN contributor_id TO volunteer_id;
DROP INDEX IF EXISTS sessions_by_contributor;
CREATE INDEX IF NOT EXISTS sessions_by_volunteer ON sessions(volunteer_id);
DROP INDEX IF EXISTS submissions_by_contributor;
CREATE INDEX IF NOT EXISTS submissions_by_volunteer ON submissions(volunteer_id, created_at);
DROP INDEX IF EXISTS identities_by_contributor;
CREATE INDEX IF NOT EXISTS identities_by_volunteer ON identities(volunteer_id);
DROP INDEX IF EXISTS ghep_loi_by_contributor;
CREATE INDEX IF NOT EXISTS ghep_loi_by_volunteer ON ghep_loi(volunteer_id, created_at);
