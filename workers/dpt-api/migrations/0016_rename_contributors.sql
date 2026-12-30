-- SPDX-FileCopyrightText: 2026 Devamanussānaṃ
-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-- Đổi tên kỹ thuật sang tiếng Anh theo "Người góp sức" (Sư dặn 11/12/2026): volunteers -> contributors,
-- cột volunteer_id -> contributor_id ở mọi bảng. Chỉ đổi tên, không đổi dữ liệu. SQLite tự cập nhật khoá ngoại.
-- Triển khai: áp migration này CÙNG LÚC với mã Worker mới (mã cũ sẽ lỗi vì không còn bảng volunteers).
ALTER TABLE volunteers RENAME TO contributors;
ALTER TABLE login_tokens RENAME COLUMN volunteer_id TO contributor_id;
ALTER TABLE sessions RENAME COLUMN volunteer_id TO contributor_id;
ALTER TABLE submissions RENAME COLUMN volunteer_id TO contributor_id;
ALTER TABLE quiz_attempts RENAME COLUMN volunteer_id TO contributor_id;
ALTER TABLE flags RENAME COLUMN volunteer_id TO contributor_id;
ALTER TABLE identities RENAME COLUMN volunteer_id TO contributor_id;
ALTER TABLE ghep_loi RENAME COLUMN volunteer_id TO contributor_id;
ALTER TABLE tu_dien_de_xuat RENAME COLUMN volunteer_id TO contributor_id;
ALTER TABLE tu_dien_cung_y RENAME COLUMN volunteer_id TO contributor_id;
ALTER TABLE doubts RENAME COLUMN volunteer_id TO contributor_id;
DROP INDEX IF EXISTS sessions_by_volunteer;
CREATE INDEX IF NOT EXISTS sessions_by_contributor ON sessions(contributor_id);
DROP INDEX IF EXISTS submissions_by_volunteer;
CREATE INDEX IF NOT EXISTS submissions_by_contributor ON submissions(contributor_id, created_at);
DROP INDEX IF EXISTS identities_by_volunteer;
CREATE INDEX IF NOT EXISTS identities_by_contributor ON identities(contributor_id);
DROP INDEX IF EXISTS ghep_loi_by_volunteer;
CREATE INDEX IF NOT EXISTS ghep_loi_by_contributor ON ghep_loi(contributor_id, created_at);
