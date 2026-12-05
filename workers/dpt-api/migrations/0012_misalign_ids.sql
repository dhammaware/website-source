-- Khoá câu cột 3 (05/12/2026): báo ghép lệch bằng cách chọn số câu Pāli, không gõ chữ.
-- vi_ids: số (hoặc khoảng số) của câu Việt bị lệch; pali_ids: các số câu Pāli được chọn, ngăn bằng dấu phẩy.
-- Bản báo cũ giữ nguyên (hai cột để trống).
ALTER TABLE ghep_loi ADD COLUMN vi_ids TEXT;
ALTER TABLE ghep_loi ADD COLUMN pali_ids TEXT;
