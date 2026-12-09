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

// ---- Bấm chữ cột 3 (Sư duyệt mẫu 08/12/2026): máy chủ chỉ nhận chữ nước ngoài có trong Pāli của hàng ----
const pali = 'atha kho bhagavā saṅghāṭiṃ catugguṇaṃ paññāpetvā kimbilo ca assajissa ca sāvatthiyā';

test('chữ Việt thường khoá: không còn đổi "này" thành "nay", "đạo" thành "đào"', () => {
  const b = 'Rồi Thế Tôn này nói về đạo và Phật.';
  for (const [a, c] of [['này', 'nay'], ['đạo', 'đào'], ['Phật', 'phát']])
    assert.equal(W.checkProposal(b, b.replace(a, c), pali).code, 'word_locked', a);
});

test('chữ mới phải có trong Pāli của hàng, gần chữ gốc', () => {
  const b = 'khi mang áo Sanghati và Kimila';
  assert.equal(W.checkProposal(b, b.replace('Sanghati', 'Saṅghāṭi'), pali).ok, true);
  assert.equal(W.checkProposal(b, b.replace('Kimila', 'Kimbila'), pali).ok, true);        // không chỉ là cách viết khác: thiếu chữ b
  assert.equal(W.checkProposal(b, b.replace('Sanghati', 'Sāṅghāti'), pali).code, 'word_no_evidence');   // dấu đặt bừa
  assert.equal(W.checkProposal(b, b.replace('Kimila', 'Assaji'), pali).code, 'word_no_evidence');       // chữ có trong hàng nhưng xa chữ gốc
});

test('hoa, thường giữ như bản dịch', () => {
  const b = 'Sanghati và sanghati';
  assert.equal(W.checkProposal(b, 'saṅghāṭi và sanghati', pali).code, 'word_case');
  assert.equal(W.checkProposal(b, 'Saṅghāṭi và sanghati', pali).ok, true);
  assert.equal(W.checkProposal(b, 'SAṄGHĀṬI và sanghati', pali).code, 'word_case');
  assert.deepEqual(W.checkTyped('Kimila', 'kimbila', pali), { word: 'Kimbila', code: null });
  assert.equal(W.checkTyped('kimila', 'Kimbila', pali).word, 'kimbila');
  assert.equal(W.candidates('Sanghati', pali, true)[0].word, 'Saṅghāṭi');
  assert.equal(W.candidates('sanghati', pali, true)[0].word, 'saṅghāṭi');
});

test('hai lỗi trong một câu: mỗi chữ kiểm riêng, chữ máy bỏ sót vẫn gợi ý', () => {
  const b = 'Sanghati cùng Kimila';
  assert.equal(W.looksOff('Kimila', pali, false), true);       // máy không nghi nhưng cột 1 khác
  assert.equal(W.checkProposal(b, 'Saṅghāṭi cùng Kimbila', pali).ok, true);
  assert.equal(W.checkProposal(b, 'Saṅghāṭi cùng Kimbila', pali).changes.length, 2);
  assert.equal(W.checkProposal(b, 'Saṅghāṭi cùng Kimila', pali).changes.length, 1);          // sửa một chữ, để chữ kia
});

test('biến cách ở cột 1 không làm lệch: gốc chữ được trả về dạng bản dịch dùng', () => {
  const cases = [['Sanghati', 'saṅghāṭiyā saṅghāṭiyo', 'Saṅghāṭi'], ['Sanghati', 'saṅghāṭīnaṁ', 'Saṅghāṭi'], ['Sariputta', 'sāriputtassa', 'Sāriputta'],
    ['Sariputta', 'sāriputtena saddhiṁ', 'Sāriputta'], ['Sariputta', 'āyasmā sāriputto', 'Sāriputta'], ['Moggallana', 'moggallānassa', 'Moggallāna'],
    ['Savatthi', 'sāvatthiyā nikkhami', 'Sāvatthi'], ['Savatthi', 'sāvatthiyaṁ viharati', 'Sāvatthi'], ['Visakha', 'visākhāya upāsikāya', 'Visākhā'],
    ['Anathapindika', 'anāthapiṇḍikassa ārāme', 'Anāthapiṇḍika'], ['Ananda', 'ānandaṁ āmantesi', 'Ānanda'], ['Kammasadhamma', 'kammāsadhammanti', 'Kammāsadhamma'],
    ['Pasenadi', 'pasenadissa kosalassa', 'Pasenadi'], ['Mahapajapati', 'mahāpajāpatiyā gotamiyā', 'Mahāpajāpati']];
  for (const [w, p, want] of cases) {
    if (W.candidates(w, p, true).length) assert.ok(W.candidates(w, p, true).some((c) => c.word === want), `${w} / ${p}`);
    assert.equal(W.wordChange(w, want, p), null, `${w} → ${want}`);
  }
  assert.equal(W.wordChange('Visakha', 'Visākhā', 'visākhaṁ'), null);                       // -aṁ có thể là giống cái
  assert.equal(W.candidates('Gotama', 'gotamassa gotamo', true).length, 0);                 // đã đúng một gốc của hàng
});

test('người kiểm thấy dạng Pāli làm chứng cứ', () => {
  assert.deepEqual(W.evidenceFor('Saṅghāṭi', 'saṅghāṭiyā'), ['saṅghāṭiyā']);
  assert.deepEqual(W.evidenceFor('Xyz', 'saṅghāṭiyā'), []);
});
