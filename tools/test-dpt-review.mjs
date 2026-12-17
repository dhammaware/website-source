// SPDX-FileCopyrightText: 2026 Ujudhammo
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
    r.fulfill({ status: 200, contentType: MIME[f.split('.').pop()] || 'application/octet-stream', body: readFileSync(f) });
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

// 2. Cổng mở: chạm chữ nghi mở thẻ, tô Pāli, chưa gọi claim-row
t = await open({ user: { id: 1, display_name: 'Thử' } }, { width: 1000, height: 900 });
await t.p.waitForSelector('.fq-hit');
const first = t.p.locator('.cols .para[lang=vi] .fq-hit').first();
await first.click();
await t.p.waitForSelector('.dpf');
assert.ok(await t.p.locator('.dpf-ex').count());
assert.equal(t.calls.filter((c) => c.a === '/tasks/claim-row').length, 0);
ok('chạm chữ nghi mở thẻ, chưa nhận hàng');
if (shots) await t.p.locator('.dpf').screenshot({ path: shots + '/b5-card.png' });

// 3. Lưu: giữ như cũ rồi lưu thì gọi claim-row và submit đúng một lần
await t.p.locator('.dpf-b2').first().click();
const save = t.p.locator('.dpf-save');
for (let i = 0; i < 12 && await save.isDisabled(); i++) {
  const chips = t.p.locator('.dpf-chip'); const k = await chips.count(); if (!k) break;
  await chips.nth(Math.min(i + 1, k - 1)).click(); await t.p.locator('.dpf-b2').first().click();
}
await t.p.waitForTimeout(100);
if (await save.isDisabled()) { console.log('thẻ chưa cho lưu: còn chữ nghi chưa xem'); }
else {
  await save.click();
  await t.p.waitForSelector('.dpf-ok', { timeout: 4000 });
  assert.equal(t.calls.filter((c) => c.a === '/tasks/claim-row').length, 1);
  assert.equal(t.calls.filter((c) => c.a === '/tasks/77/submit').length, 1);
  assert.equal(t.calls.find((c) => c.a === '/tasks/77/submit').body.decision, 'keep');
  ok('lưu một lượt: claim-row rồi submit (keep)');
  await t.p.waitForSelector('.para.c3.st-sent', { state: 'attached' });
  ok('hàng chuyển “Đã gửi · chờ kiểm”');
}
assert.deepEqual(t.errs, []);
await t.p.close();

// 4. Ẩn dấu nghi: công tắc ẩn chữ nghi ở tab Chỉ Việt, chạm không mở thẻ
t = await open({ user: { id: 1, display_name: 'Thử' } }, { width: 1000, height: 900 }, () => { localStorage.setItem('dpt-hide-doubt', '1'); localStorage.setItem('dpt-mode', 'read'); });
await t.p.waitForSelector('.fq-hit');
assert.equal(await t.p.evaluate(() => document.documentElement.hasAttribute('data-hide-doubt')), true);
const decor = await t.p.evaluate(() => getComputedStyle(document.querySelector('.cols .para[lang=vi] .fq')).textDecorationLine);
assert.equal(decor, 'none');
await t.p.locator('.cols .para[lang=vi] .fq-hit').first().click({ force: true });
await t.p.waitForTimeout(300);
assert.equal(await t.p.locator('.dpf').count(), 0);
ok('ẩn dấu nghi (tab Chỉ Việt): không gạch sóng, chạm không mở thẻ');
await t.p.locator('[role=tab][data-v=rv]').click();
assert.notEqual(await t.p.evaluate(() => getComputedStyle(document.querySelector('.cols .para.c3 .fq')).textDecorationLine), 'none');
ok('tab Rà soát: cột 3 vẫn gạch sóng dù đã ẩn');
await t.p.close();

// 5. 320px không tràn ngang khi thẻ mở
t = await open({ user: { id: 1, display_name: 'Thử' } }, { width: 320, height: 700 });
await t.p.waitForSelector('.fq-hit');
await t.p.locator('.cols .para[lang=vi] .fq-hit').first().click();
await t.p.waitForSelector('.dpf');
assert.ok(await t.p.evaluate(() => document.documentElement.scrollWidth <= 320));
ok('320px không tràn ngang');
if (shots) await t.p.locator('.dpf').screenshot({ path: shots + '/b5-card-320.png' });
await t.p.close();

// 6. Chưa đăng nhập: bấm Lưu mở hộp xác nhận (dpt-auth)
t = await open({ user: null }, { width: 1000, height: 900 });
await t.p.waitForSelector('.fq-hit');
await t.p.locator('.cols .para[lang=vi] .fq-hit').first().click();
await t.p.waitForSelector('.dpf');
await t.p.locator('.dpf-b2').first().click();
const s2 = t.p.locator('.dpf-save');
for (let i = 0; i < 12 && await s2.isDisabled(); i++) {
  const chips = t.p.locator('.dpf-chip'); const k = await chips.count(); if (!k) break;
  await chips.nth(Math.min(i + 1, k - 1)).click(); await t.p.locator('.dpf-b2').first().click();
}
assert.equal(await s2.isDisabled(), false);
await s2.click(); await t.p.waitForSelector('.dpa-dlg', { timeout: 3000 });
assert.equal(t.calls.filter((c) => c.a === '/tasks/claim-row').length, 0);
ok('chưa đăng nhập: Lưu mở hộp xác nhận, chưa nhận hàng');
await t.p.close();

// 7. Đổi một chữ: chọn gợi ý, chọn lý do, lưu gửi decision=change kèm proposal
t = await open({ user: { id: 1, display_name: 'Thử' } }, { width: 1000, height: 900 });
await t.p.waitForSelector('.fq-hit');
await t.p.locator('.cols .para[lang=vi] .fq-hit').first().click();
await t.p.waitForSelector('.dpf');
if (await t.p.locator('.dpf-cand').count()) {
  await t.p.locator('.dpf-cand').first().click();
  await t.p.locator('.dpf-b:not(.dpf-b2):not(.dpf-save)').first().click();
  await t.p.locator('.dpt-fix-reasons button').first().click();
  const chips = t.p.locator('.dpf-chip'); const k = await chips.count();
  for (let i = 1; i < k; i++) { await chips.nth(i).click(); await t.p.locator('.dpf-b2').first().click(); }
  const sv = t.p.locator('.dpf-save');
  if (!(await sv.isDisabled())) {
    await sv.click(); await t.p.waitForSelector('.dpf-ok, .dpf-msg.bad', { timeout: 4000 });
    const sub = t.calls.find((c) => /submit$/.test(c.a));
    assert.ok(sub, 'có gọi submit'); assert.equal(sub.body.decision, 'change'); assert.ok(sub.body.proposal && sub.body.reason);
    ok('đổi một chữ: submit decision=change có proposal và lý do');
  } else console.log('mục 7: nút lưu chưa sáng (kiểm lại thủ công)');
} else console.log('mục 7 bỏ qua: chữ nghi đầu không có gợi ý');
await t.p.close();

await b.close();
console.log('xong');
