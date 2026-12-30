// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkMisalign, parsePage, KIEU_LECH, GHEP_LOI_DAY } from '../src/rules.js';

const rows = parsePage(readFileSync(new URL('../../../dpt/mn10/index.html', import.meta.url), 'utf8'));
const at = rows.findIndex((r) => r.label === '48.1–48.4');
const b = rows[at].vi[0];
const so = (pali_ids, vi_b = b) => checkMisalign({ kieu: 'so', vi_b, pali_ids }, rows, at);

test('đọc trang kinh: số câu theo span.sg, hàng theo thứ tự', () => {
  assert.equal(rows[at - 1].label, '48.0'); assert.equal(rows[at - 1].hasVi, false);
  assert.deepEqual(rows[at].pali.flatMap((g) => g.ids), ['48.1', '48.2', '48.3', '48.4']);
  assert.ok(rows[at - 2].pali.flatMap((g) => g.ids).includes('47.4'));
});

test('chỉ nhận số câu của hàng trước, hàng này, hàng sau', () => {
  assert.deepEqual(so(['47.4']), { ok: true, kieu: 'tren', viIds: '48.1–48.4', paliIds: '47.4' });
  assert.equal(so(['48.1']).kieu, 'cat_sai');
  assert.equal(so(['1.2']).code, 'bad_number');
  assert.equal(so(['47.99']).code, 'bad_number');
  assert.equal(so([]).code, 'bad_number');
  assert.equal(so(['47.4', '47.4']).code, 'bad_number');
  assert.equal(so('47.4').code, 'bad_number');
  assert.equal(so([47.4]).code, 'bad_number');
  assert.equal(so(['48.1', '48.2', '48.3', '48.4']).code, 'same_number');
  assert.equal(so(['47.4'], 99999).code, 'bad_sentence');
});

test('thiếu câu thì không cần số; kiểu gõ tay cũ bị từ chối', () => {
  assert.equal(KIEU_LECH.length, 6);
  assert.equal(checkMisalign({ kieu: 'thieu_viet', ghi_chu: 'chữ tự do' }, rows, at).ok, true);
  for (const kieu of ['khac', 'tren', 'duoi', 'cat_sai', undefined]) assert.equal(checkMisalign({ kieu }, rows, at).code, 'bad_kieu');
});

test('giới hạn mỗi ngày là 30 lần báo', () => {
  assert.equal(GHEP_LOI_DAY, 30);
});
