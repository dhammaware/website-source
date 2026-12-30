// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Chính sách: không lưu email do hãng trả về. Người đăng nhập hãng lần đầu (chưa có tên) được ghi một thẻ tạm
// trong signup_tokens; thẻ ấy không được mang email.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { sha256 } from '../src/lib.js';

const BASE = 'http://oidc.test';
const b64u = (b) => Buffer.from(b).toString('base64url');

test('đăng nhập hãng lần đầu: thẻ tạm không ghi email của hãng', async (t) => {
  const { publicKey, privateKey } = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const jwk = { ...(await crypto.subtle.exportKey('jwk', publicKey)), kid: 'k1' };
  const nowS = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1' }));
  const body = b64u(JSON.stringify({ iss: BASE, aud: 'dev-client', sub: 'u1', exp: nowS + 300, iat: nowS, nonce: 'n1',
    email: 'someone@vi-du.org', email_verified: true }));
  const sig = b64u(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, new TextEncoder().encode(`${head}.${body}`)));
  t.mock.method(globalThis, 'fetch', async (url) => Response.json(
    String(url).endsWith('/jwks') ? { keys: [jwk] } : { id_token: `${head}.${body}.${sig}` }));

  const bind = 'b'.repeat(43), bindHash = await sha256(bind);   // cookie tạm của lượt đăng nhập và bản băm D1 giữ
  const writes = [];
  const DB = { prepare: (sql) => {
    let args = [];
    const stmt = {
      bind: (...a) => { args = a; return stmt; },
      first: async () => (sql.startsWith('DELETE FROM oauth_states') ? { nonce: 'n1', verifier: 'v', intent: 'login', bind_hash: bindHash } : null),
      run: async () => { writes.push({ sql, args }); return {}; },
      all: async () => ({ results: [] }),
    };
    return stmt;
  } };
  const env = { DB, SITE_ORIGIN: 'https://dhammaware.org', RATE_PEPPER: 'p', PHASE: 'D', DEV_MODE: '1', OIDC_DEV_BASE: BASE };
  const r = await worker.fetch(new Request('https://dhammaware.org/api/dpt/oauth/callback/dev?code=c&state=' + 'x'.repeat(43),
    { headers: { Cookie: '__Host-dpt-oauth=' + bind } }), env, {});
  assert.match(r.headers.get('Location'), /\/dpt\/contribute\/#s=/);
  const insert = writes.find((w) => w.sql.includes('INSERT INTO signup_tokens'));
  assert.ok(insert);
  assert.equal(insert.args[1], '');
  assert.ok(!JSON.stringify(writes).includes('someone@vi-du.org'));
});
