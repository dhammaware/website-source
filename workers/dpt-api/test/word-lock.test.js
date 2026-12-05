// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/rules.js';

const W = globalThis.dptWord;
const base = 'khi mang áo Sanghati (Tăng già lê), mang bát.';

test('đề xuất chỉ khác ở chữ đơn là cách viết khác của chính chữ ấy', () => {
  const ok = W.checkProposal(base, base.replace('Sanghati', 'Saṅghāṭi'));
  assert.equal(ok.ok, true); assert.deepEqual(ok.changes.map((c) => [c.from, c.to]), [['Sanghati', 'Saṅghāṭi']]);
  assert.equal(W.checkProposal('Ðó là Nan-da-na', 'Đó là Nandana').ok, true);
  for (const bad of [
    base.replace('Sanghati', 'Cà-sa'),            // chữ khác
    base.replace('Sanghati', 'Saṅghāṭi mới'),     // thêm chữ
    base.replace(' mang bát', ''),                // bớt chữ
    base.replace(',', ';'),                       // đổi dấu câu
    base + ' Thêm',
    'Câu hoàn toàn khác',
  ]) assert.equal(W.checkProposal(base, bad).code, 'proposal_locked', bad);
  assert.equal(W.checkProposal(base, base).code, 'proposal_unchanged');
  assert.equal(W.checkProposal(base, '').code, 'proposal_required');
  assert.equal(W.checkProposal(base, 'a'.repeat(20001)).code, 'proposal_locked');
});

test('gợi ý gốc chữ lấy từ câu Pāli của hàng; không chắc thì không gợi ý', () => {
  const p = 'ālokite vilokite sampajānakārī hoti, saṅghāṭipattacīvaradhāraṇe sampajānakārī hoti';
  assert.deepEqual(W.suggest('Sanghati', p, true), { word: 'Saṅghāṭi', evidence: ['saṅghāṭipattacīvaradhāraṇe'] });
  assert.equal(W.suggest('Kammasadhamma', 'kurūsu viharati kammāsadhammaṁ nāma kurūnaṁ nigamo.', true).word, 'Kammāsadhamma');
  assert.equal(W.suggest('Kuru', 'kurūsu viharati kurūnaṁ nigamo', false), null);      // đã đúng
  assert.equal(W.suggest('mang', 'maṅgalaṁ', false), null);                           // chữ Việt thường
  assert.equal(W.suggest('Sariputta', 'bhagavā etadavoca', true), null);             // câu không có chữ ấy
  assert.equal(W.suggest('Kosala', 'kosalaṁ kosalāya kosalā', false), null);               // chữ Việt không dấu, hai gốc: không đoán
  assert.equal(W.suggest('Gotama', 'gotamassa gotāmassa', true), null);
});
