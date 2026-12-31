// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Nạp hàng việc (tools/dpt_tasks.py) vào D1 cục bộ, đếm rows_written đúng như D1 tính (bảng và chỉ mục).
// Mỗi lần đẩy main là một lần nạp: nạp lại không đổi gì phải ghi 0 dòng.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPlatformProxy } from 'wrangler';

const WORKER = fileURLToPath(new URL('..', import.meta.url));
let dir, proxy, db;

const row = (marks, word = 'chữ') => `<p class="para pali" lang="pi"><span class="n">1.1</span>evaṁ me sutaṁ</p>
<p class="para" lang="vi">${`<span class="fq">${word}</span> `.repeat(marks)}như vầy tôi nghe</p>
<p class="para"><span class="ph">Chưa rà soát</span></p>\n`;
// Mỗi bài: danh sách số chữ máy nghi của từng hàng (0 = hàng không thành việc).
function page(name, marks) {
  mkdirSync(join(dir, 'dpt', name), { recursive: true });
  writeFileSync(join(dir, 'dpt', name, 'index.html'), marks.map((m) => row(m)).join(''));
}
async function load() {
  const sql = execFileSync('python3', [join(dir, 'tools', 'dpt_tasks.py')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const res = await db.batch(sql.split('\n').filter((l) => l.startsWith('INSERT') || l.startsWith('UPDATE')).map((l) => db.prepare(l)));
  return res.reduce((n, r) => n + r.meta.rows_written, 0);
}
const queue = async () => (await db.prepare("SELECT sutta, row_no FROM tasks WHERE kind = 'chinh_ta' ORDER BY ease DESC, priority DESC, id").all())
  .results.map((r) => `${r.sutta}:${r.row_no}`);

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'dpt-load-'));
  mkdirSync(join(dir, 'tools'));
  copyFileSync(join(WORKER, '../../tools/dpt_tasks.py'), join(dir, 'tools', 'dpt_tasks.py'));
  for (const name of ['dn1', 'dn2', 'mn1']) page(name, [1, 0, 1, 1]);
  writeFileSync(join(dir, 'wrangler.json'), JSON.stringify({ name: 'load-test', compatibility_date: '2026-11-01',
    d1_databases: [{ binding: 'DB', database_name: 'load-test', database_id: 'load-test' }] }));
  proxy = await getPlatformProxy({ configPath: join(dir, 'wrangler.json'), persist: false });
  db = proxy.env.DB;
  for (const f of readdirSync(join(WORKER, 'migrations')).sort()) {
    const stmts = readFileSync(join(WORKER, 'migrations', f), 'utf8').replace(/--[^\n]*/g, '').split(';').map((s) => s.trim()).filter(Boolean);
    for (const s of stmts) await db.prepare(s).run();
  }
});
after(async () => { await proxy?.dispose(); if (dir) rmSync(dir, { recursive: true, force: true }); });

test('nạp lần đầu ghi hàng, nạp lại y nguyên ghi 0 dòng', async () => {
  assert.ok((await load()) > 0);
  assert.equal(await load(), 0);
  assert.deepEqual(await queue(), ['dn1:1', 'dn1:3', 'dn1:4', 'dn2:1', 'dn2:3', 'dn2:4', 'mn1:1', 'mn1:3', 'mn1:4']);
});

test('một bài đổi (thêm việc ở bài đầu) chỉ ghi hàng của bài ấy', async () => {
  const before = await db.prepare("SELECT sutta, row_no, priority FROM tasks WHERE sutta != 'dn1' ORDER BY id").all();
  page('dn1', [1, 1, 3, 1]); // hàng 2 thành việc mới, hàng 3 khó hơn
  const written = await load();
  assert.ok(written > 0 && written <= 8, `ghi ${written} dòng`); // 1 hàng mới + 1 hàng sửa, kể cả chỉ mục
  const after = await db.prepare("SELECT sutta, row_no, priority FROM tasks WHERE sutta != 'dn1' ORDER BY id").all();
  assert.deepEqual(after.results, before.results);
  assert.deepEqual((await queue()).slice(0, 3), ['dn1:1', 'dn1:2', 'dn1:4']);
  assert.equal(await load(), 0);
});

test('trang kinh đổi chữ Việt thì hàng chưa ai nhận theo chữ mới', async () => {
  const q = "SELECT vi FROM tasks WHERE sutta = 'mn1' AND row_no = 1";
  const current = (await db.prepare(q).first()).vi;
  await db.prepare("UPDATE tasks SET vi = 'chữ cũ' WHERE sutta = 'mn1' AND row_no = 1").run();
  assert.ok((await load()) > 0);
  assert.equal((await db.prepare(q).first()).vi, current);
  assert.equal(await load(), 0);
});

test('hàng ghi trong closed-tasks.tsv thì đóng và không nạp lại', async () => {
  const q = "SELECT status FROM tasks WHERE sutta = 'mn1' AND row_no = 1";
  mkdirSync(join(dir, 'data', 'dpt'), { recursive: true });
  writeFileSync(join(dir, 'data', 'dpt', 'closed-tasks.tsv'), '# ghi chú\nmn1\t1\t1.1\t2026-12-31\t-\n');
  assert.ok((await load()) > 0);
  assert.equal((await db.prepare(q).first()).status, 'done');
  assert.equal((await queue()).includes('mn1:1'), true);   // hàng còn trong bảng, chỉ đổi trạng thái
  assert.equal(await load(), 0);
});

test('dòng "*" trong closed-tasks.tsv đóng cả bài', async () => {
  writeFileSync(join(dir, 'data', 'dpt', 'closed-tasks.tsv'), 'mn1\t*\t-\t2026-12-31\t-\n');
  assert.ok((await load()) > 0);
  const left = await db.prepare("SELECT COUNT(*) AS n FROM tasks WHERE sutta = 'mn1' AND status != 'done'").first();
  assert.equal(left.n, 0);
  assert.equal(await load(), 0);
});

test('hàng đang có người giữ không bị sửa', async () => {
  await db.prepare("UPDATE tasks SET status = 'claimed' WHERE sutta = 'dn2' AND row_no = 1").run();
  page('dn2', [2, 0, 1, 1]);
  assert.equal(await load(), 0);
});

test('dòng "* *" đóng mọi bài, không nạp hàng nào', async () => {
  writeFileSync(join(dir, 'data', 'dpt', 'closed-tasks.tsv'), '*\t*\t-\t2026-12-31\t-\n');
  await load();
  const left = await db.prepare("SELECT COUNT(*) AS n FROM tasks WHERE kind = 'chinh_ta' AND status IN ('open','claimed')").first();
  assert.equal(left.n, 0);
  assert.equal(await load(), 0);
});
