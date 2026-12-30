// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Chống login CSRF: state đăng nhập bằng hãng chỉ dùng được với đúng trình duyệt đã bắt đầu (cookie tạm __Host-dpt-oauth).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { sha256, oauthBindCookie, OAUTH_BIND_COOKIE } from '../src/lib.js';

const callback = (cookie) => new Request('https://dhammaware.org/api/dpt/oauth/callback/yahoo?code=abc&state=' + 'x'.repeat(43),
  { headers: cookie ? { Cookie: cookie } : {} });

// Cơ sở dữ liệu giả: dòng state đã tồn tại với bản băm của mã gắn trình duyệt; mọi lệnh khác không làm gì.
function env(bindHash) {
  const calls = [];
  const DB = { prepare: (sql) => {
    const stmt = { bind: () => stmt, first: async () => { calls.push(sql);
      return sql.startsWith('DELETE FROM oauth_states') ? { nonce: 'n', verifier: 'v', intent: 'login', bind_hash: bindHash } : null; },
      run: async () => ({}), all: async () => ({ results: [] }) };
    return stmt; } };
  return { env: { DB, SITE_ORIGIN: 'https://dhammaware.org', YAHOO_CLIENT_ID: 'id', YAHOO_CLIENT_SECRET: 's', RATE_PEPPER: 'p' }, calls };
}

test('cookie tạm: tên __Host-, HttpOnly, Secure, Lax, 10 phút, không Domain', () => {
  const c = oauthBindCookie('abc');
  assert.ok(c.startsWith(OAUTH_BIND_COOKIE + '=abc;'));
  for (const part of ['Path=/', 'Secure', 'HttpOnly', 'SameSite=Lax', 'Max-Age=600']) assert.ok(c.includes(part), part);
  assert.ok(!/Domain=/i.test(c));
  assert.ok(oauthBindCookie('', 0).includes('Max-Age=0'));
});

for (const [name, cookie, hash] of [
  ['không có cookie', null, await sha256('a'.repeat(43))],
  ['cookie của lượt khác', OAUTH_BIND_COOKIE + '=' + 'z'.repeat(43), await sha256('a'.repeat(43))],
  ['dòng state cũ chưa có mã gắn trình duyệt', OAUTH_BIND_COOKIE + '=' + 'a'.repeat(43), null],
]) {
  test(`quay về từ hãng: ${name} thì từ chối, không gọi hãng`, async () => {
    const { env: e, calls } = env(hash);
    const r = await worker.fetch(callback(cookie), e, {});
    assert.equal(r.status, 303);
    assert.equal(r.headers.get('Location'), 'https://dhammaware.org/dpt/contribute/#loi=state_mismatch');
    assert.ok(!r.headers.getSetCookie().some((c) => c.startsWith('__Host-dpt=')), 'không được cấp phiên đăng nhập');
    assert.ok(r.headers.getSetCookie().some((c) => c.startsWith(OAUTH_BIND_COOKIE + '=;') && c.includes('Max-Age=0')), 'xoá cookie tạm');
    assert.equal(calls.filter((s) => s.startsWith('DELETE FROM oauth_states')).length, 1);   // state đã bị dùng một lần
  });
}
