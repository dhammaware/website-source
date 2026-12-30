// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
// Kiểm bộ nền (Sư duyệt 23/12/2026): hai bảng chọn (app.js, assets/skin.js) cùng danh sách, cùng thứ tự, cùng màu mẫu, cùng tên Việt, Anh và cùng lời (i);
// mỗi nền có khối màu ở site.css, dpt.css, sadda.css; chữ đạt tương phản ≥ 4,5:1; rồi thử bảng chọn trên trình duyệt (cần playwright, thiếu thì bỏ qua phần ấy).
// Chạy: node tools/test-skins.mjs   SHOTS=<thư mục> lưu ảnh.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const root = fileURLToPath(new URL('..', import.meta.url)), shots = process.env.SHOTS || '';
const rd = (f) => readFileSync(root + f, 'utf8');
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
const app = rd('app.js'), skin = rd('assets/skin.js');
const ORDER = ['auto', 'light', 'dark', 'oled', 'dusk', 'mangosteen', 'classic'];
const ev = (s) => new Function('return ' + s)();
const SKINS = ev(app.match(/const SKINS = (\[[\s\S]*?\n\]);/)[1]);
const SK = ev(skin.match(/SK = (\[[^\]]*\])/)[1]), SW = ev(skin.match(/var SW = (\{[^}]*\})/)[1]), MODES = [...skin.matchAll(/\{ light: "light"[^}]*\}/g)].map((m) => ev('(' + m[0] + ')'));
assert.deepEqual(SKINS.map((s) => s[0]), ORDER); assert.deepEqual(SK, ORDER); assert.equal(MODES.length, 2);
for (const [k, sw, mode] of SKINS) { assert.equal(SW[k], sw, 'màu mẫu ' + k); if (k !== 'auto') for (const m of MODES) assert.equal(m[k], mode, 'chế độ ' + k); }
const appNames = [...app.matchAll(/skins:(\{auto:[^}]*\})/g)].map((m) => ev('(' + m[1] + ')')), staticNames = [...skin.matchAll(/skins: (\[[^\]]*\])/g)].map((m) => ev(m[1]));
const appInfo = [...app.matchAll(/skinInfo:"([^"]*)"/g)].map((m) => m[1]), staticInfo = [...skin.matchAll(/\bsi: "([^"]*)"/g)].map((m) => m[1]);
assert.equal(appNames.length, 2); for (const i of [0, 1]) assert.deepEqual(ORDER.map((k) => appNames[i][k]), staticNames[i]);
// skin.js còn hai bảng chữ Phồn thể, Giản thể đứng sau vi và en (app.js lấy chữ Hoa từ assets/i18n)
assert.equal(appInfo.length, 2); assert.deepEqual(appInfo, staticInfo.slice(0, 2));
for (const names of staticNames) assert.equal(names.length, ORDER.length);
ok('hai bảng chọn cùng danh sách, thứ tự, màu mẫu, tên và lời (i), Việt và Anh');

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
let low = ['', 99];
for (const f of ['site', 'dpt', 'sadda']) {
  const css = rd(`assets/${f}.css`);
  for (const k of ORDER.slice(1)) {
    const m = css.match(new RegExp(`html\\[data-skin="${k}"\\]\\[data-skin\\]\\{([^}]*)\\}`)); assert.ok(m, `${f}.css thiếu khối ${k}`);
    if (k !== 'oled' && k !== 'dusk') continue;   // các nền cũ đã duyệt từ trước, chỉ đo hai nền mới
    const v = Object.fromEntries([...m[1].matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((x) => [x[1], x[2]]));
    const pairs = [['ink', 'bg'], ['ink', 'surface'], ['ink', 'canvas'], ['ink', 'soft'], ['muted', 'bg'], ['muted', 'surface'], ['muted', 'canvas'], ['muted', 'soft'], ['brand', 'bg'], ['brand', 'surface'], ['brand', 'canvas'], ['brand', 'soft'], ['head', 'bg'], ['brand-ink', 'brand'], ['pri-ink', 'pri'], ['ok', 'bg'], ['warn', 'bg'], ['dev', 'bg'], ['slogan', 'bg'], ['ok', 'ok-bg'], ['warn', 'warn-bg'], ['ink', 'hl']];
    for (const [a, b] of pairs) if (v[a] && v[b]) { const r = cr(v[a], v[b]); if (r < low[1]) low = [`${f}.css ${k} ${a}/${b}`, r]; assert.ok(r >= 4.5, `${f}.css ${k}: ${a}/${b} chỉ ${r.toFixed(2)}`); }
    if (k === 'oled') assert.equal(v.line, '#3A3A3A', f + '.css: viền OLED');
  }
}
ok(`mọi nền có đủ khối màu; hai nền mới đạt ≥ 4,5:1 (thấp nhất ${low[1].toFixed(2)}, ${low[0]}); viền OLED #3A3A3A`);

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('bỏ qua phần trình duyệt: không có playwright'); process.exit(0); }
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2' };
const b = await chromium.launch();
async function page(vp, lang, sk, path, o = {}) {
  const c = await b.newContext({ viewport: vp, javaScriptEnabled: !o.noJs, colorScheme: o.scheme || 'light', deviceScaleFactor: shots ? 2 : 1 }), p = await c.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(([s, l]) => { if (s && !localStorage.getItem('dw-skin')) localStorage.setItem('dw-skin', s); localStorage.setItem('dw-lang', l); }, [sk, lang]);
  await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.host !== 't.test' || u.pathname.startsWith('/api/')) return r.fulfill({ status: 404, body: '{}' });
    let x = decodeURIComponent(u.pathname); if (x.endsWith('/')) x += 'index.html'; const f = root + x.slice(1);
    if (!existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: MIME[f.split('.').pop()] || 'application/octet-stream', body: readFileSync(f) }); });
  await p.goto('https://t.test' + path); if (!o.noJs) await p.evaluate(() => document.fonts.ready); if (!o.noJs) await p.waitForTimeout(350); /* nền chuyển màu 0,25 giây */ return { p, c, errs };
}
const over = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const shot = async (p, name) => { if (shots) await p.screenshot({ path: `${shots}/${name}.png` }); };
const PAGES = { home: { vi: '/', en: '/' }, about: { vi: '/about/', en: '/en/about/' }, sadda: { vi: '/sadda/jhana/', en: '/en/sadda/jhana/' }, dn2: { vi: '/dpt/dn2/', en: '/dpt/dn2/' }, viec: { vi: '/dpt/contribute/?thu&xem=tnv', en: '/dpt/contribute/?thu&xem=tnv' } };
const BG = { oled: 'rgb(0, 0, 0)', dusk: 'rgb(26, 28, 48)' };
async function run(name, lang, w, sk) {
  const { p, c, errs } = await page({ width: w, height: 760 }, lang, sk, PAGES[name][lang]), tag = `${name}-${w}-${lang}-${sk}`;
  if (name === 'viec') await p.waitForSelector('#task .tnv-pair', { timeout: 10000 });
  assert.equal(await p.evaluate(() => getComputedStyle(document.body).backgroundColor), BG[sk], tag + ': màu nền');
  assert.equal(await p.locator('html').getAttribute('data-mode'), 'dark');
  assert.ok(await over(p) <= 1, tag + ': tràn ngang ' + await over(p));
  if (name === 'viec' && shots) { await p.locator('#task').scrollIntoViewIfNeeded(); await p.evaluate(() => scrollTo(0, document.querySelector('#task').getBoundingClientRect().top + scrollY - 12)); await shot(p, tag + '-khung-viec'); await p.evaluate(() => scrollTo(0, 0)); }
  await shot(p, tag);
  const home = name === 'home', M = home ? '#skin-menu' : '.dwv-m:not([hidden])', I = home ? '#skin-menu .pj-i' : '.dwv-m:not([hidden]) .dwv-h button', T = '.info-tip';
  const bt = home ? p.locator('#skin-btn') : p.locator('.dwv > button').nth(1);
  await bt.click(); const items = home ? p.locator('#skin-menu [data-skin]') : p.locator(M + ' > button');
  assert.deepEqual((await items.allTextContents()).map((s) => s.trim()), staticNames[lang === 'en' ? 1 : 0], tag + ': tên nền');
  const inside = (s) => p.locator(s).evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + .5 && r.bottom <= innerHeight; });
  assert.ok(await inside(M), tag + ': bảng chọn nằm trọn màn hình'); assert.equal(await p.locator(T).isVisible(), false);
  await shot(p, tag + '-bang-chon');
  const y0 = (await items.nth(3).boundingBox()).y;
  await p.locator(I).hover(); assert.equal(await p.locator(T).isVisible(), true, tag + ': rê chuột hiện (i)');
  assert.equal((await items.nth(3).boundingBox()).y, y0, tag + ': các dòng không nhảy chỗ');
  await p.locator(I).click(); await p.mouse.move(2, 750); await p.locator(I).evaluate((e) => e.blur()); await p.waitForTimeout(260); assert.equal(await p.locator(T).isVisible(), true, tag + ': bấm thì ghim');
  assert.equal(await p.locator(T).textContent(), staticInfo[lang === 'en' ? 1 : 0]); assert.ok(await inside(T), tag + ': lời (i) nằm trọn màn hình'); assert.ok(await over(p) <= 1);
  await shot(p, tag + '-bang-chon-i');
  await p.locator(I).click(); await p.locator(I).evaluate((e) => e.blur()); await p.mouse.move(2, 750); await p.waitForTimeout(260); assert.equal(await p.locator(T).isVisible(), false, tag + ': bấm lại thì bỏ ghim');
  await p.keyboard.press('Escape'); assert.equal(await p.locator(home ? M : '.dwv-m').last().isVisible(), false, tag + ': Esc đóng');
  const other = sk === 'oled' ? 'dusk' : 'oled'; await bt.click(); await items.nth(ORDER.indexOf(other)).click();
  assert.equal(await p.evaluate(() => localStorage.getItem('dw-skin')), other); await p.reload();
  assert.equal(await p.locator('html').getAttribute('data-skin'), other, tag + ': nhớ sau khi tải lại');
  assert.deepEqual(errs, [], tag); await c.close();
}
const jobs = []; for (const name of Object.keys(PAGES)) for (const lang of ['vi', 'en']) for (const w of [320, 1000]) for (const sk of ['oled', 'dusk']) jobs.push([name, lang, w, sk]);
const total = jobs.length; await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await run(...jobs.shift()); }));
ok(`${total} lượt trên 5 trang (Việt, Anh; 320, 1000px; OLED, Chạng vạng): bảng chọn, (i), nhớ lựa chọn, không tràn ngang, không lỗi JavaScript`);
// các nền cũ và Tự động không đổi màu
for (const [sk, scheme, want] of [['light', 'light', 'rgb(241, 233, 217)'], ['dark', 'light', 'rgb(11, 10, 9)'], ['mangosteen', 'light', 'rgb(42, 15, 36)'], ['classic', 'light', 'rgb(239, 228, 201)'], ['', 'light', 'rgb(241, 233, 217)'], ['', 'dark', 'rgb(11, 10, 9)'], ['khong-co', 'dark', 'rgb(11, 10, 9)']])
  for (const path of ['/', '/dpt/dn2/', '/sadda/jhana/']) { const t = await page({ width: 1000, height: 700 }, 'vi', sk, path, { scheme }); assert.equal(await t.p.evaluate(() => getComputedStyle(document.body).backgroundColor), want, `${path} ${sk || 'tự động'} ${scheme}`); assert.deepEqual(t.errs, []); await t.c.close(); }
ok('nền cũ, Tự động (sáng, tối) và khoá lạ giữ đúng màu như trước');
for (const path of ['/', '/about/', '/dpt/dn2/', '/sadda/jhana/', '/dpt/contribute/']) for (const w of [320, 1000]) { const t = await page({ width: w, height: 700 }, 'vi', '', path, { noJs: true, scheme: 'dark' });
  assert.ok(await t.p.locator('h1').count() >= 1, path + ': có h1'); assert.equal(await t.p.locator('.dwv').count(), 0); const r = await t.p.locator('body').evaluate((e) => getComputedStyle(e).backgroundColor); assert.equal(r, 'rgb(11, 10, 9)'); await shot(t.p, `tat-js-${path.replace(/\W+/g, '') || 'home'}-${w}`); await t.c.close(); }
ok('tắt JavaScript: trang theo nền của máy, không có bảng chọn, vẫn đọc được');
await b.close();
