-- Báo đoạn ghép lệch (Sư duyệt mẫu 04/12/2026; đề xuất docs de-xuat/dhammapatha-bao-ghep-loi.md).
-- Tình nguyện viên báo hàng có câu Việt không ứng với câu Pāli của hàng ấy; hàng rời hàng việc của người báo.
-- Trạng thái: cho (chờ Quản trị), nhan (ghi để ghép lại), tra (Quản trị trả về hàng việc).
-- Không email, không IP. Không tính vào tỉ lệ đúng/sai của người báo.
CREATE TABLE ghep_loi (
  id            INTEGER PRIMARY KEY,
  task_id       INTEGER NOT NULL REFERENCES tasks(id),
  volunteer_id  INTEGER NOT NULL REFERENCES volunteers(id),
  kieu          TEXT NOT NULL CHECK (kieu IN ('tren','duoi','thieu_viet','thieu_pali','cat_sai','khac')),
  ghi_chu       TEXT,
  trang_thai    TEXT NOT NULL DEFAULT 'cho' CHECK (trang_thai IN ('cho','nhan','tra')),
  reviewer_id   INTEGER REFERENCES volunteers(id),
  reviewed_at   INTEGER,
  created_at    INTEGER NOT NULL
);
CREATE INDEX ghep_loi_by_task ON ghep_loi(task_id, trang_thai);
CREATE INDEX ghep_loi_by_volunteer ON ghep_loi(volunteer_id, created_at);
