// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
import test from 'node:test';
import assert from 'node:assert/strict';
import { tdKey, fold, checkViet, checkPali, similarity, paliInRow, vietInRow, dailyGopCap, shouldPauseGop, canReviewDict, needsAdmin, parseTsv } from '../src/tu-dien.js';

test('khoá giống td_key của fix_words.py: chữ thường, bỏ gạch nối, giữ dấu', () => {
  assert.equal(tdKey('Nan-da-na'), 'nandana');
  assert.notEqual(tdKey('Kosalà'), tdKey('Kosala'));
  assert.equal(fold('Nāḷandā'), 'nalanda'); assert.equal(fold('Đ'), 'd');
});

test('chữ Việt và chữ Pāli: kiểm độ dài, chữ cái', () => {
  assert.ok(checkViet('Malunkyaputta').ok); assert.ok(checkViet('Tăng già lê').ok);
  assert.equal(checkViet('a').code, 'viet_short'); assert.equal(checkViet('<script>').code, 'viet_chars');
  assert.equal(checkViet('abc123').code, 'viet_chars');
  assert.ok(checkPali('Mālukyaputta').ok); assert.ok(checkPali('Tissa Metteyya').ok); assert.ok(checkPali('Saṅghāṭi').ok);
  assert.equal(checkPali('Mà').code, 'pali_chars');   // dấu huyền không phải chữ Pāli
  assert.equal(checkPali('x<y').code, 'pali_chars'); assert.equal(checkPali('a'.repeat(61)).code, 'pali_long');
});

test('máy kiểm: giống chữ, có trong bản Pāli của hàng (kể cả biến cách, chữ ghép), chữ Việt có trong hàng', () => {
  assert.ok(similarity('Malunkyaputta', 'Mālukyaputta') >= 90);
  assert.ok(similarity('Kosala', 'Brahmadatta') < 50);
  assert.equal(paliInRow('Mālukyaputta', 'Atha kho āyasmato mālukyaputtassa rahogatassa'), 'mālukyaputtassa');
  assert.equal(paliInRow('Gotamī', 'mahāpajāpatigotamī upasaṅkami'), 'mahāpajāpatigotamī');
  assert.equal(paliInRow('Kosala', 'Evaṁ me sutaṁ'), null);
  assert.ok(vietInRow('Nan-da-na', 'Rồi Nandana đi'));
  assert.ok(vietInRow('Nàlandà', 'giữa Rājagaha và Nāḷandā'));
  assert.ok(!vietInRow('Kosala', 'Như vầy tôi nghe'));
});

test('trần góp mỗi ngày và tạm khoá nút góp', () => {
  assert.equal(dailyGopCap(0), 10); assert.equal(dailyGopCap(29), 10); assert.equal(dailyGopCap(30), 30);
  assert.equal(shouldPauseGop(Array(9).fill(false)), false);
  assert.equal(shouldPauseGop([...Array(5).fill(true), ...Array(5).fill(false)]), false);
  assert.equal(shouldPauseGop([...Array(4).fill(true), ...Array(6).fill(false)]), true);
});

test('quyền duyệt và dòng Sư đã quyết', () => {
  assert.ok(canReviewDict({ role: 'quan_tri' })); assert.ok(canReviewDict({ role: 'ra_soat', duyet_tu_dien: 1 }));
  assert.ok(!canReviewDict({ role: 'kiem_duyet', duyet_tu_dien: 0 }));
  assert.ok(needsAdmin({ trang_thai: 'duyet' })); assert.ok(needsAdmin({ trang_thai: 'di-ban' })); assert.ok(needsAdmin({ trang_thai: 'giu' }));
  assert.ok(needsAdmin({ trang_thai: 'cho', nguon: 'su' }));
  assert.ok(!needsAdmin({ trang_thai: 'cho', nguon: 'may' })); assert.ok(!needsAdmin(null));
});

test('đọc tệp ten-rieng.tsv', () => {
  const m = parseTsv('# chú thích\nviet\tpali\tloai\ttrang_thai\tso_lan\tbai\tnguon\tghi_chu\nKimbila\tKimila\t\tdi-ban\t46\tmn128\tmay\t\n');
  assert.equal(m.get('kimbila').trang_thai, 'di-ban');
});
