// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Kiểm thử assets/dpt-fix.js (lõi sửa chữ dùng chung, B3) trên trình duyệt thật bằng Playwright.
// Chạy: node tools/test-dpt-fix.mjs   (cần gói playwright; không có thì báo bỏ qua và thoát 0)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('bỏ qua: không có playwright'); process.exit(0); }
const src = (f) => readFileSync(fileURLToPath(new URL('../assets/' + f, import.meta.url)), 'utf8');
const b = await chromium.launch(); const p = await b.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
const html = '<!doctype html><html><head><meta charset="utf-8"></head><body><div id="c"><p class="para pali"><span class="n">8.1</span><span class="sg" data-id="a">atha kho bhagavā kimbilo ca saṅghāṭi-patta ca</span> <span class="sg" data-id="b">kimbilassa saṅghāṭipattacīvaradhāraṇe</span></p></div><div id="x"></div></body></html>';
await p.route('https://t.test/', (r) => r.fulfill({ contentType: 'text/html', body: html }));   // trang có origin thật để dùng sessionStorage
await p.goto('https://t.test/');
await p.addScriptTag({ content: src('dpt-word.js') }); await p.addScriptTag({ content: src('dpt-fix.js') });
const run = (f, a) => p.evaluate(f, a);
let n = 0; const ok = (name) => console.log(`ok ${++n} - ${name}`);

// tô sáng
let r = await run(() => { const el = document.querySelector('.pali'); const k = dptFix.highlight(el, 'Kimbila'); return { k, marks: [...el.querySelectorAll('mark.dpt-hl')].map((m) => m.textContent), text: el.textContent }; });
assert.deepEqual(r.marks, ['kimbilo', 'kimbilassa']); assert.equal(r.k, 2);
assert.ok(r.text.includes('8.1atha kho bhagavā kimbilo'), 'số đoạn không bị tô, chữ gốc không mất');
ok('highlight tô dạng chia cách ở cả hai câu, bỏ qua số đoạn');
r = await run(() => { const el = document.querySelector('.pali'); const before = el.textContent; dptFix.highlight(el, 'Patta'); const m = [...el.querySelectorAll('mark')].map((x) => x.textContent); dptFix.clearHighlight(el); return { m, same: el.textContent === before, left: el.querySelectorAll('mark').length }; });
assert.deepEqual(r.m, ['patta']); assert.ok(r.same); assert.equal(r.left, 0);
ok('chữ ghép: chỉ tô phần khớp; xoá tô trả lại đúng chữ gốc');
r = await run(() => { const el = document.querySelector('.pali'); return { k: dptFix.highlight(el, 'Sariputta'), marks: el.querySelectorAll('mark').length }; });
assert.equal(r.k, 0); assert.equal(r.marks, 0);
ok('không chắc thì không tô');
// đoạn trích
r = await run(() => { const el = document.getElementById('x'); const k = dptFix.excerptInto(el, 'evaṁ me sutaṁ ekaṁ samayaṁ bhagavā kurūsu viharati kammāsadhammaṁ nāma kurūnaṁ nigamo tatra kho', 'Kammāsadhamma', 40); return { k, text: el.textContent, mark: el.querySelector('mark').textContent }; });
assert.equal(r.k, 1); assert.equal(r.mark, 'kammāsadhammaṁ'); assert.ok(r.text.startsWith('… ') && r.text.length <= 46);
ok('excerptInto: trích ngắn, giữ trọn chữ khớp được tô');
// hàng nhiều chữ nghi
r = await run(() => { const w = [{ n: 0, text: 'A', marked: true }, { n: 1, text: 'B', marked: true }, { n: 2, text: 'c', marked: false }];
  return { all: dptFix.pendingDoubts(w, new Map(), new Set()), one: dptFix.pendingDoubts(w, new Map([[0, 'Ā']]), new Set([1])), p: dptFix.rowProposal(['', 'A', ' ', 'B', ' ', 'c', ''], w, new Map([[0, 'Ā']])) }; });
assert.deepEqual(r.all, [0, 1]); assert.deepEqual(r.one, []); assert.equal(r.p, 'Ā B c');
ok('pendingDoubts và rowProposal: một lượt gửi chung cả hàng');
// đồng bộ Đã gửi
r = await run(() => { const got = []; const off = dptFix.sent.on((d) => got.push(d.sutta + ':' + d.row)); dptFix.sent.mark('dn2', '6.1'); dptFix.sent.mark('dn2', '6.1'); off(); dptFix.sent.mark('dn2', '6.2');
  return { got, has: dptFix.sent.has('dn2', '6.1'), no: dptFix.sent.has('dn2', '9'), store: sessionStorage.getItem('dpt-fix-sent'), local: localStorage.length }; });
assert.deepEqual(r.got, ['dn2:6.1', 'dn2:6.1']); assert.ok(r.has && !r.no); assert.equal(r.store, '["dn2|6.1","dn2|6.2"]'); assert.equal(r.local, 0);
ok('sent: sự kiện tới mọi thẻ, sessionStorage không trùng, không dùng localStorage');
await p.evaluate(() => { dptFix.sent._reset(); });
r = await run(() => dptFix.sent.has('dn2', '6.2'));
assert.equal(r, true); ok('sent: đọc lại từ sessionStorage sau khi tải lại bộ nhớ');
// ô gõ chữ khác và nút nghi ngờ
r = await run(() => {
  const C = { ed_type: 'Gõ chữ khác', ed_one: 'Một chữ', ed_noev: 'Không có trong Pāli', ed_typed_ok: (x) => 'Hợp lệ: ' + x, ed_nocase: 'giữ hoa thường', ed_doubt: 'Ghi', ed_doubted: 'Đã ghi' };
  const seen = []; const ow = dptFix.ownWord({ C, base: 'Kimbila', pali: 'kimbilo ca', onChange: (t, has) => seen.push([t, has]) });
  document.body.append(ow.row, ow.verdict);
  const set = (v) => { ow.input.value = v; ow.input.dispatchEvent(new Event('input')); };
  set('kimbila'); const a = [ow.typed(), ow.verdict.textContent, ow.verdict.classList.contains('ok')];
  set('xyz'); const b2 = [ow.typed(), ow.verdict.textContent, ow.verdict.classList.contains('ok')];
  set('hai chu'); const c = [ow.typed(), ow.verdict.textContent];
  set(''); const d = [ow.typed(), ow.verdict.hidden];
  let rec = 0; const parts = dptFix.doubtButton({ C, record: () => { rec++; return true; }, info: () => document.createElement('i') });
  parts[0].click();
  return { a, b2, c, d, seen, n: parts.length, done: [parts[2].hidden, parts[2].textContent], rec }; });
assert.deepEqual(r.a, ['Kimbila', 'Hợp lệ: Kimbila · giữ hoa thường Kimbila', true]);
assert.deepEqual(r.b2, [null, 'Không có trong Pāli', false]); assert.deepEqual(r.c, [null, 'Một chữ']); assert.deepEqual(r.d, [null, true]);
assert.equal(r.n, 3); assert.deepEqual(r.done, [false, 'Đã ghi']); assert.equal(r.rec, 1);
ok('ownWord và doubtButton giữ đúng hành vi cũ của dpt-tnv.js');
assert.deepEqual(errs, []); ok('không lỗi JavaScript');
await b.close();
