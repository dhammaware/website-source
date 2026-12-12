// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
import test from 'node:test';
import assert from 'node:assert/strict';
import { speed, allow, resetSpeedLimits, MAX_DOWN, MAX_UP, LIMIT_IP_PER_MIN, LIMIT_PER_DAY } from '../src/speed.js';

const env = { SPEED_ENABLED: '1' };
const req = (path, o = {}) => new Request('https://dhammaware.org' + path,
  { ...o, headers: { 'X-Sampajanna-Speed': '1', 'CF-Connecting-IP': '192.0.2.1', ...(o.headers || {}) } });

test('tắt thì 404; thiếu header riêng hoặc từ trang web khác cũng 404', async () => {
  resetSpeedLimits();
  assert.equal((await speed(req('/api/speed/down?bytes=10'), {})).status, 404);
  assert.equal((await speed(new Request('https://dhammaware.org/api/speed/down?bytes=10'), env)).status, 404);
  assert.equal((await speed(req('/api/speed/down?bytes=10', { headers: { Origin: 'https://x.example' } }), env)).status, 404);
  assert.equal((await speed(req('/api/speed/other'), env)).status, 404);
});

test('tải xuống: đúng số byte, không lưu đệm; quá trần hoặc sai thì từ chối', async () => {
  resetSpeedLimits();
  const r = await speed(req('/api/speed/down?bytes=600000'), env);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('Cache-Control'), /no-store/);
  assert.equal((await r.arrayBuffer()).byteLength, 600000);
  assert.equal((await (await speed(req('/api/speed/down?bytes=0'), env)).arrayBuffer()).byteLength, 0);
  for (const bad of [String(MAX_DOWN + 1), '-1', '1e9', 'abc', ''])
    assert.equal((await speed(req('/api/speed/down?bytes=' + bad), env)).status, 400);
});

test('tải lên: nhận rồi bỏ; thiếu hoặc quá độ dài, nói dối độ dài thì từ chối', async () => {
  resetSpeedLimits();
  const post = (n, len) => speed(req('/api/speed/up', { method: 'POST', body: new Uint8Array(n), headers: len === null ? {} : { 'Content-Length': String(len) } }), env);
  assert.equal((await post(1000, 1000)).status, 200);
  assert.equal((await post(10, null)).status, 411);
  assert.equal((await post(10, MAX_UP + 1)).status, 413);
  assert.equal((await post(MAX_UP + 1, 10)).status, 413);
});

test('giới hạn theo địa chỉ mỗi phút và trần ngày của một máy chủ', () => {
  resetSpeedLimits();
  for (let i = 0; i < LIMIT_IP_PER_MIN; i++) assert.ok(allow('a', 1000));
  assert.equal(allow('a', 1000), false);
  assert.ok(allow('b', 1000));
  assert.ok(allow('a', 61000));
  resetSpeedLimits();
  let n = 0;
  for (let i = 0; i < LIMIT_PER_DAY + 50; i++) if (allow('ip' + (i % 100), 1000 + Math.floor(i / 1000) * 60000)) n++;
  assert.equal(n, LIMIT_PER_DAY);
  assert.ok(allow('a', 86400000 + 1));
});
