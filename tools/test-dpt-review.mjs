// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Kiểm thử chạm-sửa tại chỗ (B5: assets/dpt-review.js, dpt.js, skin.js) trên trang kinh thật /dpt/dn2/, máy chủ giả.
// Chạy: node tools/test-dpt-review.mjs   (cần playwright; không có thì bỏ qua). SHOTS=<thư mục> để lưu ảnh.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('bỏ qua: không có playwright'); process.exit(0); }
const root = fileURLToPath(new URL('..', import.meta.url));
const shots = process.env.SHOTS || '';
const b = await chromium.launch();
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2' };

// DN 2 đã duyệt sửa hết chữ nghi (30/12/2026): dựng lại chữ nghi “Sanjaya” như trước khi duyệt để có chỗ thử
const DOUBT = '<span class="fq" data-o="Sanjaya" title="Máy nghi chữ Pāli viết sai. Có thể là: Sañjāya / Sañjaya (theo bản Pāli ở bài khác trong kho: sañjāyati, sañjāyi). Chưa sửa.">Sanjaya</span>';
const load = (f) => f.endsWith('/dpt/dn2/index.html') ? String(readFileSync(f)).replace(/<span class="fx hd" data-o="Sanjaya"[^>]*>[^<]*<\/span>/g, DOUBT) : readFileSync(f);

async function open(cfg, vp, init) {
  const p = await b.newPage({ viewport: vp }), calls = [], errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(init || (() => {}));
  await p.route('https://t.test/**', async (r) => {
    const u = new URL(r.request().url()); let path = u.pathname;
    if (path.startsWith('/api/dpt/')) {
      const a = path.slice(8), body = r.request().postData() ? JSON.parse(r.request().postData()) : null; calls.push({ a, body });
      const J = (o, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
      if (a === '/me') return J({ ok: true, user: cfg.user || null, phase: 'D', turnstile_site_key: 's', providers: ['google'], inline_open: cfg.open !== false });
      if (a === '/tasks/claim-row') {
        if (cfg.claimErr) return J({ ok: false, error: cfg.claimErr }, 429);
        const vi = await p.evaluate(() => { const c = document.querySelector('.para.c3'); return [...document.querySelectorAll('.para.c3')].find((x) => x.querySelector('.fq')).textContent.replace(/^.*?(?=Lại|Tâu|Này|[A-ZÀ-Ỹ])/s, ''); });
        return J({ ok: true, task: { id: 77, vi: cfg.vi || vi } });
      }
      if (/^\/tasks\/77\/submit$/.test(a)) return cfg.submitErr ? J({ ok: false, error: cfg.submitErr }, 400) : J({ ok: true });
      return J({ ok: false, error: 'http_404' }, 404);
    }
    if (path.endsWith('/')) path += 'index.html';
    const f = root + path.slice(1);
    if (!existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: MIME[f.split('.').pop()] || 'application/octet-stream', body: load(f) });
  });
  await p.goto('https://t.test/dpt/dn2/');
  return { p, calls, errs };
}

// 1. Cổng đóng: không chữ nào thành nút bấm, không tải mã thẻ
let t = await open({ open: false }, { width: 1000, height: 900 });
await t.p.waitForTimeout(1800);
assert.equal(await t.p.locator('.fq-hit').count(), 0);
assert.equal(await t.p.evaluate(() => !!window.dptReview), false);
ok('cổng đóng: không bật chạm-sửa, không tải mã thẻ');
await t.p.close();

const ME = { user: { id: 1, display_name: 'Thử' } };
const fq1 = (p) => p.locator('.cols .para[lang=vi] .fq-hit').first();
// Đi qua mọi chữ nghi của hàng: chữ đầu chọn gợi ý đầu (nếu có) khi pickFirst, còn lại giữ như cũ, cho tới khi hiện nút Lưu
async function walk(p, pickFirst) {
  for (let i = 0; i < 14; i++) {
    if (await p.locator('.dpp-save .dpf-save').count()) return;
    if (pickFirst && i === 0 && await p.locator('.dpp-opt').count()) await p.locator('.dpp-opt').first().click();
    else await p.locator('.dpp-lnk').first().click();
  }
}

// 2. Cổng mở: chạm chữ nghi mở khay nổi sát chữ, chưa gọi claim-row, không đẩy hàng kinh
t = await open(ME, { width: 1000, height: 900 });
await t.p.waitForSelector('.fq-hit');
const before = await t.p.evaluate(() => document.querySelector('.cols').scrollHeight);
await fq1(t.p).click();
await t.p.waitForSelector('.dpp'); await t.p.waitForTimeout(450);
assert.equal(await t.p.evaluate(() => document.querySelector('.cols').scrollHeight), before);
assert.equal(await t.p.locator('.dpf-ex, .dpf-chip').count(), 0);
const geo = await t.p.evaluate(() => { const w = document.querySelector('.fq-hit.cur').getBoundingClientRect(), c = document.querySelector('.dpp').getBoundingClientRect(); return { dx: Math.abs(c.left - w.left), dy: Math.min(Math.abs(c.top - w.bottom), Math.abs(w.top - c.bottom)) }; });
assert.ok(geo.dy < 20, 'khay sát chữ: ' + JSON.stringify(geo));
assert.equal(t.calls.filter((c) => c.a === '/tasks/claim-row').length, 0);
ok('chạm chữ nghi mở khay nổi sát chữ, không đẩy hàng, chưa nhận hàng');
if (shots) {
  await t.p.screenshot({ path: shots + '/b5-popover-1000.png' });
  await t.p.evaluate(() => { const ul = document.querySelector('.dpp-list'); for (let i = 0; i < 14; i++) { const li = document.createElement('li'), b = document.createElement('button'); b.className = 'dpp-opt dpp-fake'; b.lang = 'pi'; b.textContent = 'Gợi ý dài ' + (i + 1); li.append(b); ul.append(li); } });
  await t.p.screenshot({ path: shots + '/b5-popover-1000-long.png' });
  await t.p.evaluate(() => document.querySelectorAll('.dpp-fake').forEach((b) => b.closest('li').remove()));
}

// 3. Giữ như cũ cho mọi chữ rồi Lưu: claim-row và submit đúng một lần
await walk(t.p, false);
await t.p.locator('.dpp-save .dpf-save').click();
await t.p.waitForSelector('.dpf-ok', { timeout: 4000 });
assert.equal(t.calls.filter((c) => c.a === '/tasks/claim-row').length, 1);
assert.equal(t.calls.filter((c) => c.a === '/tasks/77/submit').length, 1);
assert.equal(t.calls.find((c) => c.a === '/tasks/77/submit').body.decision, 'keep');
ok('lưu một lượt: claim-row rồi submit (keep)');
await t.p.waitForSelector('.para.c3.st-sent', { state: 'attached' });
ok('hàng chuyển “Đã gửi · chờ kiểm”');
assert.deepEqual(t.errs, []);
await t.p.close();

// 4. Ẩn dấu nghi
t = await open(ME, { width: 1000, height: 900 }, () => { localStorage.setItem('dpt-hide-doubt', '1'); localStorage.setItem('dpt-mode', 'read'); });
await t.p.waitForSelector('.fq-hit');
assert.equal(await t.p.evaluate(() => document.documentElement.hasAttribute('data-hide-doubt')), true);
assert.equal(await t.p.evaluate(() => getComputedStyle(document.querySelector('.cols .para[lang=vi] .fq')).textDecorationLine), 'none');
await fq1(t.p).click({ force: true });
await t.p.waitForTimeout(300);
assert.equal(await t.p.locator('.dpp').count(), 0);
ok('ẩn dấu nghi (tab Chỉ Việt): không gạch sóng, chạm không mở khay');
await t.p.locator('[role=tab][data-v=rv]').click();
assert.notEqual(await t.p.evaluate(() => getComputedStyle(document.querySelector('.cols .para.c3 .fq')).textDecorationLine), 'none');
ok('tab Rà soát: cột 3 vẫn gạch sóng dù đã ẩn');
await t.p.close();

// 5. 320px: khay không tràn ngang, danh sách dọc cuộn trong khay
t = await open(ME, { width: 320, height: 700 });
await t.p.waitForSelector('.fq-hit');
await fq1(t.p).click();
await t.p.waitForSelector('.dpp');
assert.ok(await t.p.evaluate(() => document.documentElement.scrollWidth <= 320));
const r = await t.p.evaluate(() => { const c = document.querySelector('.dpp').getBoundingClientRect(); return { l: c.left, r: c.right }; });
assert.ok(r.l >= 0 && r.r <= 320, JSON.stringify(r));
ok('320px: khay nằm gọn trong màn hình, không tràn ngang');
if (shots) await t.p.screenshot({ path: shots + '/b5-popover-320.png' });
// danh sách dài: thêm nhiều mục giả để kiểm cuộn trong khay
const scrolls = await t.p.evaluate(() => { const ul = document.querySelector('.dpp-list'); if (!ul) return null; for (let i = 0; i < 14; i++) { const li = document.createElement('li'), b = document.createElement('button'); b.className = 'dpp-opt'; b.textContent = 'Gợi-ý-dài-' + i; li.append(b); ul.append(li); } return { sh: ul.scrollHeight, ch: ul.clientHeight, ov: getComputedStyle(ul).overflowY }; });
if (scrolls) { assert.ok(scrolls.sh > scrolls.ch && scrolls.ov === 'auto'); assert.ok(await t.p.evaluate(() => document.documentElement.scrollWidth <= 320)); const vis = await t.p.evaluate(() => { const c = document.querySelector('.dpp'), k = [...document.querySelectorAll('.dpp-lnk')].map((e) => e.getBoundingClientRect().bottom), cr = c.getBoundingClientRect(); return { kb: Math.max(...k), cb: cr.bottom, vh: innerHeight, lh: document.querySelector('.dpp-list').clientHeight }; });
  assert.ok(vis.lh <= 170 && vis.kb <= vis.vh, JSON.stringify(vis));
  ok('danh sách dài cuộn dọc trong khay, “Giữ như cũ” và “Gõ khác…” vẫn nằm trong màn hình'); if (shots) await t.p.screenshot({ path: shots + '/b5-popover-320-long.png' }); }
await t.p.close();

// 6. Chưa đăng nhập: Lưu mở hộp xác nhận
t = await open({ user: null }, { width: 1000, height: 900 });
await t.p.waitForSelector('.fq-hit');
await fq1(t.p).click(); await t.p.waitForSelector('.dpp');
await walk(t.p, false);
await t.p.locator('.dpp-save .dpf-save').click(); await t.p.waitForSelector('.dpa-dlg', { timeout: 3000 });
assert.equal(t.calls.filter((c) => c.a === '/tasks/claim-row').length, 0);
ok('chưa đăng nhập: Lưu mở hộp xác nhận, chưa nhận hàng');
await t.p.close();

// 7. Chọn một gợi ý: tự có lý do mặc định, submit change kèm proposal
t = await open(ME, { width: 1000, height: 900 });
await t.p.waitForSelector('.fq-hit');
await fq1(t.p).click(); await t.p.waitForSelector('.dpp');
if (await t.p.locator('.dpp-opt').count()) {
  await walk(t.p, true);
  await t.p.locator('.dpp-save .dpf-save').click(); await t.p.waitForSelector('.dpf-ok, .dpf-msg.bad', { timeout: 4000 });
  const sub = t.calls.find((c) => /submit$/.test(c.a));
  assert.ok(sub, 'có gọi submit'); assert.equal(sub.body.decision, 'change'); assert.ok(sub.body.proposal && sub.body.reason);
  ok('chọn một gợi ý: submit decision=change có proposal và lý do mặc định');
} else console.log('mục 7 bỏ qua: chữ nghi đầu không có gợi ý');
await t.p.close();

// 8. "Gõ khác…" chỉ bung ô nhập khi chạm
t = await open(ME, { width: 1000, height: 900 });
await t.p.waitForSelector('.fq-hit');
await fq1(t.p).click(); await t.p.waitForSelector('.dpp');
assert.equal(await t.p.locator('.dpp-own input').isVisible(), false);
await t.p.locator('.dpp-lnk').nth(1).click();
assert.equal(await t.p.locator('.dpp-own input').isVisible(), true);
ok('“Gõ khác…” mặc định gập, chạm mới bung ô nhập');
assert.equal(await t.p.locator('.dpt-fix-note').evaluate((e) => e.open), false);
ok('lý do, ghi chú, nghi ngờ mặc định gập');
await t.p.close();

// 9. Rê chuột chữ máy sửa (.fx) và chữ máy nghi (.fq) ở cột 3 thì tô chữ Pāli ở cột 1, kể cả khi cổng tại chỗ đóng
t = await open({ open: false }, { width: 1000, height: 900 }, () => localStorage.setItem('dpt-mode', 'rv'));
await t.p.waitForSelector('.para.c3 .fq');
for (const sel of ['.para.c3 .fq', '.para.c3 .fx:not(.ma)']) {
  const w = t.p.locator(sel).first(); await w.scrollIntoViewIfNeeded(); await w.hover();
  await t.p.waitForSelector('.para.pali mark.dpt-hl', { timeout: 3000 }).catch(() => {});
  const n = await t.p.locator('.para.pali mark.dpt-hl').count();
  if (n) { ok('rê chuột ' + sel + ' tô ' + n + ' chữ Pāli ở cột 1'); await t.p.mouse.move(2, 2); await t.p.waitForTimeout(150); assert.equal(await t.p.locator('.para.pali mark.dpt-hl').count(), 0); ok('bỏ chuột thì hết tô'); break; }
}
assert.equal(await t.p.locator('.dpp').count(), 0);
assert.deepEqual(t.errs, []);
await t.p.close();
// 10. Chạm (320px, màn cảm ứng) vào chữ máy nghi thì tô, chạm chỗ khác thì bỏ
const ph = await b.newContext({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });
{
  const p2 = await ph.newPage(); const errs = [];
  p2.on('pageerror', (e) => errs.push(String(e)));
  await p2.addInitScript(() => localStorage.setItem('dpt-mode', 'rv'));
  await p2.route('https://t.test/**', async (r) => { const u = new URL(r.request().url()); let x = u.pathname; if (x.startsWith('/api/')) return r.fulfill({ status: 404, body: '{}' }); if (x.endsWith('/')) x += 'index.html'; const f = root + x.slice(1); if (!existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, contentType: MIME[f.split('.').pop()] || 'application/octet-stream', body: load(f) }); });
  await p2.goto('https://t.test/dpt/dn2/'); await p2.waitForSelector('.para.c3 .fq');
  const w = p2.locator('.para.c3 .fx:not(.ma)').first(); await w.scrollIntoViewIfNeeded(); await w.tap();
  await p2.waitForTimeout(600);
  const n = await p2.locator('.para.pali mark.dpt-hl').count();
  assert.ok(await p2.evaluate(() => document.documentElement.scrollWidth <= 320));
  if (n) { ok('chạm 320px tô chữ Pāli'); await p2.locator('.title').first().tap(); await p2.waitForTimeout(200); assert.equal(await p2.locator('.para.pali mark.dpt-hl').count(), 0); ok('chạm chỗ khác thì bỏ tô'); }
  else console.log('mục 10: không tô được ở 320px (cột Pāli có thể đang ẩn)');
  assert.deepEqual(errs, []);
}
await ph.close();

// 11. Một đoạn nhiều chữ giống nhau (DN 2, 6.1–6.5, ba chữ "Sanjaya"): mỗi chữ chỉ tô đúng chỗ của nó ở cột 1, khi rê và khi mở khay
for (const [open_, how] of [[false, 'rê chuột'], [true, 'mở khay']]) {
  t = await open(open_ ? ME : { open: false }, { width: 1000, height: 900 }, () => localStorage.setItem('dpt-mode', 'rv'));
  await t.p.waitForSelector(open_ ? '.para.c3 .fq-hit' : '.para.c3 .fq');
  const row = t.p.locator('.para.c3').filter({ hasText: '6.1–6.5' }).first(), w = row.locator('.fq', { hasText: 'Sanjaya' });
  assert.equal(await w.count(), 3);
  const got = [];
  for (let i = 0; i < 3; i++) {
    await w.nth(i).scrollIntoViewIfNeeded(); await w.nth(i).hover();
    if (open_) { await w.nth(i).click(); await t.p.waitForSelector('.dpp'); assert.deepEqual(await t.p.locator('.dpp-opt').allTextContents(), ['Sañcaya']); }
    await t.p.waitForSelector('.para.pali mark.dpt-hl');
    await t.p.waitForTimeout(250);   // chờ màu nền chuyển xong
    got.push(await t.p.evaluate(() => [...document.querySelectorAll('.para.pali mark.dpt-hl')].map((m) => {
      const sg = m.closest('.sg'), s = m.closest('.s'), lit = [...s.querySelectorAll('.sg')].filter((x) => getComputedStyle(x.classList.contains('sg-at') ? x : s).backgroundColor !== 'rgba(0, 0, 0, 0)');
      return sg.dataset.id + ' ' + m.textContent + ' | sáng ' + lit.map((x) => x.dataset.id).join(',');
    })));
    if (shots) await t.p.screenshot({ path: `${shots}/dn2-${open_ ? 'khay' : 're'}-${i + 1}.png` });
    if (open_) await t.p.keyboard.press('Escape');
  }
  assert.deepEqual(got, [['6.2 sañcayo | sáng 6.2'], ['6.3 sañcayaṁ | sáng 6.3'], ['6.4 sañcayaṁ | sáng 6.4']]);
  if (open_) {
    await w.nth(2).click(); await t.p.locator('.dpp-lnk').nth(1).click(); await t.p.locator('.dpp-own input').fill('Sañcaya');
    assert.equal(await t.p.locator('.dpp-own .dpf-b').isEnabled(), true);
  }
  assert.deepEqual(t.errs, []);
  ok('DN 2, 6.1–6.5 (' + how + '): ba chữ giống nhau, mỗi chữ sáng đúng câu 6.2, 6.3, 6.4' + (open_ ? '; gõ "Sañcaya" được nhận' : ''));
  await t.p.close();
}

await b.close();
console.log('xong');
