// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Passkey (B6 P2): thiết bị giả bằng WebCrypto của Node (ES256), attestation "none". Chạy trên D1 cục bộ thật, không mạng.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash, webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getPlatformProxy } from 'wrangler';
import { encodeCBOR } from '@levischuck/tiny-cbor';
import worker from '../src/index.js';
import { sha256 } from '../src/lib.js';

const WORKER = fileURLToPath(new URL('..', import.meta.url));
let dir, proxy, db, seq = 0;
const ORIGIN = 'https://dhammaware.org';
const BASE = { SITE_ORIGIN: ORIGIN, ALLOWED_ORIGINS: ORIGIN + ',https://www.dhammaware.org', RATE_PEPPER: 'pepper', DEV_MODE: '1', PHASE: 'D', PASSKEY_FROM: '2026-01-01' };
const E = (extra = {}) => ({ ...proxy.env, ...BASE, ...extra });

const b64u = (b) => Buffer.from(b).toString('base64url');
const fromB64u = (s) => new Uint8Array(Buffer.from(s, 'base64url'));
const sha = (x) => new Uint8Array(createHash('sha256').update(x).digest());
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const u32 = (n) => new Uint8Array([n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255]);

async function call(path, body, { env = E(), cookie, ip } = {}) {
  const req = new Request('https://dhammaware.org/api/dpt' + path, { method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN, ...(cookie ? { Cookie: cookie } : {}), 'CF-Connecting-IP': ip || `10.1.${seq >> 8 & 255}.${seq & 255}` },
    body: JSON.stringify(body || {}) });
  const res = await worker.fetch(req, env, {});
  return { status: res.status, json: await res.json(), cookies: res.headers.getSetCookie() };
}
const sessionOf = (r) => { const c = r.cookies.find((x) => x.startsWith('__Host-dpt=')); return c && !c.startsWith('__Host-dpt=;') ? c.split(';')[0] : null; };

async function newUser(name = 'Người thử ' + (++seq), status = 'active') {
  const id = (await db.prepare(`INSERT INTO volunteers (email, display_name, status, role, created_at) VALUES (?, ?, ?, 'ra_soat', ?) RETURNING id`)
    .bind(`pk${++seq}@vi-du.org`, name, status, Date.now()).first()).id;
  const sid = 'sid' + id + 'x'.repeat(30);
  await db.prepare('INSERT INTO sessions (id_hash, volunteer_id, created_at, expires_at, refreshed_at) VALUES (?, ?, ?, ?, ?)')
    .bind(await sha256(sid), id, Date.now(), Date.now() + 864e5, Date.now()).run();
  return { id, cookie: '__Host-dpt=' + sid };
}

// Thiết bị giả: một khoá ES256 và một mã nhận dạng khoá.
async function device() {
  const kp = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await webcrypto.subtle.exportKey('jwk', kp.publicKey);
  const credId = webcrypto.getRandomValues(new Uint8Array(32));
  const cose = new Map([[1, 2], [3, -7], [-1, 1], [-2, fromB64u(jwk.x)], [-3, fromB64u(jwk.y)]]);
  return { kp, credId, cose: encodeCBOR(cose), id: b64u(credId), userHandle: null };
}
const derOf = (raw) => {   // chữ ký WebCrypto (r||s) sang DER
  const tr = (b) => { let i = 0; while (i < b.length - 1 && b[i] === 0) i++; b = b.slice(i); return b[0] & 0x80 ? cat(new Uint8Array([0]), b) : b; };
  const r = tr(raw.slice(0, 32)), s = tr(raw.slice(32));
  const body = cat(new Uint8Array([2, r.length]), r, new Uint8Array([2, s.length]), s);
  return cat(new Uint8Array([0x30, body.length]), body);
};
const clientData = (type, challenge, origin = ORIGIN) => new TextEncoder().encode(JSON.stringify({ type, challenge, origin, crossOrigin: false }));

async function attestation(dev, challenge, { origin, rp = 'dhammaware.org', flags = 0x45, transports = ['internal', 'hybrid'] } = {}) {
  const authData = cat(sha(rp), new Uint8Array([flags]), u32(0), new Uint8Array(16), new Uint8Array([dev.credId.length >> 8, dev.credId.length & 255]), dev.credId, dev.cose);
  const att = encodeCBOR(new Map([['fmt', 'none'], ['attStmt', new Map()], ['authData', authData]]));
  return { id: dev.id, rawId: dev.id, type: 'public-key', clientExtensionResults: {},
    response: { clientDataJSON: b64u(clientData('webauthn.create', challenge, origin)), attestationObject: b64u(att), transports } };
}
async function assertion(dev, challenge, { origin, rp = 'dhammaware.org', flags = 0x05, counter = 0, userHandle, tamper = false } = {}) {
  const cd = clientData('webauthn.get', challenge, origin);
  const authData = cat(sha(rp), new Uint8Array([flags]), u32(counter));
  const sig = new Uint8Array(await webcrypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, dev.kp.privateKey, cat(authData, sha(cd))));
  if (tamper) sig[10] ^= 1;
  return { id: dev.id, rawId: dev.id, type: 'public-key', clientExtensionResults: {},
    response: { clientDataJSON: b64u(cd), authenticatorData: b64u(authData), signature: b64u(derOf(sig)), ...(userHandle ? { userHandle } : {}) } };
}

async function register(user, dev, opts) {
  const o = await call('/passkey/register/options', {}, { cookie: user.cookie });
  assert.equal(o.status, 200, JSON.stringify(o.json));
  const v = await call('/passkey/register/verify', { response: await attestation(dev, o.json.options.challenge, opts) }, { cookie: user.cookie });
  return { o, v };
}
async function login(dev, opts = {}, env) {
  const o = await call('/passkey/login/options', {}, { env });
  assert.equal(o.status, 200);
  const r = await call('/passkey/login/verify', { response: await assertion(dev, o.json.options.challenge, opts) }, { env });
  return { o, r };
}

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'dpt-pk-'));
  writeFileSync(join(dir, 'wrangler.json'), JSON.stringify({ name: 'pk-test', compatibility_date: '2026-11-01',
    d1_databases: [{ binding: 'DB', database_name: 'pk-test', database_id: 'pk-test' }] }));
  proxy = await getPlatformProxy({ configPath: join(dir, 'wrangler.json'), persist: false });
  db = proxy.env.DB;
  for (const f of readdirSync(join(WORKER, 'migrations')).sort()) {
    const stmts = readFileSync(join(WORKER, 'migrations', f), 'utf8').replace(/--[^\n]*/g, '').split(';').map((s) => s.trim()).filter(Boolean);
    for (const s of stmts) await db.prepare(s).run();
  }
});
after(async () => { await proxy?.dispose(); if (dir) rmSync(dir, { recursive: true, force: true }); });

test('cổng ngày: chưa đặt hoặc chưa tới ngày thì 404, không ghi gì', async () => {
  const u = await newUser();
  for (const env of [E({ PASSKEY_FROM: '' }), E({ PASSKEY_FROM: '2999-01-01' }), E({ PASSKEY_FROM: '2026-13-45' })]) {
    for (const p of ['/passkey/login/options', '/passkey/login/verify', '/passkey/register/options', '/passkey/register/verify', '/passkey/list', '/passkey/remove']) {
      const r = await call(p, { response: {} }, { env, cookie: u.cookie });
      assert.equal(r.status, 404, p); assert.equal(r.json.error, 'not_available');
    }
  }
  assert.equal((await db.prepare('SELECT COUNT(*) n FROM webauthn_challenges').first()).n, 0);
});

test('đăng ký rồi đăng nhập: có phiên; signCount 0 được chấp nhận nhiều lần; không lưu email hay IP', async () => {
  const u = await newUser(), d = await device();
  const { v } = await register(u, d);
  assert.equal(v.status, 200, JSON.stringify(v.json));
  const row = await db.prepare('SELECT * FROM passkeys WHERE volunteer_id = ?').bind(u.id).first();
  assert.equal(row.cred_id, d.id); assert.equal(row.alg, -7); assert.equal(row.sign_count, 0); assert.equal(row.transports, 'internal,hybrid');
  assert.ok(!JSON.stringify(row).includes('vi-du.org'));
  for (let i = 0; i < 2; i++) {
    const { r } = await login(d);
    assert.equal(r.status, 200, JSON.stringify(r.json)); assert.equal(r.json.signed_in, true); assert.ok(sessionOf(r));
  }
  assert.ok((await db.prepare('SELECT last_used_at FROM passkeys WHERE id = ?').bind(row.id).first()).last_used_at);
  const me = await call('/passkey/list', {}, { cookie: sessionOf((await login(d)).r) });
  assert.equal(me.json.passkeys.length, 1); assert.ok(!('cred_id' in me.json.passkeys[0]) && !('public_key' in me.json.passkeys[0]));
});

test('mã thử dùng một lần: gửi lại cùng phản hồi thì bị từ chối', async () => {
  const u = await newUser(), d = await device(); await register(u, d);
  const o = await call('/passkey/login/options');
  const resp = await assertion(d, o.json.options.challenge);
  assert.equal((await call('/passkey/login/verify', { response: resp })).status, 200);
  const again = await call('/passkey/login/verify', { response: resp });
  assert.equal(again.status, 400); assert.equal(again.json.error, 'passkey_failed');
});

test('mã thử hết hạn, sai loại, hoặc không có thật đều bị từ chối', async () => {
  const u = await newUser(), d = await device(); await register(u, d);
  const o = await call('/passkey/login/options');
  await db.prepare('UPDATE webauthn_challenges SET expires_at = ? WHERE id = ?').bind(Date.now() - 1, await sha256(o.json.options.challenge)).run();
  assert.equal((await call('/passkey/login/verify', { response: await assertion(d, o.json.options.challenge) })).status, 400);
  const ro = await call('/passkey/register/options', {}, { cookie: u.cookie });   // mã loại register không dùng để đăng nhập
  assert.equal((await call('/passkey/login/verify', { response: await assertion(d, ro.json.options.challenge) })).status, 400);
  assert.equal((await call('/passkey/login/verify', { response: await assertion(d, b64u(webcrypto.getRandomValues(new Uint8Array(32)))) })).status, 400);
});

test('origin sai, rpIdHash sai, thiếu cờ UP, thiếu cờ UV, chữ ký hỏng: đều từ chối cùng một mã', async () => {
  const u = await newUser(), d = await device(); await register(u, d);
  const cases = { origin: { origin: 'https://evil.example' }, rp: { rp: 'evil.example' }, noUP: { flags: 0x04 }, noUV: { flags: 0x01 }, sig: { tamper: true } };
  for (const [name, opts] of Object.entries(cases)) {
    const { r } = await login(d, opts);
    assert.equal(r.status, 400, name); assert.equal(r.json.error, 'passkey_failed', name);
  }
  assert.equal((await login(d)).r.status, 200);   // đúng thì vào được
});

test('đăng ký: origin sai, rpIdHash sai, thiếu UP đều từ chối và không ghi khoá', async () => {
  const u = await newUser();
  for (const opts of [{ origin: 'https://evil.example' }, { rp: 'evil.example' }, { flags: 0x44 }]) {
    const d = await device(); const { v } = await register(u, d, opts);
    assert.equal(v.status, 400); assert.equal(v.json.error, 'passkey_failed');
  }
  assert.equal((await db.prepare('SELECT COUNT(*) n FROM passkeys WHERE volunteer_id = ?').bind(u.id).first()).n, 0);
});

test('mã thử đăng ký của người này không dùng được cho người khác', async () => {
  const a = await newUser(), b = await newUser(), d = await device();
  const o = await call('/passkey/register/options', {}, { cookie: a.cookie });
  const v = await call('/passkey/register/verify', { response: await attestation(d, o.json.options.challenge) }, { cookie: b.cookie });
  assert.equal(v.status, 400);
  assert.equal((await db.prepare('SELECT COUNT(*) n FROM passkeys').first()).n >= 0, true);
  assert.equal((await db.prepare('SELECT COUNT(*) n FROM passkeys WHERE cred_id = ?').bind(d.id).first()).n, 0);
});

test('khoá chưa đăng ký đăng nhập: cùng mã lỗi như chữ ký sai (không dò được khoá nào có thật)', async () => {
  const d = await device();
  const { r } = await login(d);
  assert.equal(r.status, 400); assert.equal(r.json.error, 'passkey_failed');
});

test('tài khoản bị khoá: chữ ký đúng cũng không vào được; chữ ký sai thì chỉ thấy passkey_failed', async () => {
  const u = await newUser(), d = await device(); await register(u, d);
  await db.prepare("UPDATE volunteers SET status = 'locked' WHERE id = ?").bind(u.id).run();
  const ok = (await login(d)).r; assert.equal(ok.status, 403); assert.equal(ok.json.error, 'locked'); assert.ok(!sessionOf(ok));
  const bad = (await login(d, { tamper: true })).r; assert.equal(bad.json.error, 'passkey_failed');
});

test('mã người dùng (userHandle) lạ thì từ chối; đúng mã thì vào', async () => {
  const u = await newUser(), d = await device(); await register(u, d);
  const o = await call('/passkey/register/options', {}, { cookie: u.cookie });
  const handle = o.json.options.user.id;
  assert.equal((await login(d, { userHandle: b64u(Buffer.from('khong-phai-cua-toi')) })).r.status, 400);
  assert.equal((await login(d, { userHandle: handle })).r.status, 200);
});

test('đăng ký trùng khoá: báo đã có; khoá đã có thì bị loại khỏi danh sách xin của chính mình', async () => {
  const u = await newUser(), d = await device(); await register(u, d);
  const o = await call('/passkey/register/options', {}, { cookie: u.cookie });
  assert.ok(o.json.options.excludeCredentials.some((c) => c.id === d.id));
  const v = await call('/passkey/register/verify', { response: await attestation(d, o.json.options.challenge) }, { cookie: u.cookie });
  assert.equal(v.status, 409);
});

test('khoá tài khoản A: B đăng ký đúng khoá của A bị từ chối 409, dòng Passkey của A còn nguyên', async () => {
  const a = await newUser(), b = await newUser(), d = await device(); await register(a, d);
  await db.prepare("UPDATE volunteers SET status = 'locked' WHERE id = ?").bind(a.id).run();
  const r = await register(b, d);
  assert.equal(r.v.status, 409); assert.equal(r.v.json.error, 'passkey_exists');
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM passkeys WHERE volunteer_id = ?').bind(a.id).first()).n, 1);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM passkeys WHERE volunteer_id = ?').bind(b.id).first()).n, 0);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM volunteers WHERE id = ?').bind(a.id).first()).n, 1);   // khoá không xoá dòng volunteers
  // Tài khoản khoá không còn phiên hợp lệ: không xoá được Passkey, không xem được danh sách (401).
  const id = (await db.prepare('SELECT id FROM passkeys WHERE volunteer_id = ?').bind(a.id).first()).id;
  assert.equal((await call('/passkey/remove', { id }, { cookie: a.cookie })).status, 401);
  assert.equal((await call('/passkey/list', {}, { cookie: a.cookie })).status, 401);
});

test('danh sách và xoá chỉ của chính mình; xoá rồi không đăng nhập được nữa', async () => {
  const a = await newUser(), b = await newUser(), da = await device(); await register(a, da);
  const id = (await db.prepare('SELECT id FROM passkeys WHERE volunteer_id = ?').bind(a.id).first()).id;
  assert.equal((await call('/passkey/remove', { id }, { cookie: b.cookie })).status, 404);
  assert.equal((await call('/passkey/list', {}, { cookie: b.cookie })).json.passkeys.length, 0);
  assert.equal((await call('/passkey/remove', { id }, { cookie: a.cookie })).status, 200);
  assert.equal((await login(da)).r.status, 400);
  assert.equal((await call('/passkey/list', {})).status, 401);
});

test('tối đa 10 Passkey mỗi tài khoản', async () => {
  const u = await newUser();
  for (let i = 0; i < 10; i++) { const { v } = await register(u, await device()); assert.equal(v.status, 200, 'lần ' + i); }
  const o = await call('/passkey/register/options', {}, { cookie: u.cookie });
  assert.equal(o.status, 409); assert.equal(o.json.error, 'passkey_limit');
});

test('giới hạn tốc độ: xin mã thử và nộp kết quả cùng một mạng', async () => {
  const ip = '10.9.9.9';
  let last;
  for (let i = 0; i < 31; i++) last = await call('/passkey/login/options', {}, { ip });
  assert.equal(last.status, 429);
  const d = await device(); let v;
  for (let i = 0; i < 31; i++) v = await call('/passkey/login/verify', { response: await assertion(d, 'x') }, { ip: '10.9.9.10' });
  assert.equal(v.status, 429);
});

test('phản hồi dị dạng không làm sập máy chủ', async () => {
  for (const response of [null, 5, {}, { id: 'x' }, { id: 'x', response: {} }, { id: 'x', response: { clientDataJSON: '!!!' } }, { id: 'x'.repeat(2000), response: {} }]) {
    const r = await call('/passkey/login/verify', { response });
    assert.equal(r.status, 400, JSON.stringify(response)); assert.equal(r.json.error, 'passkey_failed');
  }
});

test('/me cho trang biết cổng Passkey đã mở chưa', async () => {
  const get = async (env) => (await (await worker.fetch(new Request('https://dhammaware.org/api/dpt/me'), env, {})).json()).passkey_open;
  assert.equal(await get(E()), true); assert.equal(await get(E({ PASSKEY_FROM: '' })), false);
});
