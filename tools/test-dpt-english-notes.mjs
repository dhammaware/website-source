// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Kiểm khung "Bản đọc thử" và dòng đếm trên trang kinh: bản Anh không còn chữ Việt, bản Việt giữ nguyên lời, không tràn ngang.
// Chạy: node tools/test-dpt-english-notes.mjs   (cần playwright; không có thì bỏ qua). SHOTS=<thư mục> để lưu ảnh.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('bỏ qua: không có playwright'); process.exit(0); }
const root = fileURLToPath(new URL('..', import.meta.url)), shots = process.env.SHOTS || '';
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2' };
const VI_CHARS = /[ăâđêôơưàảãạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i;
// Khoảng cách trước "Cách đọc trang" do CSS tạo nên chữ đọc ra liền nhau
const VI = { flash: 'Bản đọc thử Bản Pāli và bản dịch Việt được ghép đoạn bằng máy, chưa rà soát xong.Cách đọc trang', stats: '192 đoạn 0 đã rà soát 23 cần xem' };
const EN = { flash: 'Trial edition The Pāli and the Vietnamese translation were paired paragraph by paragraph by a machine; the review is not finished yet.How to read this page', stats: '192 paragraphs 0 reviewed 23 need a look' };
const b = await chromium.launch();
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);

for (const width of [320, 1000]) for (const lang of ['vi', 'en']) for (const skin of ['light', 'dark']) {
  const p = await b.newPage({ viewport: { width, height: 900 } }), errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.addInitScript(([l, s]) => { localStorage.setItem('dw-lang', l); localStorage.setItem('dpt-mode', 'rv'); localStorage.setItem('dw-skin', s); }, [lang, skin]);
  await p.route('https://t.test/**', (r) => {
    let path = new URL(r.request().url()).pathname; if (path.endsWith('/')) path += 'index.html';
    const f = root + path.slice(1);
    return existsSync(f) ? r.fulfill({ status: 200, contentType: MIME[f.split('.').pop()] || 'application/octet-stream', body: readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
  });
  await p.goto('https://t.test/dpt/dn2/'); await p.waitForSelector('.dpt-stats');
  const read = (sel) => p.locator(sel).evaluate((e) => e.innerText.replace(/\s+/g, ' ').trim());
  const want = lang === 'en' ? EN : VI, at = `${width}px ${lang} ${skin}`;
  assert.equal(await read('.flash'), want.flash); assert.equal((await read('.dpt-stats')).replace(/(\d)(?=\p{L})/gu, '$1 '), want.stats);
  if (shots) await p.screenshot({ path: `${shots}/dpt-${lang}-${width}-${skin}.png` });
  await p.locator('.flash summary').click();
  const note = await read('.flash .note-fx:visible');
  if (lang === 'en') assert.ok(!VI_CHARS.test(note.replace(/Ð|Đ/g, '')), note); else assert.match(note, /^Chữ đã rà\. Chữ gạch chân xanh là chữ máy đã sửa/);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'tràn ngang ' + at);
  if (shots) await p.screenshot({ path: `${shots}/dpt-${lang}-${width}-${skin}-open.png` });
  // Đổi ngôn ngữ ngay trên trang: chữ đổi theo, không phải tải lại
  const other = lang === 'en' ? 'vi' : 'en';
  await p.click("header .lang-btn");
  await p.click(`.lang-item:has-text("${other === "en" ? "English" : "Tiếng Việt"}")`);
  assert.equal((await read('.dpt-stats')).replace(/(\d)(?=\p{L})/gu, '$1 '), (other === 'en' ? EN : VI).stats);
  assert.deepEqual(errs, []);
  ok(`${at}: khung, dòng đếm, ghi chú mở ra đúng ngôn ngữ; đổi VI | EN tại chỗ; không tràn ngang`);
  await p.close();
}
await b.close();
console.log('xong');
