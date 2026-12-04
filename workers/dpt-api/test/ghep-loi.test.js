// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkGhepLoi, KIEU_LECH, GHEP_LOI_DAY } from '../src/rules.js';

test('kiểu lệch chỉ nhận sáu giá trị đã duyệt', () => {
  assert.deepEqual(KIEU_LECH, ['tren', 'duoi', 'thieu_viet', 'thieu_pali', 'cat_sai', 'khac']);
  for (const k of KIEU_LECH.slice(0, 5)) assert.equal(checkGhepLoi({ kieu: k }).ok, true);
  assert.equal(checkGhepLoi({ kieu: 'lech' }).code, 'bad_kieu');
  assert.equal(checkGhepLoi({}).code, 'bad_kieu');
  assert.equal(checkGhepLoi(null).code, 'bad_kieu');
});

test('"khác" bắt buộc ghi chú; ghi chú cắt ở 300 chữ, rỗng thì null', () => {
  assert.equal(checkGhepLoi({ kieu: 'khac' }).code, 'note_required');
  assert.equal(checkGhepLoi({ kieu: 'khac', ghi_chu: '   ' }).code, 'note_required');
  assert.equal(checkGhepLoi({ kieu: 'khac', ghi_chu: 'a'.repeat(400) }).ghi.length, 300);
  assert.equal(checkGhepLoi({ kieu: 'tren', ghi_chu: '' }).ghi, null);
  assert.equal(checkGhepLoi({ kieu: 'tren', ghi_chu: 'Kệ tóm tắt' }).ghi, 'Kệ tóm tắt');
});

test('giới hạn mỗi ngày là 30 lần báo', () => {
  assert.equal(GHEP_LOI_DAY, 30);
});
