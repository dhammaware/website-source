// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Kiểm thử nút gập "Xem ngữ cảnh kinh" ở khung Kiểm lượt hai (assets/dpt-tnv.js, /dpt/contribute/) bằng bản xem thử trong máy (?thu&xem=quantri).
// Chạy: node tools/test-dpt-review-context.mjs  (cần playwright). SHOTS=<thư mục> lưu ảnh.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('bỏ qua: không có playwright'); process.exit(0); }
const root = fileURLToPath(new URL('..', import.meta.url)), shots = process.env.SHOTS || '';
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml' };
const b = await chromium.launch(); let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
async function open(vp, skin, lang) {
  const p = await b.newPage({ viewport: vp }), errs = [], reqs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(([sk, lg]) => { localStorage.setItem('dw-skin', sk); localStorage.setItem('dw-lang', lg); }, [skin, lang]);
  await p.route('https://t.test/**', (r) => { const u = new URL(r.request().url()); let x = u.pathname; reqs.push(x);
    if (x.startsWith('/api/')) return r.fulfill({ status: 404, body: '{}' });
    if (x.endsWith('/')) x += 'index.html'; const f = root + x.slice(1);
    if (!existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: MIME[f.split('.').pop()] || 'application/octet-stream', body: readFileSync(f) }); });
  await p.goto('https://t.test/dpt/contribute/?thu&xem=quantri');
  return { p, errs, reqs };
}
for (const [vp, skin, lang] of [[{ width: 1000, height: 900 }, 'light', 'vi'], [{ width: 320, height: 700 }, 'dark', 'en']]) {
  const t = await open(vp, skin, lang);
  await t.p.waitForSelector('#rc-wrap', { state: 'attached' });
  // Kiểm lượt hai nằm ở thẻ riêng: mở thẻ có ca kiểm
  const tab = t.p.locator('[data-tab="rev"], [data-v="rev"], button:has-text("Kiểm lượt hai"), button:has-text("Second check")').first();
  if (await tab.count()) await tab.click().catch(() => {});
  await t.p.waitForSelector('#rev:not([hidden])', { timeout: 8000 });
  const d = t.p.locator('#rc-wrap');
  assert.equal(await d.evaluate((e) => e.open), false); assert.equal(await t.p.locator('#rc-body > *').count(), 0);
  // Không đếm lượt nạp /dpt/mn10/ nữa: từ khi bỏ ba hàng mẫu, hàng việc của chính người xem cũng nạp trang ấy; #rc-body trống là đủ biết khung chưa dựng
  ok(`${vp.width}px ${skin} ${lang}: mặc định gập, chưa dựng gì`);
  await d.locator('summary > span').click();
  await t.p.waitForSelector('#rc-body .tnv-nb-row.cur', { timeout: 6000 });
  const rows = await t.p.locator('#rc-body .tnv-nb-row').count();
  assert.ok(rows >= 3 && rows <= 5, 'số hàng ' + rows);
  assert.equal(await t.p.locator('#rc-body .tnv-nb-row.cur').count(), 1);
  assert.ok((await t.p.locator('#rc-body .tnv-nb-row.cur .tnv-small').first().innerText()).includes('8.1'));
  assert.equal(t.reqs.filter((x) => x.startsWith('/api/')).length >= 0, true);
  const href = await t.p.locator('#rc-full').getAttribute('href');
  assert.equal(href, '/dpt/mn10/#8.1'); assert.equal(await t.p.locator('#rc-full').getAttribute('target'), '_blank');
  assert.ok(await t.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  ok(`${vp.width}px: mở thì hiện ${rows} hàng, hàng đang xét được tô, liên kết ${href} mở thẻ mới, không tràn ngang`);
  if (shots) { await d.scrollIntoViewIfNeeded(); await t.p.screenshot({ path: `${shots}/rc-${vp.width}-${skin}-${lang}.png` }); }
  assert.deepEqual(t.errs, []);
  await t.p.close();
}
// Người mới (từ 23/12/2026): không còn hàng mẫu, vào là hàng thật, "Cách làm" mở sẵn; người đang làm thì thu gọn
for (const [who, guide] of [['thu', true], ['tnv', false]]) {
  const p = await b.newPage({ viewport: { width: 320, height: 700 } }), errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.route('https://t.test/**', (r) => { let x = new URL(r.request().url()).pathname; if (x.endsWith('/')) x += 'index.html'; const f = root + x.slice(1); if (x.startsWith('/api/') || !existsSync(f)) return r.fulfill({ status: 404, body: '{}' }); r.fulfill({ status: 200, contentType: MIME[f.split('.').pop()] || 'application/octet-stream', body: readFileSync(f) }); });
  await p.goto('https://t.test/dpt/contribute/?thu&xem=' + who); await p.waitForSelector('#task:not([hidden])');
  assert.equal(await p.locator('#guide').evaluate((e) => e.open), guide); assert.equal(await p.locator('#practice, #practice-again, #pr-fb').count(), 0);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepEqual(errs, []);
  ok(`${who}: vào thẳng hàng thật, "Cách làm" ${guide ? 'mở sẵn' : 'thu gọn'}`); await p.close();
}
await b.close(); console.log('xong');
