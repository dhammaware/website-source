// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Kiểm thử câu truy vấn "bài đã kiểm duyệt hoàn chỉnh" trên SQLite thật (node:sqlite) với đủ các tệp migration.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { REVIEWED_SQL } from '../src/reviewed.js';

function db() {
  const d = new DatabaseSync(':memory:');
  for (const f of readdirSync(new URL('../migrations/', import.meta.url)).filter(x => x.endsWith('.sql')).sort())
    d.exec(readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8'));
  d.exec("INSERT INTO volunteers (display_name, email, role, status, created_at) VALUES ('A','a@vi-du.org','ra_soat','active',0), ('B','b@vi-du.org','kiem_duyet','active',0)");
  return d;
}
let n = 0;
function task(d, sutta, status, kind = 'chinh_ta') {
  n++;
  d.prepare("INSERT INTO tasks (sutta,row_no,row_label,kind,pali,vi,status,updated_at) VALUES (?,?,?,?,?,?,?,0)").run(sutta, n, String(n), kind, 'p', 'v', status);
  return Number(d.prepare('SELECT last_insert_rowid() AS id').get().id);
}
function sub(d, taskId, status) {
  d.prepare("INSERT INTO submissions (task_id,volunteer_id,decision,status,created_at) VALUES (?,1,'keep',?,0)").run(taskId, status);
  return Number(d.prepare('SELECT last_insert_rowid() AS id').get().id);
}
const got = d => d.prepare(REVIEWED_SQL).all().map(r => r.sutta);

test('bài không có hàng việc: không hoàn chỉnh', () => {
  const d = db(); assert.deepEqual(got(d), []);
  task(d, 'mn2', 'done', 'ghep_doan');   // chỉ có hàng loại không phát cho người góp sức: không tính
  assert.deepEqual(got(d), []);
});

test('bài còn hàng chưa done: không hoàn chỉnh', () => {
  const d = db();
  task(d, 'mn3', 'done'); task(d, 'mn3', 'open');
  task(d, 'mn4', 'done'); task(d, 'mn4', 'submitted');
  task(d, 'mn5', 'done'); task(d, 'mn5', 'claimed');
  assert.deepEqual(got(d), []);
});

test('bài còn bản sửa chờ người kiểm thứ hai (rechecks pending): không hoàn chỉnh; xong lượt hai thì hoàn chỉnh', () => {
  const d = db();
  const t = task(d, 'mn6', 'done'); const s = sub(d, t, 'accepted');
  d.prepare("INSERT INTO rechecks (submission_id, first_reviewer_id, status, created_at) VALUES (?,2,'pending',0)").run(s);
  assert.deepEqual(got(d), []);
  d.prepare("UPDATE rechecks SET status='kept', decided_at=1").run();
  assert.deepEqual(got(d), ['mn6']);
});

test('bài còn bài nộp chờ duyệt (submissions pending): không hoàn chỉnh', () => {
  const d = db();
  const t = task(d, 'mn7', 'done'); sub(d, t, 'pending');
  assert.deepEqual(got(d), []);
});

test('bài hoàn tất toàn bộ: có trong danh sách, chỉ mã bài, đã sắp xếp', () => {
  const d = db();
  for (const s of ['sn1.2', 'mn1', 'dn1']) { const t = task(d, s, 'done'); sub(d, t, 'accepted'); }
  task(d, 'mn9', 'done'); task(d, 'mn9', 'open');
  const rows = d.prepare(REVIEWED_SQL).all();
  assert.deepEqual(rows.map(r => r.sutta), ['dn1', 'mn1', 'sn1.2']);
  assert.deepEqual(Object.keys(rows[0]), ['sutta']);   // không tên người, không email, không IP
});
