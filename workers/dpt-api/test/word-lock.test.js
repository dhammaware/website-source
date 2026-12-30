// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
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

// ---- Tô sáng chéo cột 1 (B3): matchesIn và excerpt thuần túy; không chắc thì không tô ----
test('matchesIn: dạng chia cách, chữ ghép; không chắc thì rỗng', () => {
  const p = 'atha kho bhagavā kimbilo ca saṅghāṭi-patta ca saṅghāṭipattacīvaradhāraṇe sampajānakārī';
  const m = W.matchesIn('Kimbila', p);
  assert.deepEqual(m, [{ index: 3, form: 'kimbilo', start: 0, end: 7 }]);                          // dạng chia cách: tô cả chữ
  const g = W.matchesIn('Saṅghāṭi', p);
  assert.deepEqual(g.map((x) => [x.index, x.form, x.start, x.end]), [[5, 'saṅghāṭi-patta', 0, 8], [7, 'saṅghāṭipattacīvaradhāraṇe', 0, 8]]);
  assert.deepEqual(W.matchesIn('Patta', p).map((x) => [x.form, x.start, x.end]), [['saṅghāṭi-patta', 9, 14]]);   // phần giữa gạch nối
  assert.deepEqual(W.matchesIn('Bhagavā', p).map((x) => x.form), ['bhagavā']);
  assert.deepEqual(W.matchesIn('Sariputta', p), []);                                              // không có trong câu
  assert.deepEqual(W.matchesIn('Kim', p), []);                                                   // quá ngắn
  assert.deepEqual(W.matchesIn('hai chữ', p), []);                                                // không phải một chữ
  assert.deepEqual(W.matchesIn('Kimbila', ''), []);
  assert.deepEqual(W.matchesIn('Kimbila', 'kimbilassa kimbilā'), [{ index: 0, form: 'kimbilassa', start: 0, end: 10 }, { index: 1, form: 'kimbilā', start: 0, end: 7 }]);
});

test('matchesIn không phân biệt ṃ/ṁ và hoa thường; vị trí không lệch khi câu có dấu câu', () => {
  const p = 'Saṅghāṭiṃ, catugguṇaṃ paññāpetvā;';
  assert.deepEqual(W.matchesIn('Saṅghāṭiṁ', p).map((x) => [x.index, x.form]), [[0, 'Saṅghāṭiṃ']]);
  assert.deepEqual(W.matchesIn('catugguṇaṁ', p).map((x) => x.index), [1]);
});

test('excerpt: giữ trọn chữ khớp, cắt ở ranh giới chữ, vị trí tô sáng đúng trong đoạn trích', () => {
  const p = 'evaṁ me sutaṁ ekaṁ samayaṁ bhagavā kurūsu viharati kammāsadhammaṁ nāma kurūnaṁ nigamo tatra kho bhagavā bhikkhū āmantesi';
  const m = W.matchesIn('Kammāsadhamma', p), e = W.excerpt(p, m, 40);
  assert.ok(e.text.length <= 40 + 6, e.text);
  assert.ok(e.text.startsWith('… ') && e.text.endsWith(' …'));
  assert.deepEqual(e.matches.map((x) => e.text.slice(x.start, x.end)), ['kammāsadhammaṁ']);
  assert.deepEqual(W.excerpt('ngắn thôi', [], 80), { text: 'ngắn thôi', matches: [] });
  const e2 = W.excerpt(p, [], 30); assert.ok(e2.text.startsWith('evaṁ') && e2.text.endsWith(' …'));
});

test('excerpt: chữ khớp là phần đầu của chữ ghép dài hơn giới hạn vẫn được giữ trọn và tô', () => {
  const long = 'saṅghāṭipattacīvaradhāraṇasampajānakārī';   // 39 ký tự, một chữ ghép liền
  const p = 'atha kho bhagavā bhikkhū āmantesi ' + long + ' hoti ca puna';
  const m = W.matchesIn('Saṅghāṭi', p);
  assert.equal(m.length, 1);
  for (const max of [20, 30, 40]) {
    const e = W.excerpt(p, m, max);
    assert.ok(e.text.includes(long), `max ${max}: ${e.text}`);
    assert.equal(e.matches.length, 1, `max ${max}`);
    assert.equal(e.text.slice(e.matches[0].start, e.matches[0].end), 'saṅghāṭi');
  }
  // chữ khớp ở cuối câu dài
  const q = long + ' ' + 'x'.repeat(5) + ' hoti '.repeat(20);
  const e2 = W.excerpt(q, W.matchesIn('Saṅghāṭi', q), 40);
  assert.ok(e2.text.startsWith(long) && e2.matches.length === 1);
});

// Sư báo 23/12/2026 (DN 2, 6.1–6.5): tên riêng trong bản dịch viết ở thân từ, không kèm đuôi -o, -aṁ của câu Pāli.
const DN2_6 = 'ayaṁ, deva, sañcayo belaṭṭhaputto saṅghī ceva gaṇī ca. Taṁ devo sañcayaṁ belaṭṭhaputtaṁ payirupāsatu. Appeva nāma devassa sañcayaṁ belaṭṭhaputtaṁ payirupāsato cittaṁ pasīdeyyā”ti.';
test('thân từ -aya: gợi ý "Sañcaya" thay cho "Sañcayo", "Sañcayaṁ"; tự gõ cũng được nhận, máy chủ nhận', () => {
  assert.deepEqual(W.candidates('Sanjaya', DN2_6, true).map((c) => c.word), ['Sañcaya']);
  assert.deepEqual(W.checkTyped('Sanjaya', 'sañcaya', DN2_6), { word: 'Sañcaya', code: null });
  const r = W.checkProposal('Mong Đại vương đến chiêm bái Sanjaya này.', 'Mong Đại vương đến chiêm bái Sañcaya này.', DN2_6);
  assert.equal(r.ok, true); assert.deepEqual(r.changes.map((c) => c.to), ['Sañcaya']);
  assert.equal(W.matchesIn('Sañcaya', DN2_6).length, 3);
});
test('thân từ: vẫn nhận dạng có trong câu, vẫn chặn chữ không có trong Pāli của hàng', () => {
  assert.equal(W.checkTyped('Sanjaya', 'Sañcayo', DN2_6).code, null);
  assert.equal(W.checkTyped('Sanjaya', 'Sañjaya', DN2_6).code, 'word_no_evidence');
  assert.deepEqual(W.candidates('nàya', 'ariyo cassa ñāyo paññāya sudiṭṭho hoti', true).map((c) => c.word), ['ñāya']);
  assert.ok(!W.candidates('Kannà', 'tā kaññāyo passati', true).some((c) => c.word === 'Kaññāya'), 'giống cái -āyo không ra gốc -āya');
});
