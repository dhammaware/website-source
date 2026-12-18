// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Kiểm thử cả luồng trên máy cục bộ (wrangler dev --local, DEV_MODE=1: không gửi thư thật, không Turnstile thật).
// Chạy: xem test/run-local.sh. Không dùng với máy chủ thật.
import '../../../assets/dpt-word.js';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { parsePage } from '../src/rules.js';
import { encodeCBOR } from '@levischuck/tiny-cbor';
import { generateKeyPairSync, createSign, createHash, createHmac, randomBytes } from 'node:crypto';

const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const ORIGIN = 'https://dhammaware.org';
const PHASE = process.env.PHASE || 'A';
let step = 0;
const ok = (msg) => console.log(`ok ${++step} - ${msg}`);

async function call(path, { method = 'POST', body, cookie, origin = ORIGIN } = {}) {
  const headers = {};
  if (method === 'POST') headers['Content-Type'] = 'application/json';
  if (origin) headers['Origin'] = origin;
  if (cookie) headers['Cookie'] = cookie;
  const r = await fetch(BASE + '/api/dpt' + path, { method, headers, body: method === 'POST' ? JSON.stringify(body || {}) : undefined });
  const data = await r.json();
  const set = r.headers.get('Set-Cookie');
  return { status: r.status, data, cookie: set ? set.split(';')[0] : null, headers: r.headers };
}
const tokenOf = (link) => link.split('#t=')[1];
// Lấy cookie theo tên từ danh sách Set-Cookie (một phản hồi có thể có hai cookie: đăng nhập và cookie tạm của lượt đăng nhập).
const setCookies = (headers) => headers.getSetCookie();
const pickCookie = (headers, name) => { const c = setCookies(headers).find(x => x.startsWith(name + '=')); return c ? c.split(';')[0] : null; };
const BIND = '__Host-dpt-oauth';

async function signIn(email) {
  const r = await call('/login', { body: { email, turnstile: 'x' } });
  assert.equal(r.status, 200); assert.ok(r.data.dev, 'chế độ thử phải trả link');
  const a = await call('/auth', { body: { token: tokenOf(r.data.dev.link) } });
  assert.equal(a.status, 200); assert.ok(a.cookie);
  // link chỉ dùng một lần
  const again = await call('/auth', { body: { token: tokenOf(r.data.dev.link) } });
  assert.equal(again.data.error, 'token_expired');
  return a.cookie;
}
async function invite(cookie) {
  const r = await call('/invites', { cookie });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  return r.data.link.split('#moi=')[1];
}
async function join(code, name, email) {
  const r = await call('/register', { body: { invite: code, display_name: name, email, turnstile: 'x', public_name_ack: true } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.match(r.data.dev.subject, /vào làm quen/);   // người được mời cũng làm quen trước
  const a = await call('/auth', { body: { token: tokenOf(r.data.dev.link) } });
  assert.equal(a.status, 200);
  await welcome(a.cookie);
  return a.cookie;
}
// Làm quen xong (ba hàng tập nằm trên trang, không gửi về máy chủ): chỉ báo đã xong.
async function welcome(cookie) {
  assert.equal((await call('/tasks/next', { cookie })).data.error, 'welcome_required');
  assert.equal((await call('/welcome/done', { cookie })).status, 200);
  assert.equal((await call('/me', { method: 'GET', cookie })).data.user.status, 'active');
}
const sendKeep = async (cookie, task) => call(`/tasks/${task.id}/submit`, { cookie, body: { decision: 'keep' } });
// Lấy và gửi (giữ bản máy) n hàng; trả lại các hàng đã gửi.
async function sendRows(cookie, n) {
  const rows = [];
  for (let i = 0; i < n; i++) {
    const t = await call('/tasks/next', { cookie });
    assert.equal(t.status, 200, JSON.stringify(t.data));
    assert.equal((await sendKeep(cookie, t.data.task)).status, 200);
    rows.push(t.data.task);
  }
  return rows;
}
// Đổi các bản gửi đang chờ của một người thành "sửa" (kèm nhóm lý do) để thử ngưỡng người mới, chỉ tính hàng có sửa thật.
// Hàng sửa thật cần chữ nước ngoài kiểm được, dữ liệu thử không đủ cho 10 hàng, nên đổi thẳng trong cơ sở dữ liệu cục bộ.
function asChange(displayName) {
  const find = (d) => readdirSync(d).flatMap((n) => { const f = d + '/' + n; return statSync(f).isDirectory() ? find(f) : /\.sqlite$/.test(n) ? [f] : []; });
  const file = find(process.env.DB_DIR).find((f) => { const db = new DatabaseSync(f); try { db.prepare('SELECT 1 FROM submissions LIMIT 1').get(); return true; } catch { return false; } finally { db.close(); } });
  const db = new DatabaseSync(file);
  try {
    return db.prepare(`UPDATE submissions SET decision = 'change', reason_group = 'typo'
      WHERE status = 'pending' AND decision = 'keep' AND volunteer_id = (SELECT id FROM volunteers WHERE display_name = ?)`).run(displayName).changes;
  } finally { db.close(); }
}
// Xét hết hàng đang chờ; `result(i)` cho bản thứ i là 'accept' hay 'return'.
async function reviewAll(admin, result = () => 'accept') {
  let i = 0;
  for (;;) {
    const r = await call('/reviews/next', { cookie: admin });
    if (!r.data.review) return i;
    await call(`/reviews/${r.data.review.id}`, { cookie: admin, body: { result: result(i++, r.data.review) } });
  }
}

// ---------- Máy chủ OIDC giả (thay Google/Microsoft/Yahoo khi chạy thử) ----------
const OIDC_PORT = Number(process.env.OIDC_PORT || 0);
const OIDC_BASE = `http://127.0.0.1:${OIDC_PORT}`;
const keyA = generateKeyPairSync('rsa', { modulusLength: 2048 });
const keyB = generateKeyPairSync('rsa', { modulusLength: 2048 });   // khoá lạ, để thử chữ ký giả
const jwkA = { ...keyA.publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' };
const codes = new Map();   // code -> { claims, challenge, badKey }
const fbCodes = new Map(), fbTokens = new Map();   // Graph API giả (Facebook)
const b64u = (b) => Buffer.from(b).toString('base64url');
function signJwt(claims, key) {
  const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1', typ: 'JWT' })), p = b64u(JSON.stringify(claims));
  const sg = createSign('RSA-SHA256'); sg.update(h + '.' + p);
  return h + '.' + p + '.' + sg.sign(key).toString('base64url');
}
let oidcServer = null;
function startOidc() {
  if (!OIDC_PORT) return Promise.resolve();
  oidcServer = http.createServer((req, res) => {
    // Giống Facebook thật: đổi mã bằng GET, tham số trên địa chỉ; có redirect_uri và không cần grant_type.
    if (req.url.startsWith('/fb/token?') && req.method === 'GET') {
      const f = new URLSearchParams(req.url.split('?')[1]), c = fbCodes.get(f.get('code'));
      if (!c || f.get('client_secret') !== 'dev-fb-secret' || !f.get('redirect_uri') || f.has('grant_type')) {
        res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: { type: 'OAuthException', code: 100, message: 'Invalid verification code format.' } }));
      }
      fbCodes.delete(f.get('code')); const tok = b64u(randomBytes(12)); fbTokens.set(tok, c.id);
      res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ access_token: tok }));
    }
    if (req.url.startsWith('/fb/me?')) {
      const q = new URLSearchParams(req.url.split('?')[1]), id = fbTokens.get(q.get('access_token'));
      const proof = createHmac('sha256', 'dev-fb-secret').update(q.get('access_token') || '').digest('hex');
      if (!id || q.get('appsecret_proof') !== proof) { res.writeHead(400); return res.end('{}'); }
      res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ id }));
    }
    if (req.url === '/jwks') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ keys: [jwkA] })); }
    if (req.url === '/token' && req.method === 'POST') {
      let body = ''; req.on('data', c => body += c); req.on('end', () => {
        const f = new URLSearchParams(body), c = codes.get(f.get('code'));
        const pkceOk = c && b64u(createHash('sha256').update(f.get('code_verifier') || '').digest()) === c.challenge;
        if (!c || !pkceOk || f.get('client_secret') !== 'dev-secret') { res.writeHead(400); return res.end('{}'); }
        codes.delete(f.get('code'));
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ id_token: signJwt(c.claims, c.badKey ? keyB.privateKey : keyA.privateKey) }));
      });
      return;
    }
    res.writeHead(404); res.end();
  });
  return new Promise(r => oidcServer.listen(OIDC_PORT, '127.0.0.1', r));
}
// Bấm nút đăng nhập bằng "hãng" giả: start → (hãng xác nhận) → callback. Trả { status, location, cookie }.
async function oidcFlow(startBody, { sub, email, email_verified = false, nonceOverride, badKey, reuse, bindCookie } = {}) {
  const st = await call('/oauth/start', { body: { provider: 'dev', ...startBody } });
  if (st.status !== 200) return { error: st.data.error, status: st.status };
  const startSet = setCookies(st.headers).find(x => x.startsWith(BIND + '='));
  const bind = bindCookie === undefined ? pickCookie(st.headers, BIND) : bindCookie;   // bindCookie: null = không gửi cookie; chuỗi = cookie giả
  const u = new URL(st.data.url);
  const code = b64u(randomBytes(16));
  const t = Math.floor(Date.now() / 1000);
  codes.set(code, { challenge: u.searchParams.get('code_challenge'), badKey, claims: {
    iss: OIDC_BASE, aud: 'dev-client', sub, exp: t + 300, iat: t, nonce: nonceOverride || u.searchParams.get('nonce'),
    ...(email ? { email, email_verified } : {}) } });
  const cbUrl = `${BASE}/api/dpt/oauth/callback/dev?code=${code}&state=${encodeURIComponent(u.searchParams.get('state'))}`;
  const cbHeaders = { 'CF-Connecting-IP': '10.9.9.9' };  // IP riêng, khỏi đụng luật cùng IP của các bước sau
  if (bind) cbHeaders.Cookie = bind;
  const r = await fetch(cbUrl, { redirect: 'manual', headers: cbHeaders });
  const out = { status: r.status, location: r.headers.get('Location') || '', cookie: pickCookie(r.headers, '__Host-dpt'), startSet,
    clearBind: setCookies(r.headers).find(x => x.startsWith(BIND + '=;')) || null, cbUrl };
  if (reuse) { const r2 = await fetch(cbUrl, { redirect: 'manual', headers: bind ? { Cookie: bind } : {} }); out.reuseLocation = r2.headers.get('Location') || ''; }
  return out;
}

async function fbFlow(startBody, id) {
  const st = await call('/oauth/start', { body: { provider: 'devfb', ...startBody } });
  if (st.status !== 200) return { error: st.data.error };
  const u = new URL(st.data.url);
  assert.equal(u.searchParams.get('scope'), 'public_profile'); assert.equal(u.searchParams.get('nonce'), null);
  const code = b64u(randomBytes(16)); fbCodes.set(code, { id });
  const bind = pickCookie(st.headers, BIND);
  const r = await fetch(`${BASE}/api/dpt/oauth/callback/devfb?code=${code}&state=${encodeURIComponent(u.searchParams.get('state'))}`,
    { redirect: 'manual', headers: { 'CF-Connecting-IP': '10.9.9.8', ...(bind ? { Cookie: bind } : {}) } });
  return { status: r.status, location: r.headers.get('Location') || '', cookie: pickCookie(r.headers, '__Host-dpt') };
}

// Passkey chạy trong workerd thật (không phải Node): đăng ký, đăng nhập, danh sách, xoá (thiết bị giả ES256, attestation "none").
async function passkeySmoke(cookie) {
  const b64u = (b) => Buffer.from(b).toString('base64url');
  const sh = (x) => createHash('sha256').update(x).digest();
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = publicKey.export({ format: 'jwk' });
  const credId = randomBytes(32), id = b64u(credId);
  const cose = encodeCBOR(new Map([[1, 2], [3, -7], [-1, 1], [-2, new Uint8Array(Buffer.from(jwk.x, 'base64url'))], [-3, new Uint8Array(Buffer.from(jwk.y, 'base64url'))]]));
  const cd = (type, challenge) => Buffer.from(JSON.stringify({ type, challenge, origin: ORIGIN, crossOrigin: false }));
  const o = await call('/passkey/register/options', { cookie });
  assert.equal(o.status, 200, JSON.stringify(o.data));
  const authData = Buffer.concat([sh('dhammaware.org'), Buffer.from([0x45, 0, 0, 0, 0]), Buffer.alloc(16), Buffer.from([0, 32]), credId, Buffer.from(cose)]);
  const att = encodeCBOR(new Map([['fmt', 'none'], ['attStmt', new Map()], ['authData', new Uint8Array(authData)]]));
  const reg = await call('/passkey/register/verify', { cookie, body: { response: { id, rawId: id, type: 'public-key', clientExtensionResults: {},
    response: { clientDataJSON: b64u(cd('webauthn.create', o.data.options.challenge)), attestationObject: b64u(att), transports: ['internal'] } } } });
  assert.equal(reg.status, 200, JSON.stringify(reg.data));
  const lo = await call('/passkey/login/options');
  assert.equal(lo.status, 200);
  const clientData = cd('webauthn.get', lo.data.options.challenge);
  const ad = Buffer.concat([sh('dhammaware.org'), Buffer.from([0x05, 0, 0, 0, 0])]);
  const sig = createSign('SHA256').update(Buffer.concat([ad, sh(clientData)])).sign(privateKey);   // đã là DER
  const lv = await call('/passkey/login/verify', { body: { response: { id, rawId: id, type: 'public-key', clientExtensionResults: {},
    response: { clientDataJSON: b64u(clientData), authenticatorData: b64u(ad), signature: b64u(sig) } } } });
  assert.equal(lv.status, 200, JSON.stringify(lv.data)); assert.ok(lv.cookie);
  const again = await call('/passkey/login/verify', { body: { response: { id, rawId: id, type: 'public-key', clientExtensionResults: {},
    response: { clientDataJSON: b64u(clientData), authenticatorData: b64u(ad), signature: b64u(sig) } } } });
  assert.equal(again.status, 400);   // mã thử đã dùng
  const list = await call('/passkey/list', { cookie });
  assert.equal(list.data.passkeys.length, 1);
  assert.equal((await call('/passkey/remove', { cookie, body: { id: list.data.passkeys[0].id } })).status, 200);
  ok('Passkey trong workerd: đăng ký, đăng nhập, dùng lại mã thử bị chặn, danh sách và xoá');
}

async function oidcTests(admin) {
  const me0 = await call('/me', { method: 'GET' });
  assert.ok(me0.data.providers.includes('dev')); ok('đăng nhập bằng hãng: /me báo các hãng đang bật');

  const noInv = await oidcFlow({ intent: 'register', display_name: 'Người Lạ', public_name_ack: true }, { sub: 's0' });
  assert.equal(noInv.error, 'invite_required'); ok('hãng, giai đoạn A: không mời thì không tự đăng ký được');
  const noAck = await oidcFlow({ intent: 'register', display_name: 'Người Lạ' }, { sub: 's0' });
  assert.equal(noAck.error, 'ack_required'); ok('hãng: phải đồng ý tên công khai trước khi sang trang của hãng');

  const unknown = await oidcFlow({ intent: 'login' }, { sub: 's-unknown' });
  assert.equal(unknown.status, 303); assert.equal(unknown.cookie, null);
  if (process.env.PHASE === 'D') {
    // Mở tự đăng ký: không báo lỗi, trả thẻ #s= để hỏi tên rồi vào tiếp (giữ danh tính hãng)
    const m = unknown.location.match(/#s=(.+)$/); assert.ok(m, unknown.location);
    const need = await call('/signup', { body: { token: m[1] } });
    assert.equal(need.data.need_name, true);
    const done = await call('/signup', { body: { token: m[1], display_name: 'Người Hãng', public_name_ack: true } });
    assert.equal(done.status, 200); assert.ok(done.cookie);
    const again = await oidcFlow({ intent: 'login' }, { sub: 's-unknown' });
    assert.ok(again.cookie); ok('hãng: lần đầu chưa điền tên thì hỏi tên rồi vào, lần sau vào thẳng');
  } else {
    assert.ok(unknown.location.endsWith('#loi=chua_co_tai_khoan'));
    ok('hãng: tài khoản chưa đăng ký thì không vào được');
  }

  const code = await invite(admin);
  const reg = await oidcFlow({ intent: 'register', display_name: 'Bạn Hãng', public_name_ack: true, invite: code }, { sub: 's1', reuse: true });
  assert.equal(reg.status, 303); assert.ok(reg.cookie); assert.ok(reg.location.endsWith('/dpt/contribute/'));
  const meR = await call('/me', { method: 'GET', cookie: reg.cookie });
  assert.equal(meR.data.user.name, 'Bạn Hãng'); assert.equal(meR.data.user.status, 'trial');
  ok('hãng + lời mời: tạo tài khoản, vào làm quen ngay, dùng hết lời mời');
  assert.ok(reg.reuseLocation.endsWith('#loi=state_expired')); ok('hãng: state chỉ dùng một lần');
  // Chống login CSRF: cookie tạm đặt lúc bắt đầu, xoá lúc quay về, và state chỉ đi với đúng trình duyệt đã bắt đầu.
  assert.ok(reg.startSet, 'bắt đầu đăng nhập phải đặt cookie tạm');
  for (const part of ['Path=/', 'Secure', 'HttpOnly', 'SameSite=Lax', 'Max-Age=600']) assert.ok(reg.startSet.includes(part), 'cookie tạm thiếu ' + part);
  assert.ok(!/Domain=/i.test(reg.startSet)); ok('hãng: cookie tạm __Host-, HttpOnly, Secure, Lax, 10 phút');
  assert.ok(reg.clearBind && reg.clearBind.includes('Max-Age=0')); ok('hãng: quay về thì xoá cookie tạm');
  const noBind = await oidcFlow({ intent: 'login' }, { sub: 's1', bindCookie: null });
  assert.equal(noBind.status, 303); assert.equal(noBind.cookie, null); assert.ok(noBind.location.endsWith('#loi=state_mismatch'));
  assert.ok(noBind.clearBind); ok('hãng: không có cookie tạm (trình duyệt khác) thì từ chối, không đăng nhập');
  const wrongBind = await oidcFlow({ intent: 'login' }, { sub: 's1', bindCookie: BIND + '=' + 'a'.repeat(43) });
  assert.equal(wrongBind.cookie, null); assert.ok(wrongBind.location.endsWith('#loi=state_mismatch')); ok('hãng: cookie tạm của lượt khác thì từ chối');
  assert.equal((await call('/invite-check', { body: { code } })).data.valid, false);

  const again = await oidcFlow({ intent: 'login' }, { sub: 's1' });
  assert.ok(again.cookie); assert.equal((await call('/me', { method: 'GET', cookie: again.cookie })).data.user.name, 'Bạn Hãng');
  ok('hãng: lần sau bấm nút là vào lại đúng tài khoản');

  const nonce = await oidcFlow({ intent: 'login' }, { sub: 's1', nonceOverride: 'sai' });
  assert.ok(nonce.location.endsWith('#loi=bad_nonce')); assert.equal(nonce.cookie, null);
  const sig = await oidcFlow({ intent: 'login' }, { sub: 's1', badKey: true });
  assert.ok(sig.location.endsWith('#loi=bad_signature')); assert.equal(sig.cookie, null);
  ok('hãng: chặn ID token sai nonce hoặc sai chữ ký');

  const old = await oidcFlow({ intent: 'login' }, { sub: 's-admin', email: 'qt1@vi-du.org', email_verified: true });
  assert.equal((await call('/me', { method: 'GET', cookie: old.cookie })).data.user.role, 'quan_tri');
  const unver = await oidcFlow({ intent: 'login' }, { sub: 's-x', email: 'qt2@vi-du.org', email_verified: false });
  assert.equal(unver.cookie, null);
  ok('hãng: nối với tài khoản email cũ chỉ khi hãng đã xác minh email');

  const fbNone = await fbFlow({ intent: 'login' }, '1000001');
  assert.ok(fbNone.location.endsWith('#loi=chua_co_tai_khoan'));
  const fbCode = await invite(admin);
  const fbReg = await fbFlow({ intent: 'register', display_name: 'Bạn Facebook', public_name_ack: true, invite: fbCode }, '1000001');
  assert.ok(fbReg.cookie);
  const fbAgain = await fbFlow({ intent: 'login' }, '1000001');
  assert.equal((await call('/me', { method: 'GET', cookie: fbAgain.cookie })).data.user.name, 'Bạn Facebook');
  ok('Facebook (Graph API): chỉ xin public_profile, có appsecret_proof; đăng ký qua lời mời, lần sau vào lại đúng tài khoản');

  const vid = meR.data.user.id;
  await call(`/admin/volunteers/${vid}`, { cookie: admin, body: { action: 'lock', reason: 'yeu_cau' } });
  const afterLock = await oidcFlow({ intent: 'login' }, { sub: 's1' });
  assert.equal(afterLock.cookie, null); assert.ok(afterLock.location.endsWith('#loi=chua_co_tai_khoan'));
  ok('hãng: khoá tài khoản thì xoá luôn cách đăng nhập bằng hãng');
}

async function phaseA() {
  const h = await call('/health', { method: 'GET' });
  assert.equal(h.data.phase, 'A'); ok('health');

  const nobody = await call('/login', { body: { email: 'khong-co@vi-du.org', turnstile: 'x' } });
  assert.equal(nobody.status, 200); assert.equal(nobody.data.dev, undefined); ok('email không có: trả lời như nhau, không gửi gì');

  const noOrigin = await call('/login', { body: { email: 'a@vi-du.org' }, origin: 'https://evil.example' });
  assert.equal(noOrigin.data.error, 'bad_origin'); ok('chặn yêu cầu từ trang khác');

  const admin = await signIn('qt1@vi-du.org'); ok('Quản trị đăng nhập bằng link một lần');
  const me = await call('/me', { method: 'GET', cookie: admin });
  assert.equal(me.data.user.role, 'quan_tri'); assert.equal(me.data.user.can_invite, true); ok('/me');
  const admin2 = await signIn('qt2@vi-du.org');

  await oidcTests(admin);
  await passkeySmoke(admin);

  const self = await call('/register', { body: { display_name: 'Người lạ', email: 'la@vi-du.org', turnstile: 'x', public_name_ack: true } });
  assert.equal(self.data.error, 'invite_required'); ok('giai đoạn A: không tự đăng ký được');

  const code = await invite(admin);
  const chk = await call('/invite-check', { body: { code } });
  assert.equal(chk.data.valid, true); ok('kiểm liên kết mời');
  const bad = await call('/register', { body: { invite: code, display_name: '0912 345 678', email: 'v@vi-du.org', turnstile: 'x', public_name_ack: true } });
  assert.equal(bad.data.error, 'name_phone');
  const noAck = await call('/register', { body: { invite: code, display_name: 'Tâm An', email: 'v@vi-du.org', turnstile: 'x' } });
  assert.equal(noAck.data.error, 'ack_required'); ok('chặn tên như số điện thoại; phải xác nhận tên công khai');
  const vol = await join(code, 'Tâm An', 'v@vi-du.org'); ok('người được mời: làm quen rồi vào làm, không chờ duyệt');
  const used = await call('/invite-check', { body: { code } });
  assert.equal(used.data.valid, false); ok('liên kết mời dùng một lần');

  const t1 = await call('/tasks/next', { cookie: vol });
  assert.equal(t1.data.task.kind, 'chinh_ta'); ok('chỉ nhận việc chữ nghi sai chính tả, không nhận việc kiểm tách đoạn');
  const same = await call('/tasks/next', { cookie: vol });
  assert.equal(same.data.task.id, t1.data.task.id); ok('đang giữ việc thì trả lại đúng việc đó');
  const other = await call('/tasks/next', { cookie: admin2 });
  assert.notEqual(other.data.task.id, t1.data.task.id); ok('hai người không nhận trùng một việc');
  await call(`/tasks/${other.data.task.id}/release`, { cookie: admin2 });

  const W = globalThis.dptWord;
  const noProp = await call(`/tasks/${t1.data.task.id}/submit`, { cookie: vol, body: { decision: 'change' } });
  assert.equal(noProp.data.error, 'proposal_required');
  // Khoá câu cột 3 (08/12/2026): chỉ đổi chữ nước ngoài, chữ mới có trong Pāli của hàng, gần chữ gốc, giữ hoa/thường.
  // Chữ nước ngoài trong câu có gợi ý từ cột 1: tìm trong các hàng đầu; hàng không có thì nhả và lấy hàng khác.
  const usable = (t) => (t.vi.normalize('NFC').match(/[\p{L}\p{M}]+/gu) || []).find((x) => W.isForeign(x) && W.candidates(x, t.pali, true).length);
  const skipIds = [];
  for (let i = 0; i < 80 && !usable(t1.data.task); i++) {
    await call(`/tasks/${t1.data.task.id}/release`, { cookie: vol }); skipIds.push(t1.data.task.id);
    t1.data = (await call('/tasks/next', { cookie: vol, body: { skip: skipIds } })).data;
  }
  const word = usable(t1.data.task);
  assert.ok(word, 'hàng thử cần có một chữ nước ngoài kiểm được');
  const to = W.candidates(word, t1.data.task.pali, true)[0].word, viN = t1.data.task.vi.normalize('NFC');
  const vnWord = (viN.match(/[\p{L}\p{M}]+/gu) || []).find((x) => !W.isForeign(x));
  const submitBad = async (proposal, want) => { const r = await call(`/tasks/${t1.data.task.id}/submit`, { cookie: vol, body: { decision: 'change', proposal } }); assert.equal(r.data.error, want, proposal); };
  await submitBad('Câu 9.3 thuộc hàng sau', 'proposal_locked');
  await submitBad(viN + ' thêm', 'proposal_locked');
  if (vnWord) await submitBad(viN.replace(vnWord, vnWord + vnWord.slice(-1)), 'word_locked');   // chữ Việt thường khoá
  ok('máy chủ chặn đổi chữ Việt thường và đề xuất ngoài khuôn');
  const fixed = viN.replace(word, to);
  // Nhóm lý do chọn nhanh (PR-8d): sửa chữ mà thiếu hoặc sai nhóm thì bị từ chối, hàng vẫn còn giữ để gửi lại.
  for (const bad of [undefined, '', 'bogus']) {
    const r0 = await call(`/tasks/${t1.data.task.id}/submit`, { cookie: vol, body: { decision: 'change', proposal: fixed, reason: bad } });
    assert.equal(r0.data.error, 'reason_required', String(bad));
  }
  ok('sửa chữ phải kèm nhóm lý do trong danh sách');
  const s1 = await call(`/tasks/${t1.data.task.id}/submit`, { cookie: vol, body: { decision: 'change', proposal: fixed, reason: 'pali_form', note: 'Đối chiếu PTS D.I.50' } });
  assert.equal(s1.status, 200); ok('gửi đề xuất sửa');
  const t2 = await call('/tasks/next', { cookie: vol });
  const s2 = await call(`/tasks/${t2.data.task.id}/submit`, { cookie: vol, body: { decision: 'keep', note: 'Ghép đúng',
    doubt: { why: ['split', 'bogus'], note: 'Ranh giới đoạn trông lạ' } } });
  assert.equal(s2.status, 200);
  const dl = await call('/admin/doubts', { cookie: admin });
  assert.equal(dl.status, 200); assert.equal(dl.data.doubts.length, 1); assert.equal(dl.data.doubts[0].why, 'split');
  assert.equal(dl.data.doubts[0].note, 'Ranh giới đoạn trông lạ');
  ok('ghi nghi ngờ ngay tại hàng: lý do ngoài danh sách bị bỏ, không chặn việc gửi, Quản trị đọc được');

  // Góp ý cho máy (Sư duyệt mẫu 08/12/2026): lưu kèm hàng đang giữ, không tên người, chỉ Quản trị đọc.
  const gt = await call('/tasks/next', { cookie: vol });
  const gfOk = await call('/gop-y', { cookie: vol, body: { task_id: gt.data.task.id, kind: 'nghi_nham', note: 'Chữ thường dùng, máy không nên gạch.', attach: true, ctx: { word: 'Sanghati', marked: ['Sanghati'], edits: [{ from: 'Sanghati', to: 'Saṅghāṭi' }] } } });
  assert.equal(gfOk.status, 200);
  assert.equal((await call('/gop-y', { cookie: vol, body: { kind: 'bo_sot', note: 'Máy bỏ sót một chữ ở cột 3.', attach: true, task_id: 999999 } })).status, 200);   // hàng không phải của mình: vẫn nhận lời, không kèm hàng
  assert.equal((await call('/gop-y', { cookie: vol, body: { kind: 'bậy', note: 'abc def' } })).data.error, 'bad_kind');
  assert.equal((await call('/gop-y', { cookie: vol, body: { kind: 'khac', note: 'ab' } })).data.error, 'note_required');
  assert.equal((await call('/admin/algo-feedback', { cookie: vol })).data.error, 'admin_only');
  const gyl = await call('/admin/algo-feedback', { cookie: admin });
  assert.equal(gyl.status, 200); assert.equal(gyl.data.items.length, 2);
  const gf1 = gyl.data.items.find((x) => x.kind === 'nghi_nham'), gf2 = gyl.data.items.find((x) => x.kind === 'bo_sot');
  assert.ok(gf1.sutta && gf1.row_label && gf1.ctx.word === 'Sanghati'); assert.equal(gf2.sutta, null); assert.equal(gf2.ctx, null);
  assert.ok(!JSON.stringify(gyl.data).match(/volunteer|email|display_name|name"/i));
  await call(`/tasks/${gt.data.task.id}/release`, { cookie: vol });
  ok('góp ý cho máy: kèm hàng đang giữ, không tên người, chỉ Quản trị đọc');

  const notRev = await call('/reviews/next', { cookie: vol });
  assert.equal(notRev.data.error, 'reviewer_only'); ok('người rà soát không kiểm lượt hai');

  const r1 = await call('/reviews/next', { cookie: admin });
  assert.equal(r1.data.review.proposal, fixed.replace(/\s+/g, ' ').trim());
  assert.equal(r1.data.review.by, undefined); ok('người kiểm thấy đề xuất, không thấy tên người gửi');
  assert.equal(r1.data.review.newcomer, true); ok('người kiểm thấy nhãn người mới và được đưa hàng của người mới lên trước');
  assert.equal((await call(`/reviews/${r1.data.review.id}`, { cookie: admin, body: { result: 'accept' } })).status, 200);
  const twice = await call(`/reviews/${r1.data.review.id}`, { cookie: admin2, body: { result: 'return' } });
  assert.equal(twice.data.error, 'already_decided'); ok('giữ bản sửa; không xét hai lần');
  const r2 = await call('/reviews/next', { cookie: admin });
  await call(`/reviews/${r2.data.review.id}`, { cookie: admin, body: { result: 'return', note: 'Còn lệch một câu' } });
  ok('hoàn lại: việc về hàng chờ');

  // Quản trị gửi đề xuất thì Quản trị khác kiểm, không tự xác nhận
  const ta = await call('/tasks/next', { cookie: admin });
  await call(`/tasks/${ta.data.task.id}/submit`, { cookie: admin, body: { decision: 'keep' } });
  const own = await call('/reviews/next', { cookie: admin });
  assert.equal(own.data.review, null); ok('người sửa không tự xác nhận bản của mình');
  const byOther = await call('/reviews/next', { cookie: admin2 });
  await call(`/reviews/${byOther.data.review.id}`, { cookie: admin2, body: { result: 'accept' } });

  const feed = await call('/corrections?after=0', { method: 'GET', origin: null });
  assert.equal(feed.data.items.length, 2);
  const c = feed.data.items[0];
  assert.equal(c.by_name, 'Tâm An'); assert.equal(c.new_text, fixed.replace(/\s+/g, ' ').trim());
  assert.equal(JSON.stringify(feed.data).includes('@'), false, 'nguồn công khai không có email');
  ok('nguồn đính chính công khai: chỉ bản đã giữ, có tên hiển thị, không có email');
  const feed2 = await call(`/corrections?after=${feed.data.last}`, { method: 'GET', origin: null });
  assert.equal(feed2.data.items.length, 0); ok('đọc tiếp từ mốc');

  const st = await call('/stats', { cookie: vol });
  assert.equal(st.data.kept, 1); assert.equal(st.data.cap, 20); assert.equal(st.data.today, 2);
  // Việc đã làm: chỉ việc của chính người đăng nhập, không email, không tên người kiểm
  const hi = await call('/history', { cookie: vol, body: { days: 0 } });
  assert.equal(hi.status, 200); assert.equal(hi.data.summary.sent, 2); assert.equal(hi.data.items.length, 2);
  assert.equal(hi.data.items.some((x) => x.k === 'sua' && x.new), true);
  assert.equal(/@|reviewer/.test(JSON.stringify(hi.data)), false);
  const hi7 = await call('/history', { cookie: vol, body: { days: 7 } });
  assert.equal(hi7.data.items.length, 2);
  const hiOther = await call('/history', { cookie: admin2, body: { days: 0 } });
  assert.equal(hiOther.data.items.every((x) => !hi.data.items.some((y) => y.id === x.id)), true);
  ok('việc đã làm: chỉ việc của mình, không email, không tên người kiểm');
  // Người mới: tối đa 10 hàng đang chờ xem; hàng thứ ba trong mỗi ba hàng là hàng máy còn nghi.
  const sent = await sendRows(vol, 10);
  // Đã gửi 2 hàng trước đó, nên hàng thứ 3, 6… của người này là các lượt đầu, thứ tư… ở đây. Dữ liệu thử chỉ có
  // 2 hàng máy còn nghi: đủ cho hai lượt đầu, hết thì lấy hàng khác.
  assert.deepEqual(sent.map(t => t.note.startsWith('Máy nghi có chữ viết chưa đúng')),
    [true, false, false, true, false, false, false, false, false, false]);
  ok('người mới: cứ ba hàng có một hàng máy còn nghi, hết thì lấy hàng khác');
  const full = await call('/tasks/next', { cookie: vol });
  assert.equal(full.status, 429); assert.equal(full.data.error, 'newcomer_wait');
  assert.equal(full.data.waiting, 10); assert.equal(full.data.limit, 10);   // trang đọc số hàng chờ và trần từ máy chủ
  ok('người mới: đủ 10 hàng đang chờ xem thì máy chủ không phát thêm');
  let row = (await call('/admin/overview', { cookie: admin })).data.volunteers.find(v => v.display_name === 'Tâm An');
  assert.equal(row.newcomer, 1); assert.deepEqual(row.newc, { kept: 1, seen: 1 });
  ok('Quản trị thấy "mới: 1/10 (đã xem 1)": hàng "Đồng ý bản máy" không tính vào ngưỡng');
  assert.equal(asChange('Tâm An'), 10);
  await reviewAll(admin);
  row = (await call('/admin/overview', { cookie: admin })).data.volunteers.find(v => v.display_name === 'Tâm An');
  assert.equal(row.newcomer, 0); assert.equal(row.newc, undefined); ok('giữ từ 8 trong 10 hàng được xem gần nhất: hết giai đoạn mới');
  await sendRows(vol, 8);
  const capped = await call('/tasks/next', { cookie: vol });
  assert.equal(capped.data.error, 'daily_cap'); ok('trần 20 việc/ngày cho người mới');

  // 20 việc gần nhất được giữ dưới 60% → trở lại giai đoạn mới, không thi lại, không khoá
  await reviewAll(admin, () => 'return');
  const back = await call('/me', { method: 'GET', cookie: vol });
  assert.equal(back.data.user.status, 'active');
  assert.equal((await call('/tasks/next', { cookie: vol })).data.error, 'daily_cap');
  row = (await call('/admin/overview', { cookie: admin })).data.volunteers.find(v => v.display_name === 'Tâm An');
  assert.equal(row.newcomer, 1); assert.deepEqual(row.newc, { kept: 0, seen: 0 });
  ok('tỷ lệ giữ dưới 60%: trở lại giai đoạn mới, không bắt thi, không khoá');

  const ov = await call('/admin/overview', { cookie: admin });
  assert.ok(ov.data.flags.some(f => f.kind === 'tam_dung_ty_le'));
  assert.equal(JSON.stringify(ov.data).includes('@'), false, 'Quản trị cũng không thấy email');
  ok('bản tổng quan có điều bất thường, không có email');
  const notAdmin = await call('/admin/overview', { cookie: admin2 });
  assert.equal(notAdmin.status, 200);

  // Bài đang làm (Sư chọn 02/12/2026): chọn bài thì máy đưa lần lượt từng hàng của bài ấy; tiến độ đọc từ bản gửi
  const badFocus = await call('/focus', { cookie: admin2, body: { sutta: 'xx99' } });
  assert.equal(badFocus.data.error, 'unknown_sutta');
  const f = await call('/focus', { cookie: admin2, body: { sutta: 'DN 2' } });
  assert.equal(f.data.focus, 'dn2');
  const fa = await call('/tasks/next', { cookie: admin2 });
  assert.equal(fa.data.task.sutta, 'dn2');
  const pr = await call('/progress', { cookie: admin2 });
  assert.equal(pr.data.focus.sutta, 'dn2'); assert.ok(pr.data.focus.total > 0);
  assert.equal(pr.data.focus.next_no, fa.data.task.row_no, 'hàng kế tiếp là hàng nhỏ nhất chưa ai làm');
  await call(`/tasks/${fa.data.task.id}/submit`, { cookie: admin2, body: { decision: 'keep' } });
  const fb = await call('/tasks/next', { cookie: admin2 });
  assert.equal(fb.data.task.sutta, 'dn2'); assert.ok(fb.data.task.row_no > fa.data.task.row_no);
  await call(`/tasks/${fb.data.task.id}/release`, { cookie: admin2 });
  const pr2 = await call('/progress', { cookie: admin2 });
  assert.equal(pr2.data.focus.pending >= 1, true);
  assert.ok(pr2.data.suttas.some(x => x.sutta === 'dn2' && x.mine >= 1));
  ok('chọn bài: máy đưa từng hàng của bài ấy từ trên xuống; tiến độ có hàng đã gửi');
  const ovp = await call('/admin/overview', { cookie: admin });
  const me2 = ovp.data.progress.people.find(x => x.focus === 'dn2');
  assert.ok(me2 && me2.last_sutta === 'dn2' && me2.last_row);
  assert.ok(ovp.data.progress.suttas.some(x => x.sutta === 'dn2'));
  assert.equal(JSON.stringify(ovp.data.progress).includes('@'), false);
  // Báo ghép lệch: chỉ nhận số câu của hàng trước, hàng này, hàng sau
  const gl = await call('/tasks/next', { cookie: admin2 });
  const rows = parsePage(readFileSync(new URL(`../../../dpt/${gl.data.task.sutta}/index.html`, import.meta.url), 'utf8'));
  const at = gl.data.task.row_no - 1, viB = rows[at].vi[0];
  const nextId = rows[at + 1].pali.flatMap((g) => g.ids)[0];
  const report = (body) => call(`/tasks/${gl.data.task.id}/ghep-loi`, { cookie: admin2, body });
  assert.equal((await report({ kieu: 'khac', ghi_chu: 'chữ tự do' })).data.error, 'bad_kieu');
  assert.equal((await report({ kieu: 'so', vi_b: viB, pali_ids: ['999.9'] })).data.error, 'bad_number');
  const good = await report({ kieu: 'so', vi_b: viB, pali_ids: [nextId] });
  assert.equal(good.status, 200, JSON.stringify(good.data));
  const list = await call('/admin/ghep-loi', { cookie: admin });
  assert.equal(list.data.items[0].reports[0].pali_ids, nextId);
  assert.equal(list.data.items[0].reports[0].kieu, 'duoi');
  ok('báo ghép lệch bằng số câu Pāli; số không hợp lệ bị chặn');
  await call('/focus', { cookie: admin2, body: { sutta: null } });
  ok('Quản trị thấy ai làm bài nào, tới hàng nào; không có email');

  // Trách nhiệm dây chuyền: người kiểm duyệt mời, người được mời bị khoá vì phá hoại
  const rvCode = await invite(admin);
  const reviewer = await join(rvCode, 'Người Kiểm', 'k@vi-du.org');
  const rvId = ov.data.volunteers.length + 1;
  const early = await call(`/admin/volunteers/${rvId}`, { cookie: admin, body: { action: 'promote' } });
  assert.equal(early.data.error, 'still_newcomer');
  assert.equal((await call(`/admin/volunteers/${rvId}`, { cookie: admin, body: { action: 'grant_dict' } })).data.error, 'still_newcomer');
  ok('đang ở giai đoạn mới thì chưa được trao quyền kiểm bài, duyệt từ điển');
  await sendRows(reviewer, 10);
  assert.equal(asChange('Người Kiểm'), 10);
  await reviewAll(admin);
  await call(`/admin/volunteers/${rvId}`, { cookie: admin, body: { action: 'promote' } });
  const rvInvite = await call('/invites', { cookie: reviewer });
  assert.equal(rvInvite.data.error, 'invite_not_allowed'); ok('giai đoạn A: người kiểm duyệt chưa được mời');

  const volId = ov.data.volunteers.find(v => v.display_name === 'Tâm An').id;
  await call(`/admin/volunteers/${volId}`, { cookie: admin, body: { action: 'lock', reason: 'pha_hoai' } });
  const gone = await call('/me', { method: 'GET', cookie: vol });
  assert.equal(gone.data.user, null); ok('khoá: phiên bị huỷ ngay');
  const relogin = await call('/login', { body: { email: 'v@vi-du.org', turnstile: 'x' } });
  assert.equal(relogin.data.dev, undefined); ok('khoá: email đã xoá, không đăng nhập lại được');
  const rejoin = await call('/register', { body: { display_name: 'Tên Khác', email: 'v@vi-du.org', public_name_ack: true, invite: await invite(admin), turnstile: 'x' } });
  assert.equal(rejoin.status, 200); assert.equal(rejoin.data.dev, undefined); ok('khoá vì làm hỏng: email ấy không đăng ký lại được');
  const feed3 = await call('/corrections?after=0', { method: 'GET', origin: null });
  assert.ok(feed3.data.items.some(i => i.by_name === 'Tâm An')); ok('khoá: tên trong lịch sử công khai giữ nguyên');
  const adminMe = await call('/me', { method: 'GET', cookie: admin });
  assert.equal(adminMe.data.user.can_invite, true); ok('Quản trị không bị dừng quyền mời');

  // Các hàng "sửa" đổi thẳng ở cơ sở dữ liệu cho phép thử ngưỡng người mới có thể đã được chọn xem lại: xét hết trước.
  for (let q = await call('/reviews/next', { cookie: reviewer }); q.data.review && q.data.review.recheck; q = await call('/reviews/next', { cookie: reviewer })) {
    await call(`/reviews/${q.data.review.id}`, { cookie: reviewer, body: { result: 'accept' } });
  }
  // Mẫu xem lại lượt hai: hàng được nhận ở lượt một chưa vào bản công khai cho tới khi người kiểm thứ hai giữ lại.
  let before = (await call('/corrections?after=0', { method: 'GET', origin: null })).data.items.length;
  for (const verdict of ['accept', 'return']) {
    const tk = await call('/tasks/next', { cookie: admin });
    assert.ok(tk.data.task, 'còn hàng để thử xem lại');
    await call(`/tasks/${tk.data.task.id}/submit`, { cookie: admin, body: { decision: 'keep' } });
    const first = await call('/reviews/next', { cookie: reviewer });
    assert.ok(first.data.review && !first.data.review.recheck);
    const forced = await call(`/reviews/${first.data.review.id}`, { cookie: reviewer, body: { result: 'accept', test_recheck: true } });
    assert.equal(forced.status, 200);
    const mid = await call('/corrections?after=0', { method: 'GET', origin: null });
    assert.equal(mid.data.items.length, before, 'chưa công khai khi chưa qua lượt hai');
    assert.notEqual((await call('/reviews/next', { cookie: reviewer })).data.review?.id, first.data.review.id, 'người kiểm lượt một không tự xem lại');
    assert.notEqual((await call('/reviews/next', { cookie: admin })).data.review?.id, first.data.review.id, 'người gửi không tự xem lại');
    const second = await call('/reviews/next', { cookie: admin2 });
    assert.equal(second.data.review.recheck, true); assert.equal(second.data.review.id, first.data.review.id);
    assert.equal((await call(`/reviews/${second.data.review.id}`, { cookie: reviewer, body: { result: verdict } })).data.error, 'already_decided');
    assert.equal((await call(`/reviews/${second.data.review.id}`, { cookie: admin2, body: { result: verdict } })).status, 200);
    const after = await call('/corrections?after=0', { method: 'GET', origin: null });
    assert.equal(after.data.items.length, before + (verdict === 'accept' ? 1 : 0));
    before = after.data.items.length;
    ok(verdict === 'accept' ? 'xem lại lượt hai: giữ lại thì mới vào bản công khai' : 'xem lại lượt hai: hoàn lại thì không công khai, việc về hàng chờ');
  }

  // Bài đã kiểm duyệt hoàn chỉnh: đường công khai chỉ trả mã bài, không tên người, không email; bài còn hàng chưa xong không có trong danh sách.
  const rv = await call('/reviewed', { method: 'GET', origin: null });
  assert.equal(rv.status, 200); assert.equal(rv.data.ok, true); assert.ok(Array.isArray(rv.data.suttas));
  assert.ok(rv.data.suttas.every(x => /^[a-z]+\d+(\.\d+)*(-\d+)?$/.test(x)));
  assert.equal(JSON.stringify(rv.data).includes('@'), false);
  assert.deepEqual(Object.keys(rv.data).sort(), ['ok', 'suttas']); ok('bài hoàn chỉnh: chỉ có mã bài');

  // Nút "Có giúp ích không?": không cần đăng nhập, chỉ đếm, chặn trang lạ và trang khác gọi vào.
  assert.equal((await call('/helpful', { body: { page: '/dpt/dn1/', vote: 'yes' } })).status, 200);
  await call('/helpful', { body: { page: '/dpt/dn1/', vote: 'yes' } });
  await call('/helpful', { body: { page: '/sadda/samatha/', vote: 'no' } });
  assert.equal((await call('/helpful', { body: { page: 'https://evil.example/', vote: 'yes' } })).status, 400);
  assert.equal((await call('/helpful', { body: { page: '/dpt/dn1/', vote: 'maybe' } })).status, 400);
  assert.equal((await call('/helpful', { body: { page: '/dpt/dn1/', vote: 'yes' }, origin: 'https://evil.example' })).status, 403);
  const hov = await call('/admin/overview', { cookie: admin });
  const h1 = hov.data.helpful.find(h => h.page === '/dpt/dn1/');
  assert.equal(h1.yes, 2); assert.equal(h1.no, 0);
  assert.equal(Object.keys(h1).sort().join(','), 'no,page,yes'); ok('nút giúp ích: chỉ đếm theo trang, chặn trang lạ và nơi gọi lạ');

  // Khung "Liên hệ để tham gia": không cần đăng nhập, kiểm tên và email, chặn nơi gọi lạ, Quản trị chỉ thấy số đếm.
  assert.equal((await call('/lien-he', { body: { display_name: 'Diệu Tâm', email: 'dt@vi-du.org', note: 'Biết Pāli', turnstile: 'x' } })).status, 200);
  assert.equal((await call('/lien-he', { body: { display_name: 'Diệu Tâm', email: 'khong-phai-email', turnstile: 'x' } })).data.error, 'email_invalid');
  assert.equal((await call('/lien-he', { body: { display_name: 'a', email: 'dt@vi-du.org', turnstile: 'x' } })).data.error, 'name_short');
  assert.equal((await call('/lien-he', { body: { display_name: 'Diệu Tâm', email: 'dt@vi-du.org', note: 'x'.repeat(1001), turnstile: 'x' } })).status, 400);
  assert.equal((await call('/lien-he', { body: { display_name: 'Diệu Tâm', email: 'dt@vi-du.org', turnstile: 'x' }, origin: 'https://evil.example' })).status, 403);
  const lov = await call('/admin/overview', { cookie: admin });
  assert.equal(lov.data.stats.lien_he_week, 1); assert.equal(lov.data.stats.lien_he_unmailed, 0);
  assert.ok(!JSON.stringify(lov.data).includes('dt@vi-du.org')); ok('khung liên hệ: lưu, chuyển thư, kiểm tên và email, Quản trị không thấy email');

  // Góp bổ sung từ điển tên riêng (src/tu-dien.js): góp, trùng, máy kiểm, quyền duyệt, dòng Sư đã quyết, đường công khai.
  const g1 = await call('/tu-dien/gop', { cookie: reviewer, body: { viet: 'Suppiya', pali: 'Suppiya', loai: 'nguoi', viec: 'sua', sutta: 'dn1', row_no: 3, note: 'suppiyo ở cột 1' } });
  assert.equal(g1.status, 200, JSON.stringify(g1.data));
  assert.ok(g1.data.kiem.in_row); assert.equal(g1.data.kiem.giong, 100); ok('góp từ điển: nhận đề xuất, máy kiểm có trong bản Pāli của hàng');
  const g2 = await call('/tu-dien/gop', { cookie: admin2, body: { viet: 'Suppiya', pali: 'Suppiya', viec: 'sua', sutta: 'dn1', row_no: 3 } });
  assert.equal(g2.data.merged, true); assert.equal(g2.data.id, g1.data.id); ok('góp từ điển: đề xuất trùng thành người cùng ý');
  assert.equal((await call('/tu-dien/gop', { cookie: reviewer, body: { viet: 'Kosala', pali: 'Kosala', viec: 'sua', sutta: 'dn1', row_no: 3 } })).data.error, 'viet_not_in_row');
  assert.equal((await call('/tu-dien/gop', { cookie: reviewer, body: { viet: 'Suppiya', pali: '<b>x</b>', viec: 'sua', sutta: 'dn1', row_no: 3 } })).data.error, 'pali_chars');
  assert.equal((await call('/tu-dien/gop', { cookie: reviewer, body: { viet: 'Suppiya', pali: 'Suppiya', viec: 'xoa', sutta: 'dn1', row_no: 3 } })).data.error, 'bad_viec');
  ok('góp từ điển: chặn chữ không có trong hàng, chữ cái lạ, việc lạ');
  assert.equal((await call('/tu-dien/cho', { cookie: reviewer })).data.error, 'dict_reviewer_only'); ok('chưa được giao thì không duyệt từ điển');
  await call(`/admin/volunteers/${rvId}`, { cookie: admin, body: { action: 'grant_dict' } });
  assert.equal((await call('/me', { method: 'GET', cookie: reviewer })).data.user.can_dict, true);
  const q1 = await call('/tu-dien/cho', { cookie: reviewer });
  const it1 = q1.data.items.find(i => i.id === g1.data.id);
  assert.equal(it1.mine, true); assert.equal(it1.cung_y, 1); assert.equal(it1.by_name, 'Người Kiểm');
  assert.equal(JSON.stringify(q1.data).includes('@'), false);
  assert.equal((await call(`/tu-dien/${g1.data.id}/xet`, { cookie: reviewer, body: { result: 'nhan' } })).data.error, 'not_own');
  ok('Quản trị giao quyền duyệt từ điển; không ai duyệt đề xuất của chính mình; không có email');
  const g3 = await call('/tu-dien/gop', { cookie: admin2, body: { viet: 'Brahmadatta', pali: 'Brahmadattā', viec: 'di_ban', sutta: 'dn1', row_no: 3 } });
  assert.equal(g3.data.kiem.can_qt, true);
  assert.equal((await call(`/tu-dien/${g3.data.id}/xet`, { cookie: reviewer, body: { result: 'nhan' } })).data.error, 'admin_only_row');
  assert.equal((await call('/tu-dien/cho', { cookie: admin, body: { loc: 'qt' } })).data.items.length, 1);
  ok('dòng Sư đã quyết: người được giao không nhận được, chỉ Quản trị');
  assert.equal((await call(`/tu-dien/${g1.data.id}/xet`, { cookie: admin, body: { result: 'nhan', trang_thai: 'duyet', loai: 'nguoi' } })).status, 200);
  assert.equal((await call(`/tu-dien/${g1.data.id}/xet`, { cookie: admin2, body: { result: 'khong' } })).data.error, 'already_decided');
  assert.equal((await call(`/tu-dien/${g3.data.id}/xet`, { cookie: reviewer, body: { result: 'khong', note: 'Bản Pāli viết Brahmadatta' } })).status, 200);
  const mine = await call('/tu-dien/cua-toi', { cookie: admin2 });
  const m3 = mine.data.items.find(i => i.id === g3.data.id);
  assert.equal(m3.status, 'khong'); assert.equal(m3.review_note, 'Bản Pāli viết Brahmadatta'); assert.ok(mine.data.left < mine.data.cap);
  ok('xét đề xuất: nhận một lần; người góp thấy lời người duyệt và số còn góp được hôm nay');
  const pub = await call('/tu-dien/da-nhan?after=0', { method: 'GET', origin: null });
  assert.equal(pub.data.items.length, 1);
  assert.deepEqual(Object.keys(pub.data.items[0]).sort(), ['admin', 'id', 'loai', 'pali', 'reviewed_at', 'row_no', 'sutta', 'trang_thai', 'viet']);
  assert.equal(pub.data.items[0].trang_thai, 'duyet'); assert.equal(pub.data.items[0].admin, true);
  ok('đường công khai chỉ trả mục đã nhận, không tên người');
  const dov = await call('/admin/overview', { cookie: admin });
  assert.equal(dov.data.stats.tu_dien_cho, 0); ok('tổng quan Quản trị đếm đề xuất từ điển đang chờ');

  const out = await call('/logout', { cookie: admin2 });
  assert.equal((await call('/me', { method: 'GET', cookie: admin2 })).data.user, null); ok('đăng xuất');
}

async function phaseD() {
  const h = await call('/health', { method: 'GET' });
  assert.equal(h.data.phase, 'D');
  const r = await call('/register', { body: { display_name: 'Tự Đến', email: 'tu@vi-du.org', turnstile: 'x', public_name_ack: true } });
  assert.equal(r.status, 200);
  assert.match(r.data.dev.subject, /vào làm quen/); ok('tự đăng ký: thư "vào làm quen", không chờ duyệt');
  const a = await call('/auth', { body: { token: tokenOf(r.data.dev.link) } });
  const me = await call('/me', { method: 'GET', cookie: a.cookie });
  assert.equal(me.data.user.status, 'trial'); ok('giai đoạn D: tự đăng ký thì chờ làm quen');
  await welcome(a.cookie);
  assert.equal((await call('/welcome/done', { cookie: a.cookie })).status, 200);   // báo lại không sao
  assert.equal((await call('/quiz/start', { cookie: a.cookie })).data.error, 'admin_only');   // đường bài thử đã bỏ
  ok('làm quen xong là vào việc; không còn bài thử');

  const admin = await signIn('qt1@vi-du.org');
  // Người mới giữ dưới 8/10: không khoá, vẫn làm tiếp, Quản trị được báo đúng một lần.
  // Hàng "Đồng ý bản máy" được chấp nhận không tính: ba hàng ấy để số đã xem vẫn bằng 0.
  await sendRows(a.cookie, 3);
  await reviewAll(admin);
  const keepsOnly = (await call('/admin/overview', { cookie: admin })).data.volunteers.find(v => v.display_name === 'Tự Đến');
  assert.equal(keepsOnly.newcomer, 1); assert.deepEqual(keepsOnly.newc, { kept: 0, seen: 0 });
  ok('người mới chỉ có hàng "Đồng ý bản máy": chưa tính hàng nào vào ngưỡng 8/10');
  await sendRows(a.cookie, 10);
  asChange('Tự Đến');
  await reviewAll(admin, (i) => (i < 3 ? 'return' : 'accept'));
  await sendRows(a.cookie, 1);
  asChange('Tự Đến');
  await reviewAll(admin, () => 'return');
  const after = await call('/admin/overview', { cookie: admin });
  const row = after.data.volunteers.find(v => v.display_name === 'Tự Đến');
  assert.equal(row.status, 'active'); assert.equal(row.newcomer, 1); assert.equal(row.newc.seen, 10);
  assert.equal(after.data.flags.filter(f => f.kind === 'newcomer_below').length, 1);
  assert.equal((await call('/tasks/next', { cookie: a.cookie })).status, 200);
  ok('chưa đạt 8/10: không khoá, vẫn làm tiếp, Quản trị được báo một lần');

  const r2 = await call('/register', { body: { display_name: 'Người Hai', email: 'hai@vi-du.org', turnstile: 'x', public_name_ack: true } });
  assert.equal(r2.status, 200);

  const r3 = await call('/register', { body: { display_name: 'Người Ba', email: 'ba@vi-du.org', turnstile: 'x', public_name_ack: true } });
  const c = await call('/auth', { body: { token: tokenOf(r3.data.dev.link) } });
  assert.equal((await call('/me', { method: 'GET', cookie: c.cookie })).data.user.status, 'paused');
  assert.equal((await call('/welcome/done', { cookie: c.cookie })).data.error, 'paused');
  ok('tài khoản mới thứ ba cùng một IP trong ngày: tạm dừng, báo Quản trị; không tự làm quen qua được');
  const cid = (await call('/me', { method: 'GET', cookie: c.cookie })).data.user.id;
  await call(`/admin/volunteers/${cid}`, { cookie: admin, body: { action: 'unpause' } });
  assert.equal((await call('/me', { method: 'GET', cookie: c.cookie })).data.user.status, 'trial');
  ok('mở lại người chưa từng vào việc: về bước làm quen');

  const d = await oidcFlow({ intent: 'register', display_name: 'Người Bốn', public_name_ack: true }, { sub: 'd4' });
  assert.ok(d.cookie);
  assert.equal((await call('/me', { method: 'GET', cookie: d.cookie })).data.user.status, 'trial');
  assert.equal((await call('/tasks/next', { cookie: d.cookie })).data.error, 'welcome_required');
  for (const [pth, body] of [['/tasks/1/submit', { decision: 'keep' }], ['/tasks/1/release', {}], ['/reviews/next', {}], ['/reviews/1', { decision: 'accept' }],
    ['/tu-dien/gop', { viet: 'x', pali: 'y', viec: 'sua' }], ['/focus', { sutta: 'mn10' }], ['/invites', {}]]) {
    const r = await call(pth, { cookie: d.cookie, body });
    assert.equal(r.status, 403, pth); assert.equal(r.data.error, 'welcome_required', pth);
  }
  ok('chưa làm quen xong: mọi đường gửi đề xuất, duyệt, góp từ điển đều bị chặn ở máy chủ');
  // Vào trước, hỏi tên sau (13/12/2026): bấm hãng không cần tên, không cần ô đồng ý, không cần Turnstile.
  // Bấm hai lần trước khi điền tên: hai thẻ, chỉ một tài khoản. Thẻ không lấy tên hay email của hãng.
  const who = { sub: 'd-twice', email: 'hang-moi@vi-du.org', email_verified: true };
  const t1 = (await oidcFlow({ intent: 'login' }, who)).location.match(/#s=(.+)$/)[1];
  const t2 = (await oidcFlow({ intent: 'login' }, who)).location.match(/#s=(.+)$/)[1];
  const probe = await call('/signup', { body: { token: t1 } });
  assert.equal(probe.data.need_name, true); assert.equal(probe.data.name, '');
  const noAck = await call('/signup', { body: { token: t1, display_name: 'Người Hai Thẻ' } });
  assert.equal(noAck.data.need_name, true); assert.equal(noAck.cookie, null);
  const first = await call('/signup', { body: { token: t1, display_name: 'Người Hai Thẻ', public_name_ack: true } });
  const second = await call('/signup', { body: { token: t2, display_name: 'Tên Khác', public_name_ack: true } });
  const idOf = async (r) => (await call('/me', { method: 'GET', cookie: r.cookie })).data.user.id;
  assert.equal(await idOf(first), await idOf(second));
  ok('hãng, giai đoạn D: hỏi tên sau, chưa đồng ý thì chưa tạo tài khoản, hai thẻ chỉ ra một tài khoản');

  // Vào việc ngay: gửi khung Liên hệ thì nhận ngay thư mời vào việc, mỗi email một lần; email đã có tài khoản thì không.
  const lh = (body) => call('/lien-he', { body: { turnstile: 'x', ...body } });
const sTok = (link) => link.split('#s=')[1];
  const m1 = await lh({ display_name: 'Maggadassana', email: 'mg@vi-du.org' });
  assert.equal(m1.status, 200); assert.ok(m1.data.dev && sTok(m1.data.dev.link), 'gửi khung Liên hệ phải nhận ngay thẻ vào việc');
  const s1 = await call('/signup', { body: { token: sTok(m1.data.dev.link) } });
  assert.equal(s1.data.need_name, true); assert.equal(s1.data.name, 'Maggadassana'); assert.ok(!s1.cookie);
  const s2 = await call('/signup', { body: { token: sTok(m1.data.dev.link), display_name: 'Maggadassana', public_name_ack: true } });
  assert.equal(s2.status, 200); assert.ok(s2.cookie);
  // Cùng một IP thử đã tạo nhiều tài khoản trong ngày nên tài khoản này bị tạm dừng; tên thì phải đúng.
  const meS = (await call('/me', { method: 'GET', cookie: s2.cookie })).data.user;
  assert.equal(meS.name, 'Maggadassana'); assert.ok(['trial', 'paused'].includes(meS.status));
  assert.equal((await call('/signup', { body: { token: sTok(m1.data.dev.link), display_name: 'Maggadassana', public_name_ack: true } })).data.error, 'token_expired');
  ok('thẻ vào việc: tên điền sẵn, đồng ý rồi vào làm quen; dùng một lần');
  const m2 = await lh({ display_name: 'Tự Đến', email: 'tu@vi-du.org' });
  const s3 = await call('/signup', { body: { token: sTok(m2.data.dev.link) } });
  assert.equal(s3.status, 200); assert.ok(s3.cookie); assert.equal(s3.data.need_name, undefined);
  ok('đã có tài khoản: gửi khung Liên hệ vẫn nhận thẻ, bấm là vào thẳng');
  const l1 = await call('/login', { body: { email: 'moi-den@vi-du.org', turnstile: 'x' } });
  assert.match(l1.data.dev.subject, /vào làm quen/); assert.ok(sTok(l1.data.dev.link));
  ok('email chưa có tài khoản ở ô đăng nhập: nhận thư vào làm quen');
  const ov = await call('/admin/overview', { cookie: admin });
  assert.equal(ov.data.stats.lien_he_invited, 2); ok('vào việc ngay: đếm số email đã nhận thư');
}

startOidc().then(() => (PHASE === 'D' ? phaseD() : phaseA()))
  .then(() => { console.log(`# pass ${step}`); oidcServer?.close(); })
  .catch(e => { console.error('not ok', e); process.exit(1); });
