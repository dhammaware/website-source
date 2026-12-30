// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
import test from 'node:test';
import { checkDomain, domainTakesMail } from '../src/email-mien.js';
import assert from 'node:assert';
const f = (m) => async (u) => ({ ok: true, json: async () => m[new URL(u).searchParams.get('type')] });
test('tên miền email', async () => {
  assert.equal(await domainTakesMail('x.com', f({ MX: { Status: 3 } })), false);
  assert.equal(await domainTakesMail('x.com', f({ MX: { Status: 0, Answer: [{ type: 15, data: '0 .' }] } })), false);
  assert.equal(await domainTakesMail('x.com', f({ MX: { Status: 0, Answer: [{ type: 15, data: '10 mx.x.com.' }] } })), true);
  assert.equal(await domainTakesMail('x.com', f({ MX: { Status: 0 }, A: { Status: 0 } })), false);
  assert.equal(await domainTakesMail('x.com', async () => { throw 1; }), true);
  assert.equal(checkDomain('a@b'), null);   assert.equal(checkDomain('gmail.com'), 'gmail.com');
});
