// Truy vấn danh sách bài đã kiểm duyệt hoàn chỉnh (tách riêng để kiểm thử được mà không nạp cả Worker)
export const REVIEWED_SQL = `
  SELECT t.sutta AS sutta FROM tasks t WHERE t.kind = 'chinh_ta'
  GROUP BY t.sutta
  HAVING SUM(CASE WHEN t.status <> 'done' THEN 1 ELSE 0 END) = 0
     AND NOT EXISTS (SELECT 1 FROM submissions s JOIN tasks x ON x.id = s.task_id
                      WHERE x.sutta = t.sutta AND s.status = 'pending')
     AND NOT EXISTS (SELECT 1 FROM rechecks r JOIN submissions s ON s.id = r.submission_id JOIN tasks x ON x.id = s.task_id
                      WHERE x.sutta = t.sutta AND r.status = 'pending')
  ORDER BY t.sutta`;
