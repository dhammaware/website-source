// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Lỗi bất ngờ (nhất là D1 hết hạn mức trong ngày): lời gọi API trả mã lỗi; đường quay về từ hãng đưa người dùng
// về trang /dpt/contribute/ thay vì hiện JSON.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const LIMIT = "D1_ERROR: exceeded D1's free tier daily row write limit";
function env(message) {
  const fail = async () => { throw new Error(message); };
  const stmt = { bind: () => stmt, first: fail, run: fail, all: fail };
  return { DB: { prepare: () => stmt, batch: fail }, SITE_ORIGIN: 'https://dhammaware.org',
    ALLOWED_ORIGINS: 'https://dhammaware.org', YAHOO_CLIENT_ID: 'id', YAHOO_CLIENT_SECRET: 's', RATE_PEPPER: 'p' };
}
const callback = 'https://dhammaware.org/api/dpt/oauth/callback/yahoo?code=abc&state=' + 'x'.repeat(43);
const start = () => new Request('https://dhammaware.org/api/dpt/oauth/start', { method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: 'https://dhammaware.org' }, body: JSON.stringify({ provider: 'yahoo' }) });

for (const [message, code, status] of [[LIMIT, 'db_daily_limit', 503], ['D1_ERROR: no such table: volunteers', 'server_error', 500]]) {
  test(`quay về từ hãng: ${code} thì về trang, không hiện JSON`, async () => {
    const r = await worker.fetch(new Request(callback), env(message), {});
    assert.equal(r.status, 303);
    assert.equal(r.headers.get('Location'), `https://dhammaware.org/dpt/contribute/#loi=${code}`);
  });
  test(`lời gọi API: ${code}`, async () => {
    const r = await worker.fetch(start(), env(message), {});
    assert.equal(r.status, status);
    assert.deepEqual(await r.json(), { ok: false, error: code });
  });
}
