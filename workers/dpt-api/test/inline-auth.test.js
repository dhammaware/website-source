// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Xác thực tại chỗ (B2): mã 6 số, Google một chạm, nhận đúng hàng. Chạy trên D1 cục bộ thật (miniflare), không mạng.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPlatformProxy } from 'wrangler';
import worker from '../src/index.js';
import { sha256, hmac } from '../src/lib.js';

const WORKER = fileURLToPath(new URL('..', import.meta.url));
let dir, proxy, db, seq = 0;
const BASE = { SITE_ORIGIN: 'https://dhammaware.org', ALLOWED_ORIGINS: 'https://dhammaware.org', RATE_PEPPER: 'pepper', DEV_MODE: '1',
  PHASE: 'D', INLINE_AUTH_FROM: '2026-01-01', GOOGLE_CLIENT_ID: 'gid.apps', GOOGLE_CLIENT_SECRET: 'gsecret' };
const E = (extra = {}) => ({ ...proxy.env, ...BASE, ...extra });
const NOW = () => Date.now();

async function call(path, body, { env = E(), cookie, headers = {} } = {}) {
  const req = new Request('https://dhammaware.org/api/dpt' + path, { method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://dhammaware.org', ...(cookie ? { Cookie: cookie } : {}), 'CF-Connecting-IP': `10.0.${seq >> 8 & 255}.${seq & 255}`, ...headers },
    body: JSON.stringify(body || {}) });
  const res = await worker.fetch(req, env, {});
  return { res, status: res.status, json: await res.json(), cookies: res.headers.getSetCookie() };
}
const cookieOf = (r, name) => { const c = r.cookies.find((x) => x.startsWith(name + '=')); return c ? c.split(';')[0] : null; };
const newEmail = () => `nguoi${++seq}@vi-du.org`;
const hasSession = (r) => !!cookieOf(r, '__Host-dpt') && !cookieOf(r, '__Host-dpt').endsWith('=');

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'dpt-ia-'));
  writeFileSync(join(dir, 'wrangler.json'), JSON.stringify({ name: 'ia-test', compatibility_date: '2026-11-01',
    d1_databases: [{ binding: 'DB', database_name: 'ia-test', database_id: 'ia-test' }] }));
  proxy = await getPlatformProxy({ configPath: join(dir, 'wrangler.json'), persist: false });
  db = proxy.env.DB;
  for (const f of readdirSync(join(WORKER, 'migrations')).sort()) {
    const stmts = readFileSync(join(WORKER, 'migrations', f), 'utf8').replace(/--[^\n]*/g, '').split(';').map((s) => s.trim()).filter(Boolean);
    for (const s of stmts) await db.prepare(s).run();
  }
});
after(async () => { await proxy?.dispose(); if (dir) rmSync(dir, { recursive: true, force: true }); });

// ---------- Mã 6 số ----------
test('cổng ngày: chưa đặt hoặc chưa tới ngày thì 404, không ghi gì', async () => {
  for (const env of [E({ INLINE_AUTH_FROM: '' }), E({ INLINE_AUTH_FROM: '2999-01-01' })]) {
    for (const p of ['/otp/send', '/otp/verify', '/gis/nonce', '/gis/token']) {
      const r = await call(p, { email: newEmail(), code: '123456' }, { env });
      assert.equal(r.status, 404, p); assert.equal(r.json.error, 'not_available');
    }
  }
});

test('Turnstile bắt buộc khi gửi mã: thiếu thì chặn trước khi chạm cơ sở dữ liệu', async () => {
  const before = (await db.prepare('SELECT COUNT(*) n FROM otp_codes').first()).n;
  const r = await call('/otp/send', { email: newEmail() }, { env: E({ DEV_MODE: '0', TURNSTILE_SECRET: 'x' }) });
  assert.equal(r.status, 400); assert.equal(r.json.error, 'turnstile_required');
  assert.equal((await db.prepare('SELECT COUNT(*) n FROM otp_codes').first()).n, before);
});

test('gửi mã rồi nhập đúng: email mới nhận thẻ để hỏi tên, rồi /signup tạo tài khoản; mã dùng một lần', async () => {
  const email = newEmail();
  const s = await call('/otp/send', { email });
  assert.equal(s.status, 200); assert.match(s.json.dev.code, /^[0-9]{6}$/);
  const row = await db.prepare('SELECT * FROM otp_codes').all();
  const dump = JSON.stringify(row.results);
  assert.ok(!dump.includes(email) && !dump.includes(s.json.dev.code), 'không lưu email hay mã ở dạng thường');
  const v = await call('/otp/verify', { email, code: s.json.dev.code });
  assert.equal(v.status, 200); assert.equal(v.json.need_name, true); assert.ok(v.json.token);
  assert.ok(!hasSession(v), 'chưa có tên thì chưa có tài khoản');
  assert.equal((await db.prepare('SELECT COUNT(*) n FROM volunteers WHERE email = ?').bind(email).first()).n, 0);
  const again = await call('/otp/verify', { email, code: s.json.dev.code });
  assert.equal(again.json.error, 'otp_invalid');
  const su = await call('/signup', { token: v.json.token, display_name: 'Người thử', public_name_ack: true });
  assert.equal(su.status, 200); assert.ok(hasSession(su));
  const me = await db.prepare('SELECT display_name, status FROM volunteers WHERE email = ?').bind(email).first();
  assert.equal(me.display_name, 'Người thử'); assert.equal(me.status, 'active');   // cổng mở: vào thẳng, không còn ba hàng mẫu (B5)
  // lần sau cùng email: vào thẳng
  const s2 = await call('/otp/send', { email });
  const v2 = await call('/otp/verify', { email, code: s2.json.dev.code });
  assert.equal(v2.json.signed_in, true); assert.ok(hasSession(v2));
});

test('gửi mã mới huỷ mã cũ chưa dùng', async () => {
  const email = newEmail();
  const a = (await call('/otp/send', { email })).json.dev.code;
  let b = (await call('/otp/send', { email })).json.dev.code;
  for (let i = 0; i < 20 && b === a; i++) { await db.prepare('DELETE FROM rate_events').run(); b = (await call('/otp/send', { email })).json.dev.code; }
  const bad = await call('/otp/verify', { email, code: a });
  assert.equal(bad.json.error, 'otp_invalid');
  assert.equal((await call('/otp/verify', { email, code: b })).json.need_name, true);
});

test('nhập sai 5 lần thì khoá, kể cả khi sau đó nhập đúng', async () => {
  const email = newEmail();
  const code = (await call('/otp/send', { email })).json.dev.code;
  const wrong = code === '000000' ? '111111' : '000000';
  for (let i = 1; i <= 5; i++) {
    const r = await call('/otp/verify', { email, code: wrong });
    assert.equal(r.json.error, 'otp_invalid'); assert.equal(r.json.tries_left, 5 - i);
  }
  const locked = await call('/otp/verify', { email, code });
  assert.equal(locked.status, 429); assert.equal(locked.json.error, 'otp_locked');
});

test('gửi dồn 30 lượt đoán song song: chỉ được so tối đa 5 lần', async () => {
  const email = newEmail();
  const code = (await call('/otp/send', { email })).json.dev.code;
  const env = E();
  await Promise.all(Array.from({ length: 30 }, (_, i) => { const guess = String(100000 + i); return guess === code ? null : call('/otp/verify', { email, code: guess }, { env }); }));
  const eh = await hmac('pepper', 'otp-email|' + email);
  const row = await db.prepare('SELECT attempts FROM otp_codes WHERE email_hash = ?').bind(eh).first();
  assert.equal(row.attempts, 5);
  assert.equal((await call('/otp/verify', { email, code })).json.error, 'otp_locked');
});

test('mã hết hạn sau 10 phút', async () => {
  const email = newEmail();
  const code = (await call('/otp/send', { email })).json.dev.code;
  const eh = await hmac('pepper', 'otp-email|' + email);
  await db.prepare('UPDATE otp_codes SET expires_at = ? WHERE email_hash = ?').bind(NOW() - 1000, eh).run();
  assert.equal((await call('/otp/verify', { email, code })).json.error, 'otp_expired');
});

test('giới hạn gửi theo email, theo mạng, và trần cứng mỗi ngày', async () => {
  const email = newEmail();
  for (let i = 0; i < 3; i++) assert.equal((await call('/otp/send', { email }, { headers: { 'CF-Connecting-IP': `9.9.9.${i}` } })).status, 200);
  assert.equal((await call('/otp/send', { email }, { headers: { 'CF-Connecting-IP': '9.9.9.9' } })).status, 429, 'quá 3 mã mỗi giờ cho một email');
  const ip = { 'CF-Connecting-IP': '8.8.8.8' };
  let last;
  for (let i = 0; i < 11; i++) last = await call('/otp/send', { email: newEmail() }, { headers: ip });
  assert.equal(last.status, 429, 'quá 10 mã mỗi giờ cho một mạng');
  await db.prepare('DELETE FROM rate_events').run();
  const capEnv = E({ OTP_DAILY_CAP: '2' });
  assert.equal((await call('/otp/send', { email: newEmail() }, { env: capEnv })).status, 200);
  assert.equal((await call('/otp/send', { email: newEmail() }, { env: capEnv })).status, 200);
  assert.equal((await call('/otp/send', { email: newEmail() }, { env: capEnv })).status, 429, 'trần cứng giữ hạn mức thư');
});

test('mã không dùng bộ đếm của thư thông báo', async () => {
  const before = (await db.prepare('SELECT COALESCE(SUM(sent_count),0) n FROM mail_counter').first()).n;
  await call('/otp/send', { email: newEmail() });
  assert.equal((await db.prepare('SELECT COALESCE(SUM(sent_count),0) n FROM mail_counter').first()).n, before);
});

test('email chưa có tài khoản, email bị chặn, tài khoản bị khoá: trả lời giống nhau, không ai vào được', async () => {
  const locked = newEmail();
  await db.prepare("INSERT INTO volunteers (display_name, email, role, status, created_at) VALUES ('Khoá', ?, 'ra_soat', 'locked', ?)").bind(locked, NOW()).run();
  const s = await call('/otp/send', { email: locked });
  assert.equal(s.status, 200); assert.equal(s.json.dev, undefined, 'không gửi thư cho tài khoản bị khoá');
  assert.equal((await call('/otp/verify', { email: locked, code: '123456' })).json.error, 'otp_invalid');
  const blocked = newEmail();
  await db.prepare('INSERT INTO blocked_emails (email_hash, created_at) VALUES (?, ?)').bind(await hmac('pepper', 'block|' + blocked), NOW()).run();
  const sb = await call('/otp/send', { email: blocked });
  assert.equal(sb.status, 200); assert.equal(sb.json.dev, undefined);
});

test('đóng tự đăng ký (giai đoạn A): email mới không nhận thư; tài khoản cũ vẫn vào được', async () => {
  const env = E({ PHASE: 'A' });
  const s = await call('/otp/send', { email: newEmail() }, { env });
  assert.equal(s.status, 200); assert.equal(s.json.dev, undefined);
  const email = newEmail();
  await db.prepare("INSERT INTO volunteers (display_name, email, role, status, created_at) VALUES ('Cũ', ?, 'ra_soat', 'active', ?)").bind(email, NOW()).run();
  const code = (await call('/otp/send', { email }, { env })).json.dev.code;
  assert.ok(hasSession(await call('/otp/verify', { email, code }, { env })));
});

// ---------- Google một chạm ----------
let gkey, jwk;
const b64u = (buf) => Buffer.from(buf).toString('base64url');
async function setupGoogle() {
  if (gkey) return;
  gkey = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  jwk = { ...(await crypto.subtle.exportKey('jwk', gkey.publicKey)), kid: 'k1' };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => String(url).startsWith('https://www.googleapis.com/oauth2/v3/certs')
    ? new Response(JSON.stringify({ keys: [jwk] }), { headers: { 'Content-Type': 'application/json' } }) : realFetch(url, init);
}
async function credential(over = {}) {
  await setupGoogle();
  const t = Math.floor(Date.now() / 1000);
  const claims = { iss: 'https://accounts.google.com', aud: 'gid.apps', sub: 'sub' + ++seq, iat: t, exp: t + 600, name: 'Tên Của Google', ...over };
  const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1' })), p = b64u(JSON.stringify(claims));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', gkey.privateKey, new TextEncoder().encode(h + '.' + p));
  return { jwt: `${h}.${p}.${b64u(sig)}`, claims };
}
async function openGis() {
  const n = await call('/gis/nonce', {});
  assert.equal(n.status, 200); assert.equal(n.json.client_id, 'gid.apps');
  const c = cookieOf(n, '__Host-dpt-gis'); assert.ok(c);
  assert.ok(n.cookies[0].includes('HttpOnly') && n.cookies[0].includes('Secure') && n.cookies[0].includes('SameSite=Lax') && n.cookies[0].includes('Max-Age=600'));
  return { nonce: n.json.nonce, cookie: c };
}

test('Google: người mới nhận thẻ hỏi tên, không tạo tài khoản tên rỗng, không lấy tên Google', async () => {
  const { nonce, cookie } = await openGis();
  const { jwt, claims } = await credential({ nonce });
  const r = await call('/gis/token', { credential: jwt }, { cookie });
  assert.equal(r.status, 200); assert.equal(r.json.need_name, true); assert.ok(r.json.token);
  assert.ok(!hasSession(r));
  assert.ok(r.cookies.some((c) => c.startsWith('__Host-dpt-gis=;') && c.includes('Max-Age=0')), 'xoá cookie tạm');
  const tok = await db.prepare('SELECT email, display_name, id_hash, provider FROM signup_tokens WHERE token_hash = ?').bind(await sha256(r.json.token)).first();
  assert.equal(tok.display_name, null); assert.equal(tok.email, ''); assert.equal(tok.provider, 'google');
  assert.equal(tok.id_hash, await hmac('pepper', 'oidc|google|' + claims.sub));
  const su = await call('/signup', { token: r.json.token, display_name: 'Tự đặt tên', public_name_ack: true });
  assert.ok(hasSession(su));
  assert.equal((await db.prepare('SELECT display_name FROM volunteers WHERE id = (SELECT volunteer_id FROM identities WHERE id_hash = ?)').bind(tok.id_hash).first()).display_name, 'Tự đặt tên');
  // lần sau: vào thẳng
  const g2 = await openGis();
  const c2 = await credential({ nonce: g2.nonce, sub: claims.sub });
  const r2 = await call('/gis/token', { credential: c2.jwt }, { cookie: g2.cookie });
  assert.equal(r2.json.signed_in, true); assert.ok(hasSession(r2));
});

test('Google: nonce dùng một lần, phải đúng trình duyệt, đúng nonce, đúng aud, chưa hết hạn', async () => {
  const g = await openGis();
  const ok = await credential({ nonce: g.nonce });
  assert.equal((await call('/gis/token', { credential: ok.jwt }, { cookie: g.cookie })).status, 200);
  assert.equal((await call('/gis/token', { credential: ok.jwt }, { cookie: g.cookie })).json.error, 'state_expired', 'dùng lại thì từ chối');
  const g2 = await openGis(); const c2 = await credential({ nonce: g2.nonce });
  assert.equal((await call('/gis/token', { credential: c2.jwt })).json.error, 'state_mismatch', 'không có cookie');
  const g3 = await openGis(); const c3 = await credential({ nonce: g3.nonce });
  assert.equal((await call('/gis/token', { credential: c3.jwt }, { cookie: '__Host-dpt-gis=' + 'x'.repeat(40) })).json.error, 'state_expired', 'cookie của trình duyệt khác');
  const g4 = await openGis(); const c4 = await credential({ nonce: 'nonce-khac' });
  assert.equal((await call('/gis/token', { credential: c4.jwt }, { cookie: g4.cookie })).json.error, 'bad_nonce');
  const g5 = await openGis(); const c5 = await credential({ nonce: g5.nonce, aud: 'khac' });
  assert.equal((await call('/gis/token', { credential: c5.jwt }, { cookie: g5.cookie })).json.error, 'bad_audience');
  const g6 = await openGis(); const c6 = await credential({ nonce: g6.nonce, exp: Math.floor(Date.now() / 1000) - 3600 });
  assert.equal((await call('/gis/token', { credential: c6.jwt }, { cookie: g6.cookie })).json.error, 'id_token_expired');
  const g7 = await openGis(); const c7 = await credential({ nonce: g7.nonce });
  const bad = c7.jwt.slice(0, -4) + 'AAAA';
  assert.equal((await call('/gis/token', { credential: bad }, { cookie: g7.cookie })).json.error, 'bad_signature');
});

test('Google: email đã xác minh trùng tài khoản cũ thì nối vào; email chưa xác minh thì không', async () => {
  const email = newEmail();
  const vid = (await db.prepare("INSERT INTO volunteers (display_name, email, role, status, created_at) VALUES ('Có sẵn', ?, 'ra_soat', 'active', ?) RETURNING id").bind(email, NOW()).first()).id;
  const g = await openGis(); const c = await credential({ nonce: g.nonce, email, email_verified: false });
  const r = await call('/gis/token', { credential: c.jwt }, { cookie: g.cookie });
  assert.equal(r.json.need_name, true, 'email chưa xác minh: không nối');
  const g2 = await openGis(); const c2 = await credential({ nonce: g2.nonce, email, email_verified: true });
  const r2 = await call('/gis/token', { credential: c2.jwt }, { cookie: g2.cookie });
  assert.equal(r2.json.signed_in, true); assert.ok(hasSession(r2));
  assert.equal((await db.prepare('SELECT volunteer_id v FROM identities WHERE id_hash = ?').bind(await hmac('pepper', 'oidc|google|' + c2.claims.sub)).first()).v, vid);
});

test('Google: tài khoản bị khoá không vào được; tự đăng ký đóng thì người mới bị từ chối', async () => {
  const g = await openGis(); const c = await credential({ nonce: g.nonce });
  const idHash = await hmac('pepper', 'oidc|google|' + c.claims.sub);
  const vid = (await db.prepare("INSERT INTO volunteers (display_name, role, status, created_at) VALUES ('K', 'ra_soat', 'locked', ?) RETURNING id").bind(NOW()).first()).id;
  await db.prepare("INSERT INTO identities (id_hash, provider, volunteer_id, created_at, last_used_at) VALUES (?, 'google', ?, ?, ?)").bind(idHash, vid, NOW(), NOW()).run();
  const r = await call('/gis/token', { credential: c.jwt }, { cookie: g.cookie });
  assert.equal(r.status, 403); assert.equal(r.json.error, 'locked'); assert.ok(!hasSession(r));
  const env = E({ PHASE: 'A' });
  const n = await call('/gis/nonce', {}, { env });
  const c2 = await credential({ nonce: n.json.nonce });
  const r2 = await call('/gis/token', { credential: c2.jwt }, { env, cookie: cookieOf(n, '__Host-dpt-gis') });
  assert.equal(r2.json.error, 'invite_required');
});

test('Google: khoá vì làm hỏng giữ lại danh tính hãng, nên không đăng nhập hay đăng ký lại được bằng cùng tài khoản Google', async () => {
  const g = await openGis(); const c = await credential({ nonce: g.nonce, email: 'pha@vi-du.org', email_verified: true });
  const r = await call('/gis/token', { credential: c.jwt }, { cookie: g.cookie });
  const su = await call('/signup', { token: r.json.token, display_name: 'Sẽ bị khoá', public_name_ack: true });
  assert.ok(hasSession(su));
  const idHash = await hmac('pepper', 'oidc|google|' + c.claims.sub);
  const vid = (await db.prepare('SELECT volunteer_id v FROM identities WHERE id_hash = ?').bind(idHash).first()).v;
  // Quản trị khoá bằng đường thật (lockVolunteer, lý do pha_hoai): email xoá, danh tính hãng giữ nguyên
  const admin = await volunteer(); await db.prepare("UPDATE volunteers SET role = 'quan_tri' WHERE id = ?").bind(admin.id).run();
  assert.equal((await call('/admin/volunteers/' + vid, { action: 'lock', reason: 'pha_hoai' }, { cookie: admin.cookie })).status, 200);
  assert.equal((await db.prepare('SELECT COUNT(*) n FROM identities WHERE id_hash = ?').bind(idHash).first()).n, 1, 'danh tính hãng còn giữ');
  for (const withEmail of [true, false]) {   // có hay không có email Google đi kèm
    const g2 = await openGis(); const c2 = await credential({ nonce: g2.nonce, sub: c.claims.sub, ...(withEmail ? { email: 'pha@vi-du.org', email_verified: true } : {}) });
    const r2 = await call('/gis/token', { credential: c2.jwt }, { cookie: g2.cookie });
    assert.equal(r2.status, 403); assert.equal(r2.json.error, 'locked'); assert.ok(!hasSession(r2));
  }
});

test('mã 6 số: tài khoản đăng ký bằng email bị khoá vì làm hỏng thì email không nhận được mã nữa (mã băm email trong blocked_emails)', async () => {
  const email = newEmail();
  const code = (await call('/otp/send', { email })).json.dev.code;
  const v = await call('/otp/verify', { email, code });
  assert.ok(hasSession(await call('/signup', { token: v.json.token, display_name: 'Email sẽ bị chặn', public_name_ack: true })));
  const vid = (await db.prepare('SELECT id FROM volunteers WHERE email = ?').bind(email).first()).id;
  const admin = await volunteer(); await db.prepare("UPDATE volunteers SET role = 'quan_tri' WHERE id = ?").bind(admin.id).run();
  assert.equal((await call('/admin/volunteers/' + vid, { action: 'lock', reason: 'pha_hoai' }, { cookie: admin.cookie })).status, 200);
  assert.equal((await db.prepare('SELECT email FROM volunteers WHERE id = ?').bind(vid).first()).email, null);
  await db.prepare('DELETE FROM rate_events').run();
  const again = await call('/otp/send', { email });
  assert.equal(again.status, 200); assert.equal(again.json.dev, undefined, 'không gửi mã cho email đã bị chặn');
});

test('dọn hằng ngày xoá mã tạm cũ hơn 2 ngày, giữ mã còn mới', async () => {
  await db.prepare("INSERT OR REPLACE INTO otp_codes (email_hash, code_hash, created_at, expires_at) VALUES ('cu', 'x', 0, ?), ('moi', 'x', 0, ?)")
    .bind(NOW() - 3 * 86400000, NOW() - 3600000).run();
  const left = async () => (await db.prepare("SELECT email_hash h FROM otp_codes WHERE email_hash IN ('cu','moi') ORDER BY h").all()).results.map((x) => x.h);
  const crons = { DIGEST_CRON: '15 1 * * 1', NOTIFY_CRON: '20 18 * * *', NOTIFY_FROM: '' };
  await worker.scheduled({ cron: '5 * * * *' }, E(crons), { waitUntil() {} });
  assert.deepEqual(await left(), ['cu', 'moi'], 'lịch đã gỡ không chạy việc hằng ngày');
  await worker.scheduled({ cron: crons.NOTIFY_CRON }, E(crons), { waitUntil() {} });
  assert.deepEqual(await left(), ['moi']);
});

// ---------- Nhận đúng hàng ----------
async function volunteer({ newcomer = 0, status = 'active' } = {}) {
  const v = await db.prepare("INSERT INTO volunteers (display_name, role, status, newcomer, activated_at, created_at) VALUES (?, 'ra_soat', ?, ?, ?, ?) RETURNING id")
    .bind('V' + ++seq, status, newcomer, NOW(), NOW()).first();
  const sid = 'sid' + seq + 'x'.repeat(30);
  await db.prepare('INSERT INTO sessions (id_hash, volunteer_id, created_at, expires_at, refreshed_at) VALUES (?, ?, ?, ?, ?)').bind(await sha256(sid), v.id, NOW(), NOW() + 1e9, NOW()).run();
  return { id: v.id, cookie: '__Host-dpt=' + sid };
}
async function task(sutta, label, row_no, over = {}) {
  const t = { kind: 'chinh_ta', status: 'open', ...over };
  return (await db.prepare('INSERT INTO tasks (sutta, row_no, row_label, kind, pali, vi, status, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(sutta, row_no, label, t.kind, 'evaṁ me sutaṁ', 'như vầy', t.status, NOW()).first()).id;
}
test('cổng ngày: ngày sai lịch ra NaN thì cổng vẫn khoá, không tự mở', async () => {
  for (const bad of ['2026-13-45', '2026-02-30x', 'mai', '2026-1-1']) {
    assert.equal((await call('/otp/send', { email: newEmail() }, { env: E({ INLINE_AUTH_FROM: bad }) })).status, 404, bad);
  }
});

test('gõ sai định dạng email không tốn lượt Turnstile (kiểm email trước)', async () => {
  const r = await call('/otp/send', { email: 'khong-phai-email' }, { env: E({ DEV_MODE: '0', TURNSTILE_SECRET: 'x' }) });
  assert.equal(r.status, 400); assert.equal(r.json.error, 'email_invalid');
});

const claim = (u, sutta, row_label, extra = {}) => call('/tasks/claim-row', { sutta, row_label, ...extra }, { cookie: u.cookie });

test('nhận đúng hàng cũng đi qua cổng ngày: chưa tới ngày thì 404 dù đã đăng nhập, không giữ chỗ', async () => {
  const u = await volunteer(); const id = await task('dn8', '1.1', 1);
  for (const env of [E({ INLINE_AUTH_FROM: '' }), E({ INLINE_AUTH_FROM: '2999-01-01' }), E({ INLINE_AUTH_FROM: '2026-13-45' })]) {
    const r = await call('/tasks/claim-row', { sutta: 'dn8', row_label: '1.1' }, { cookie: u.cookie, env });
    assert.equal(r.status, 404); assert.equal(r.json.error, 'not_available');
  }
  assert.equal((await db.prepare('SELECT status FROM tasks WHERE id = ?').bind(id).first()).status, 'open');
});

test('nhận đúng hàng: giữ 30 phút, nhận lại thì gia hạn, nhả hàng khác đang giữ', async () => {
  const u = await volunteer();
  const a = await task('dn2', '6.1', 1), b = await task('dn2', '6.2', 2);
  const r = await claim(u, 'dn2', '6.1');
  assert.equal(r.status, 200); assert.equal(r.json.task.row, '6.1'); assert.ok(r.json.task.claim_expires > NOW() + 29 * 60000);
  assert.equal((await claim(u, 'dn2', '6.1')).status, 200, 'nhận lại chính hàng mình giữ');
  assert.equal((await claim(u, 'dn2', '6.2')).status, 200);
  assert.equal((await db.prepare('SELECT status FROM tasks WHERE id = ?').bind(a).first()).status, 'open', 'hàng cũ được nhả');
  assert.equal((await db.prepare('SELECT claimed_by c FROM tasks WHERE id = ?').bind(b).first()).c, u.id);
  const held = await call('/tasks/next', {}, { cookie: u.cookie });
  assert.equal(held.json.task.row, '6.2', '/tasks/next trả đúng hàng đang giữ');
});

test('nhận đúng hàng: mã lỗi rõ cho hàng đang có người giữ, đã xong, đã báo lệch, không có, đã gửi, mơ hồ', async () => {
  const u = await volunteer(), o = await volunteer();
  await task('mn9', '1.1', 1, { status: 'claimed' });
  await db.prepare('UPDATE tasks SET claimed_by = ?, claim_expires = ? WHERE sutta = ? AND row_no = 1').bind(o.id, NOW() + 60000, 'mn9').run();
  let r = await claim(u, 'mn9', '1.1'); assert.equal(r.status, 409); assert.equal(r.json.error, 'row_taken');
  await db.prepare('UPDATE tasks SET claim_expires = ? WHERE sutta = ? AND row_no = 1').bind(NOW() - 1, 'mn9').run();
  assert.equal((await claim(u, 'mn9', '1.1')).status, 200, 'giữ chỗ quá hạn thì nhận được');
  await task('mn9', '2.1', 2, { status: 'done' });
  assert.equal((await claim(o, 'mn9', '2.1')).json.error, 'row_done');
  const fl = await task('mn9', '3.1', 3);
  await db.prepare("INSERT INTO ghep_loi (task_id, volunteer_id, kieu, trang_thai, created_at) VALUES (?, ?, 'khac', 'cho', ?)").bind(fl, o.id, NOW()).run();
  assert.equal((await claim(u, 'mn9', '3.1')).json.error, 'row_flagged');
  assert.equal((await claim(u, 'mn9', '9.9')).status, 404);
  await task('mn9', '4.1', 4, { kind: 'ghep_doan' });
  assert.equal((await claim(u, 'mn9', '4.1')).json.error, 'row_not_found', 'chỉ hàng chinh_ta');
  const sub = await task('mn9', '5.1', 5);
  await db.prepare("INSERT INTO submissions (task_id, volunteer_id, decision, created_at) VALUES (?, ?, 'keep', ?)").bind(sub, u.id, NOW()).run();
  assert.equal((await claim(u, 'mn9', '5.1')).json.error, 'already_submitted');
  await task('mn9', '—', 6); await task('mn9', '—', 7);
  assert.equal((await claim(u, 'mn9', '—')).json.error, 'row_ambiguous');
  assert.equal((await claim(u, 'mn9', '—', { row_no: 7 })).status, 200);
  assert.equal((await claim(u, 'mn9!', '1.1')).status, 400);
  assert.equal((await call('/tasks/claim-row', { sutta: 'mn9', row_label: '1.1' })).status, 401, 'phải đăng nhập');
});

test('nhận đúng hàng: người mới đủ trần hàng chờ thì bị chặn như /tasks/next; hai người tranh một hàng chỉ một người được', async () => {
  const n = await volunteer({ newcomer: 1 });
  for (let i = 0; i < 10; i++) {
    const t = await task('sn9', 'x' + i, 100 + i);
    await db.prepare("INSERT INTO submissions (task_id, volunteer_id, decision, created_at) VALUES (?, ?, 'keep', ?)").bind(t, n.id, NOW()).run();
  }
  await task('sn9', 'y1', 200);
  const r = await claim(n, 'sn9', 'y1');
  assert.equal(r.status, 429); assert.equal(r.json.error, 'newcomer_wait'); assert.equal(r.json.waiting, 10);
  await task('sn9', 'z1', 300);
  const [p, q] = [await volunteer(), await volunteer()];
  const res = await Promise.all([claim(p, 'sn9', 'z1'), claim(q, 'sn9', 'z1')]);
  assert.deepEqual(res.map((x) => x.status).sort(), [200, 409]);
});

// ---------- B5: người mới vào thẳng 'active' khi cổng mở; cổng đóng thì giữ 'trial' như cũ ----------
async function signupVia(env) {
  const email = newEmail();
  const s = await call('/otp/send', { email }, { env });
  const code = s.json.dev && s.json.dev.code;
  if (!code) return null;
  const v = await call('/otp/verify', { email, code }, { env });
  const su = await call('/signup', { token: v.json.token, display_name: 'Tên thử ' + seq, public_name_ack: true }, { env });
  assert.equal(su.status, 200);
  return db.prepare('SELECT status, newcomer, activated_at FROM volunteers WHERE email = ?').bind(email).first();
}
test('/signup khi cổng đã mở: vào thẳng active, newcomer = 1, có ngày kích hoạt (không còn ba hàng mẫu)', async () => {
  const v = await signupVia(E());
  assert.equal(v.status, 'active'); assert.equal(v.newcomer, 1); assert.ok(v.activated_at > 0);
});
test('/signup khi cổng chưa tới ngày: giữ trial như cũ, newcomer = 0', async () => {
  // Đường cũ (/register) vẫn chạy khi cổng đóng; dùng thẻ bắt đầu cũ: /login gửi thẻ vào việc cho email chưa có tài khoản.
  const email = newEmail(), env = E({ INLINE_AUTH_FROM: '2999-01-01' });
  const tok = 'T'.repeat(40);
  await db.prepare('INSERT INTO signup_tokens (token_hash, email, display_name, created_at, expires_at) VALUES (?, ?, NULL, ?, ?)')
    .bind(await sha256(tok), email, NOW(), NOW() + 3600000).run();
  const su = await call('/signup', { token: tok, display_name: 'Cổng đóng', public_name_ack: true }, { env });
  assert.equal(su.status, 200);
  const v = await db.prepare('SELECT status, newcomer, activated_at FROM volunteers WHERE email = ?').bind(email).first();
  assert.equal(v.status, 'trial'); assert.equal(v.newcomer, 0); assert.equal(v.activated_at, null);
});
test('/me báo inline_open theo cổng', async () => {
  const get = async (env) => (await (await worker.fetch(new Request('https://dhammaware.org/api/dpt/me', { headers: { Origin: 'https://dhammaware.org' } }), env, {})).json()).inline_open;
  assert.equal(await get(E()), true);
  assert.equal(await get(E({ INLINE_AUTH_FROM: '' })), false);
  assert.equal(await get(E({ INLINE_AUTH_FROM: '2999-01-01' })), false);
});
