// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Kiểm thử ô số và màu dịu ở trang Quản trị (/dpt/contribute/, bản xem thử trong máy ?thu&xem=quantri).
// Chạy: node tools/test-dpt-admin-tiles.mjs  (cần playwright). SHOTS=<thư mục> lưu ảnh.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('bỏ qua: không có playwright'); process.exit(0); }
const root = fileURLToPath(new URL('..', import.meta.url)), shots = process.env.SHOTS || '';
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml' };
const b = await chromium.launch(); let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
for (const [vp, skin, lang] of [[{ width: 1000, height: 900 }, 'light', 'vi'], [{ width: 1000, height: 900 }, 'dark', 'vi'], [{ width: 320, height: 800 }, 'dark', 'vi'], [{ width: 320, height: 800 }, 'light', 'en']]) {
  const p = await b.newPage({ viewport: vp }), errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(([sk, lg]) => { localStorage.setItem('dw-skin', sk); localStorage.setItem('dw-lang', lg); }, [skin, lang]);
  await p.route('https://t.test/**', (r) => { let x = new URL(r.request().url()).pathname;
    if (x.startsWith('/api/')) return r.fulfill({ status: 404, body: '{}' });
    if (x.endsWith('/')) x += 'index.html'; const f = root + x.slice(1);
    if (!existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: MIME[f.split('.').pop()] || 'application/octet-stream', body: readFileSync(f) }); });
  await p.goto('https://t.test/dpt/contribute/?thu&xem=quantri');
  await p.waitForSelector('#adm-stats .nv-tile', { timeout: 8000 });
  const tiles = await p.locator('#adm-stats .nv-tile').count(); assert.equal(tiles, 8);
  const cols = await p.locator('#adm-stats').evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length);
  assert.equal(cols, vp.width >= 720 ? 4 : 2, 'số cột lưới');
  const big = (await p.locator('#adm-stats .nv-tile .nv-n').allTextContents()).join('|');
  assert.ok(lang === 'vi' ? big.includes('14.589') : big.includes('14,589'), 'dấu phân cách hàng nghìn: ' + big);
  const tone = await p.locator('#adm-stats .nv-tile').evaluateAll((a) => a.map((e) => e.className.replace('nv-tile', '').trim()));
  assert.ok(tone.includes('nv-warn') && tone.includes('nv-good') && tone.includes('nv-bad'), 'có đủ ba màu: ' + tone);
  assert.equal(await p.locator('#adm-vols .nv-pill.nv-good').count() > 0, true);
  assert.equal(await p.locator('#adm-vols .nv-pill.nv-bad').count() > 0, true);
  assert.equal(await p.locator('#adm-vols .nv-pill.nv-mute').count() > 0, true);
  assert.equal(await p.locator('#adm-prog-s .nv-pill.nv-warn').count(), 1);
  assert.equal(await p.locator('#adm-prog-s .nv-pill.nv-mute').count(), 1);
  const tab = await p.locator('#adm-vols td').first().evaluate((e) => getComputedStyle(e).fontVariantNumeric); assert.ok(tab.includes('tabular-nums'));
  const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); assert.ok(over <= 1, 'tràn ngang ' + over);
  assert.deepEqual(errs, []);
  if (shots) { await p.locator('#quan-tri').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${shots}/quan-tri-${vp.width}-${skin}-${lang}.png` }); }
  ok(`${vp.width}px ${skin} ${lang}: 8 ô, ${cols} cột, màu và dấu phân cách đúng, không tràn ngang`);
  await p.close();
}
await b.close();
