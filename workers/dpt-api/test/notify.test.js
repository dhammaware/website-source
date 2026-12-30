// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Kiểm thử thư thông báo hằng ngày trên SQLite thật (node:sqlite, đủ migration) và Brevo giả.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { notifyDaily, unsubToken, readUnsubToken, unsubscribeRoute, notifyFromMs } from '../src/notify.js';

const H = 3600000, DAY = 24 * H;
const FROM = Date.parse('2026-12-20T00:00:00+07:00');

function open() {
  const d = new DatabaseSync(':memory:');
  for (const f of readdirSync(new URL('../migrations/', import.meta.url)).filter(x => x.endsWith('.sql')).sort())
    d.exec(readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8'));
  return d;
}
// Bọc node:sqlite cho giống D1 (prepare, bind, all, first, run).
function d1(db) {
  return { prepare(sql) {
    let args = []; const st = db.prepare(sql);
    const o = { bind(...a) { args = a; return o; },
      async all() { return { results: st.all(...args) }; },
      async first() { return st.get(...args) ?? null; },
      async run() { const r = st.run(...args); return { meta: { changes: Number(r.changes) } }; } };
    return o; } };
}
function mailbox() {
  const sent = [];
  globalThis.fetch = async (url, init) => { sent.push(JSON.parse(init.body)); return { ok: true, status: 201 }; };
  return sent;
}
function setup(extraEnv = {}) {
  const raw = open();
  const env = { DB: d1(raw), BREVO_API_KEY: 'x', RATE_PEPPER: 'pepper', SITE_ORIGIN: 'https://dhammaware.org', NOTIFY_FROM: '2026-12-20', ...extraEnv };
  return { raw, env };
}
let seq = 0;
function vol(raw, name, email, role = 'ra_soat', extra = '') {
  raw.prepare(`INSERT INTO volunteers (display_name, email, role, status, created_at, activated_at ${extra ? ', ' + extra.split('=')[0] : ''}) VALUES (?,?,?,'active',0,0 ${extra ? ', ' + extra.split('=')[1] : ''})`).run(name, email, role);
  return Number(raw.prepare('SELECT last_insert_rowid() AS id').get().id);
}
function sub(raw, vid, status, createdAt, reviewedAt, decision = 'change') {
  seq++;
  raw.prepare("INSERT INTO tasks (sutta,row_no,row_label,kind,pali,vi,status,updated_at) VALUES ('mn1',?,?, 'chinh_ta','p','v','submitted',0)").run(seq, String(seq));
  const tid = Number(raw.prepare('SELECT last_insert_rowid() AS id').get().id);
  raw.prepare('INSERT INTO submissions (task_id,volunteer_id,decision,status,created_at,reviewed_at) VALUES (?,?,?,?,?,?)').run(tid, vid, decision, status, createdAt, reviewedAt);
}

test('liên kết tắt ký HMAC: đúng thì đọc được id, sửa một ký tự thì hỏng', async () => {
  const env = { RATE_PEPPER: 'pepper' };
  const t = await unsubToken(env, 42);
  assert.equal(await readUnsubToken(env, t), 42);
  assert.equal(await readUnsubToken(env, t.slice(0, -1) + (t.endsWith('0') ? '1' : '0')), null);
  assert.equal(await readUnsubToken(env, '43.' + t.split('.')[1]), null);
  assert.equal(await readUnsubToken({ RATE_PEPPER: 'khác' }, t), null);
  assert.equal(await readUnsubToken(env, ''), null);
});

test('NOTIFY_FROM trống hoặc chưa tới ngày: không gửi thư nào', async () => {
  const { raw, env } = setup(); const sent = mailbox();
  const a = vol(raw, 'An', 'an@vi-du.org'); sub(raw, a, 'accepted', FROM + H, FROM + 2 * H);
  assert.equal(notifyFromMs({}), null);
  assert.equal((await notifyDaily({ ...env, NOTIFY_FROM: '' }, FROM + DAY)).skipped, true);
  assert.equal((await notifyDaily(env, FROM - H)).skipped, true);
  assert.equal(sent.length, 0);
});

test('thư kết quả: chỉ hàng được xét từ ngày áp dụng; một thư mỗi ngày; có List-Unsubscribe-Post', async () => {
  const { raw, env } = setup(); const sent = mailbox();
  const a = vol(raw, 'An', 'an@vi-du.org');
  sub(raw, a, 'accepted', FROM - 5 * DAY, FROM - 4 * DAY);     // trước ngày áp dụng: không tính
  const now = FROM + DAY;
  assert.equal((await notifyDaily(env, now)).results, 0);
  sub(raw, a, 'accepted', FROM + H, FROM + 2 * H);
  sub(raw, a, 'returned', FROM + H, FROM + 3 * H);
  const r = await notifyDaily(env, now + H);
  assert.equal(r.results, 1); assert.equal(sent.length, 1);
  const m = sent[0];
  assert.equal(m.to[0].email, 'an@vi-du.org');
  assert.match(m.textContent, /2 hàng đã được người kiểm xem/);
  assert.match(m.textContent, /1 hàng được giữ/);
  assert.match(m.textContent, /1 hàng được trả lại/);
  assert.match(m.textContent, /dpt\/contribute\/#history/);
  assert.doesNotMatch(m.textContent, /!/);
  assert.match(m.headers['List-Unsubscribe'], /^<https:\/\/dhammaware\.org\/api\/dpt\/notify\/off\?t=\d+\.[0-9a-f]{32}>$/);
  assert.equal(m.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  // Cùng ngày không gửi lại, dù có việc mới.
  sub(raw, a, 'accepted', FROM + 2 * H, now + 2 * H);
  assert.equal((await notifyDaily(env, now + 3 * H)).results, 0);
  assert.equal(sent.length, 1);
  // Hôm sau có việc mới thì gửi thư thứ hai, chỉ tính phần mới.
  assert.equal((await notifyDaily(env, now + DAY + 4 * H)).results, 1);
  assert.match(sent[1].textContent, /1 hàng đã được người kiểm xem/);
  assert.doesNotMatch(sent[1].textContent, /được trả lại/);
});

test('người đã tắt, tài khoản không có email: không nhận thư', async () => {
  const { raw, env } = setup(); const sent = mailbox();
  const a = vol(raw, 'An', 'an@vi-du.org'); const b = vol(raw, 'Bình', null);
  sub(raw, a, 'accepted', FROM + H, FROM + 2 * H); sub(raw, b, 'accepted', FROM + H, FROM + 2 * H);
  raw.prepare('UPDATE volunteers SET notify_off = 1 WHERE id = ?').run(a);
  await notifyDaily(env, FROM + DAY);
  assert.equal(sent.length, 0);
});

test('trần mỗi ngày: vượt trần thì dừng, không gửi thêm', async () => {
  const { raw, env } = setup({ NOTIFY_DAILY_CAP: '1' }); const sent = mailbox();
  for (const n of ['a', 'b', 'c']) { const v = vol(raw, n.toUpperCase(), n + '@vi-du.org'); sub(raw, v, 'accepted', FROM + H, FROM + 2 * H); }
  const r = await notifyDaily(env, FROM + DAY);
  assert.equal(sent.length, 1); assert.equal(r.capped, true);
  assert.equal(raw.prepare('SELECT sent_count AS n FROM mail_counter').get().n, 1);
  // Hôm sau còn lại hai người, trần 1 thì gửi một người nữa.
  await notifyDaily(env, FROM + 2 * DAY);
  assert.equal(sent.length, 2);
});

test('gửi lỗi thì trả lại suất và không đánh dấu đã báo', async () => {
  const { raw, env } = setup();
  globalThis.fetch = async () => ({ ok: false, status: 500 });
  const a = vol(raw, 'An', 'an@vi-du.org'); sub(raw, a, 'accepted', FROM + H, FROM + 2 * H);
  await notifyDaily(env, FROM + DAY);
  assert.equal(raw.prepare('SELECT sent_count AS n FROM mail_counter').get().n, 0);
  assert.equal(raw.prepare('SELECT notified_at AS t FROM volunteers WHERE id = ?').get(a).t, null);
  const sent = mailbox();
  await notifyDaily(env, FROM + DAY + H);
  assert.equal(sent.length, 1);
});

test('người mới: thư có tiến độ giai đoạn làm quen', async () => {
  const { raw, env } = setup(); const sent = mailbox();
  const a = vol(raw, 'An', 'an@vi-du.org', 'ra_soat', 'newcomer=1');
  for (let i = 0; i < 3; i++) sub(raw, a, 'accepted', FROM + H, FROM + 2 * H + i);
  await notifyDaily(env, FROM + DAY);
  assert.match(sent[0].textContent, /Giai đoạn làm quen: .*3 hàng được giữ \(đã xem 3\)/);
});

test('hàng chờ: người kiểm nhận thư khi có hàng mới, không có tên hay email người gửi; người mới đủ 10 hàng được nêu', async () => {
  const { raw, env } = setup(); const sent = mailbox();
  const k = vol(raw, 'Kiểm', 'kiem@vi-du.org', 'kiem_duyet');
  const n = vol(raw, 'Tên Bí Mật', 'bimat@vi-du.org', 'ra_soat', 'newcomer=1');
  assert.equal((await notifyDaily(env, FROM + DAY)).queue, 0);           // chưa có hàng chờ: không gửi
  for (let i = 0; i < 10; i++) sub(raw, n, 'pending', FROM + H + i, null);
  const r = await notifyDaily(env, FROM + DAY);
  assert.equal(r.queue, 1);
  const m = sent.find(x => x.to[0].email === 'kiem@vi-du.org');
  assert.match(m.textContent, /10 hàng mới chờ xem/);
  assert.match(m.textContent, /đã đủ 10 hàng chờ/);
  assert.doesNotMatch(m.textContent + m.htmlContent, /Tên Bí Mật|bimat@/);
  assert.ok(m.headers['List-Unsubscribe']);
  // Không có hàng mới sau lần báo thì không gửi lại.
  sent.length = 0;
  assert.equal((await notifyDaily(env, FROM + 2 * DAY)).queue, 0);
  sub(raw, n, 'pending', FROM + 2 * DAY + 5, null);
  // người mới đã ở mức 10+ hàng nhưng có hàng mới: báo.
  assert.equal((await notifyDaily(env, FROM + 3 * DAY)).queue, 1);
});

test('NOTIFY_TO: địa chỉ vận hành nhận thư gom nhịp một lần cho mỗi đợt hàng mới, không có liên kết tắt', async () => {
  const { raw, env } = setup({ NOTIFY_TO: 'van-hanh@vi-du.org' }); const sent = mailbox();
  const a = vol(raw, 'An', null); sub(raw, a, 'pending', FROM + H, null);
  assert.equal((await notifyDaily(env, FROM + DAY)).queue, 1);
  assert.equal(sent[0].to[0].email, 'van-hanh@vi-du.org');
  assert.equal(sent[0].headers, undefined);
  assert.equal((await notifyDaily(env, FROM + 2 * DAY)).queue, 0);
});

test('trang tắt thư: GET chỉ hiện nút, POST mới tắt; liên kết sai thì 400', async () => {
  const { raw, env } = setup();
  const a = vol(raw, 'An', 'an@vi-du.org');
  const t = await unsubToken(env, a);
  const url = new URL('https://dhammaware.org/api/dpt/notify/off?t=' + t);
  const g = await unsubscribeRoute(new Request(url), env, url);
  assert.equal(g.status, 200); assert.match(await g.text(), /<form method="post"/);
  assert.equal(raw.prepare('SELECT notify_off AS n FROM volunteers WHERE id = ?').get(a).n, 0);
  assert.match(g.headers.get('content-type'), /text\/html/);
  const p = await unsubscribeRoute(new Request(url, { method: 'POST', body: 'List-Unsubscribe=One-Click', headers: { 'content-type': 'application/x-www-form-urlencoded' } }), env, url);
  assert.equal(p.status, 200);
  assert.equal(raw.prepare('SELECT notify_off AS n FROM volunteers WHERE id = ?').get(a).n, 1);
  const bad = new URL('https://dhammaware.org/api/dpt/notify/off?t=1.' + '0'.repeat(32));
  assert.equal((await unsubscribeRoute(new Request(bad, { method: 'POST' }), env, bad)).status, 400);
});

test('wrangler.jsonc không chứa NOTIFY_TO (chỉ đặt bằng wrangler secret)', () => {
  const j = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  assert.doesNotMatch(j, /"NOTIFY_TO"\s*:/);
});
