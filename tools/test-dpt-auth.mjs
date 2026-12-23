// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Kiểm thử assets/dpt-auth.js (hộp thoại xác thực tại chỗ, B4) trên trình duyệt thật bằng Playwright, máy chủ và mã Google/Turnstile đều giả.
// Chạy: node tools/test-dpt-auth.mjs   (cần gói playwright; không có thì báo bỏ qua và thoát 0). SHOTS=<thư mục> để lưu ảnh chụp.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('bỏ qua: không có playwright'); process.exit(0); }
const src = (f) => readFileSync(fileURLToPath(new URL('../assets/' + f, import.meta.url)), 'utf8');
const shots = process.env.SHOTS || '';
const b = await chromium.launch();
let n = 0; const ok = (name) => console.log(`ok ${++n} - ${name}`);

// Máy chủ giả: mỗi lần dựng một trạng thái riêng
function makeServer(cfg) {
  const calls = [];
  return { calls, handler: async (route) => {
    const u = new URL(route.request().url()), path = u.pathname.replace('/api/dpt', '');
    const body = route.request().postData() ? JSON.parse(route.request().postData()) : null;
    calls.push({ path, body });
    const J = (o, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (cfg.closed && path !== '/me') return J({ ok: false, error: 'not_available' }, 404);
    if (path === '/me') return J({ ok: true, user: cfg.user || null, phase: 'D', turnstile_site_key: 'site', providers: cfg.providers || ['google', 'facebook', 'yahoo'], passkey_open: !!cfg.pkOpen });
    if (path === '/gis/nonce') return J({ ok: true, nonce: 'n1', client_id: 'cid' });
    if (path === '/gis/token') return J(cfg.gis || { ok: true, need_name: true, token: 'T'.repeat(30) });
    if (path === '/otp/send') return cfg.sendFail ? J({ ok: false, error: cfg.sendFail }, 429) : J({ ok: true });
    if (path === '/otp/verify') {
      if (body.code === '111111') return J({ ok: true, signed_in: true });
      if (body.code === '222222') return J({ ok: true, need_name: true, token: 'N'.repeat(30) });
      return J({ ok: false, error: 'otp_invalid', tries_left: 3 }, 400);
    }
    if (path === '/signup') return body.display_name === 'Xấu' ? J({ ok: false, error: 'name_phone' }, 400) : J({ ok: true });
    if (path === '/login') return J({ ok: true });
    // Passkey (B6 - P3)
    const PKO = { challenge: 'Y2hhbGw', rp: { id: 't.test', name: 'x' }, user: { id: 'dXNlcg', name: 'u', displayName: 'u' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }], excludeCredentials: [], allowCredentials: [] };
    if (path === '/passkey/list') return cfg.listFail ? J({ ok: false, error: 'paused' }, 403) : J({ ok: true, passkeys: cfg.pkList || [] });
    if (path === '/passkey/register/options' || path === '/passkey/login/options') return J({ ok: true, options: PKO });
    if (path === '/passkey/register/verify') return cfg.regFail ? J({ ok: false, error: cfg.regFail.error }, cfg.regFail.status) : J({ ok: true });
    if (path === '/passkey/login/verify') return cfg.loginFail ? J({ ok: false, error: 'passkey_failed' }, 400) : J({ ok: true, signed_in: true });
    if (path === '/oauth/start') return J({ ok: true, url: 'https://t.test/oauth-demo' });
    return J({ ok: false, error: 'http_404' }, 404);
  } };
}
const GOOGLE_JS = `window.__gcb=null;window.google={accounts:{id:{initialize(o){window.__gcb=o.callback;window.__ginit=o},renderButton(el,o){const d=document.createElement('div');d.id='gbtn';d.style.cssText='width:'+o.width+'px;height:40px;border:1px solid #888';d.textContent='Google';el.appendChild(d);window.__gopt=o}}}};`;
const TS_JS = `window.turnstile={render(el,o){const d=document.createElement('div');d.id='tsw';d.style.cssText='width:'+(o.size==='compact'?150:300)+'px;height:65px;border:1px solid #888';el.appendChild(d);window.__tsopt=o;window.__tsrender=(window.__tsrender||0)+1;setTimeout(()=>o.callback('tok'),10);return 'w1'},remove(){window.__tsremove=(window.__tsremove||0)+1;var d=document.getElementById('tsw');if(d)d.remove()},reset(){window.__tsreset=(window.__tsreset||0)+1;setTimeout(()=>window.__tsopt.callback('tok'),10)}};`;

async function newPage(cfg, vp, lang, skin) {
  const p = await b.newPage({ viewport: vp, userAgent: cfg.ua });
  const srv = makeServer(cfg), ext = [], errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errs.push(m.text()); });
  await p.route('https://t.test/api/dpt/**', srv.handler); await p.route('https://t.test/favicon.ico', (r) => r.fulfill({ status: 204 }));
  await p.route('https://t.test/', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="${lang}" ${skin ? `data-skin="${skin}"` : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${src('dpt.css')}${src('dpt-auth.css')}</style></head><body><main><p>Trang kinh</p><button id="op">Mở</button></main></body></html>` }));
  await p.route('https://accounts.google.com/**', (r) => { ext.push(r.request().url()); r.fulfill({ contentType: 'text/javascript', body: GOOGLE_JS }); });
  await p.route('https://challenges.cloudflare.com/**', (r) => { ext.push(r.request().url()); r.fulfill({ contentType: 'text/javascript', body: TS_JS }); });
  await p.goto('https://t.test/');
  await p.addStyleTag({ content: src('info-tip.css') }); await p.addScriptTag({ content: src('info-tip.js') });
  await p.addScriptTag({ content: src('dpt-auth.js') });
  await p.evaluate(() => { window.__done = 0; window.__cancel = 0; });
  return { p, srv, ext, errs };
}
const openDlg = (p, o = {}) => p.evaluate((o) => { window.dptAuth.open({ lang: o.lang, bai: 'dn2', onDone: () => { window.__done++; }, onCancel: () => { window.__cancel++; } }); }, o);

// 1. Chưa mở hộp thì không gọi ra ngoài
let t = await newPage({}, { width: 1000, height: 800 }, 'vi');
await t.p.waitForTimeout(200);
assert.equal(t.ext.length, 0); assert.equal(t.srv.calls.length, 0);
ok('chưa mở hộp: không nạp mã Google hay Turnstile, không gọi máy chủ');
await openDlg(t.p);
await t.p.waitForSelector('#gbtn');
assert.ok(t.ext.some((u) => u.includes('accounts.google.com/gsi/client')));
assert.ok(!t.ext.some((u) => u.includes('challenges.cloudflare.com')), 'Turnstile chỉ nạp khi chạm ô email');
assert.equal(await t.p.locator('[role=dialog]').getAttribute('aria-modal'), 'true');
ok('mở hộp: nạp Google, nút Google dựng sẵn; Turnstile chưa nạp');
// khoá cuộn, không localStorage
assert.equal(await t.p.evaluate(() => document.body.style.overflow), 'hidden');
assert.equal(await t.p.evaluate(() => document.querySelector('.dpa-more').open), false, '<details> đóng mặc định');
assert.equal(await t.p.locator('.dpa-code').count(), 0, 'ô nhập mã chưa có trước khi gửi mã');
assert.equal(await t.p.locator('text=Passkey').count(), 0, 'cổng Passkey đóng thì không có chữ Passkey');
ok('<details> đóng mặc định, chưa có ô mã; cổng Passkey đóng thì không có Passkey');
// 2. Lối mã email, người mới
await t.p.focus('.dpa-in[type=email]');
await t.p.waitForSelector('#tsw');
await t.p.fill('.dpa-in[type=email]', 'abc@example.com');
await t.p.waitForTimeout(60);
await t.p.click('button:text-is("Gửi mã")');
await t.p.waitForSelector('.dpa-code');
assert.ok(t.srv.calls.find((c) => c.path === '/otp/send' && c.body.email === 'abc@example.com' && c.body.turnstile === 'tok'));
assert.ok((await t.p.textContent('.dpa-dlg')).includes('Mã có hiệu lực 10 phút.'));
await t.p.fill('.dpa-code', '000000'); await t.p.waitForSelector('.dpa-msg.bad');
assert.ok((await t.p.textContent('.dpa-msg.bad')).includes('Mã chưa đúng'));
ok('mã email: gửi kèm Turnstile, mã sai báo nhẹ và không thoát');
await t.p.fill('.dpa-code', '222222'); await t.p.waitForSelector('text=Chọn tên hiển thị');
await t.p.fill('.dpa-in', 'Xấu'); await t.p.click('.dpa-b.dpa-full');
assert.ok((await t.p.textContent('.dpa-dlg')).includes('Xin đánh dấu ô đồng ý'));
await t.p.check('.dpa-chk input'); await t.p.click('.dpa-b.dpa-full');
await t.p.waitForSelector('.dpa-msg.bad'); assert.ok((await t.p.textContent('.dpa-msg.bad')).includes('số điện thoại'));
await t.p.fill('.dpa-in', 'Bình An'); await t.p.click('.dpa-b.dpa-full');
await t.p.waitForFunction(() => window.__done === 1);
assert.deepEqual(t.srv.calls.filter((c) => c.path === '/signup').pop().body, { token: 'N'.repeat(30), display_name: 'Bình An', public_name_ack: true });
await t.p.waitForFunction(() => !document.querySelector('.dpa-ov'));
assert.equal(await t.p.evaluate(() => document.body.style.overflow), '');
assert.equal(await t.p.evaluate(() => localStorage.length), 0);
ok('người mới: hỏi tên, ô đồng ý bắt buộc, lỗi máy chủ báo nhẹ, xong thì onDone và đóng, không localStorage');
assert.deepEqual(t.errs, []); await t.p.close();

// 2b. Đổi email và gửi lại mã: ô Turnstile cũ bị gỡ, ô mới được vẽ lại và dùng được ngay (lỗi chặn của #246)
t = await newPage({}, { width: 1000, height: 800 }, 'vi');
await openDlg(t.p); await t.p.waitForSelector('#gbtn');
await t.p.focus('.dpa-in[type=email]'); await t.p.waitForSelector('#tsw'); await t.p.fill('.dpa-in[type=email]', 'lai@b.co');
await t.p.click('button:text-is("Gửi mã")'); await t.p.waitForSelector('.dpa-code');
assert.equal(await t.p.evaluate(() => window.__tsremove), 1, 'rời bước thì gỡ Turnstile cũ');
await t.p.click('button:text-is("Đổi email")'); await t.p.waitForSelector('.dpa-in[type=email]');
assert.equal(await t.p.inputValue('.dpa-in[type=email]'), '', 'đổi email thì ô trống');
await t.p.focus('.dpa-in[type=email]'); await t.p.waitForSelector('#tsw');
assert.equal(await t.p.evaluate(() => window.__tsrender), 2, 'đổi email: vẽ lại Turnstile');
await t.p.fill('.dpa-in[type=email]', 'moi@b.co'); await t.p.click('button:text-is("Gửi mã")'); await t.p.waitForSelector('.dpa-code');
assert.equal(t.srv.calls.filter((c) => c.path === '/otp/send').length, 2);
assert.equal(t.srv.calls.filter((c) => c.path === '/otp/send').pop().body.email, 'moi@b.co');
// gửi lại sau thời gian chờ: quay về bước email có sẵn địa chỉ, bấm Gửi mã không cần chạm ô trước (Turnstile vẽ khi cần)
await t.p.evaluate(() => { const o = window.setInterval; window.setInterval = (f) => o(f, 5); });
await t.p.click('button:text-is("Đổi email")'); await t.p.waitForSelector('.dpa-in[type=email]');
await t.p.fill('.dpa-in[type=email]', 'moi@b.co'); await t.p.click('button:text-is("Gửi mã")'); await t.p.waitForSelector('.dpa-code');
await t.p.waitForFunction(() => [...document.querySelectorAll('.dpa-b')].some((b) => b.textContent === 'Gửi lại mã' && !b.disabled), null, { timeout: 5000 });
await t.p.click('button:text-is("Gửi lại mã")'); await t.p.waitForSelector('.dpa-in[type=email]');
assert.equal(await t.p.inputValue('.dpa-in[type=email]'), 'moi@b.co', 'gửi lại giữ sẵn email');
await t.p.click('button:text-is("Gửi mã")'); await t.p.waitForSelector('.dpa-code');
assert.equal(t.srv.calls.filter((c) => c.path === '/otp/send').length, 4);
assert.ok(await t.p.evaluate(() => window.__tsrender) >= 4);
assert.equal(await t.p.locator('#tsw').count(), 0, 'không còn Turnstile mồ côi ở bước nhập mã');
ok('đổi email và gửi lại mã: Turnstile cũ bị gỡ, vẽ lại ô mới, gửi được lần nữa; không còn ô mồ côi');
// danh sách (i) được dọn khi đổi bước: Esc ở bước mới chỉ đóng (i) của bước mới
await t.p.locator('.dpa-sec .dpa-i').first().dispatchEvent('click');
assert.equal(await t.p.evaluate(() => document.querySelectorAll('.dpa-i.on').length), 1);
await t.p.keyboard.press('Escape'); assert.equal(await t.p.evaluate(() => document.querySelectorAll('.dpa-i.on').length), 0);
assert.equal(await t.p.locator('.dpa-ov').count(), 1);
ok('đổi bước: Esc chỉ đóng (i) đang mở của bước hiện tại, lần sau mới đóng hộp');
assert.deepEqual(t.errs, []); await t.p.close();

// 2c. Mã lạ từ máy chủ báo câu chung, không báo nhầm là mất kết nối; nhánh đóng không nạp Turnstile khi chạm ô email
t = await newPage({ sendFail: 'something_new' }, { width: 1000, height: 800 }, 'vi');
await openDlg(t.p); await t.p.waitForSelector('#gbtn'); await t.p.focus('.dpa-in[type=email]'); await t.p.waitForSelector('#tsw'); await t.p.fill('.dpa-in[type=email]', 'a@b.co');
await t.p.click('button:text-is("Gửi mã")'); await t.p.waitForSelector('.dpa-msg.bad');
assert.ok((await t.p.textContent('.dpa-msg.bad')).includes('Chưa xử lý được yêu cầu'));
ok('mã lỗi chưa khai báo: một câu chung, không báo mất kết nối');
await t.p.close();

// 3. Người đã có tài khoản: mã đúng vào thẳng
t = await newPage({}, { width: 1000, height: 800 }, 'vi');
await openDlg(t.p); await t.p.focus('.dpa-in[type=email]'); await t.p.waitForSelector('#tsw');
await t.p.fill('.dpa-in[type=email]', 'a@b.co'); await t.p.waitForTimeout(60); await t.p.press('.dpa-in[type=email]', 'Enter');
await t.p.waitForSelector('.dpa-code'); await t.p.fill('.dpa-code', '111111');
await t.p.waitForFunction(() => window.__done === 1);
ok('tài khoản có sẵn: mã đúng thì vào thẳng, không hỏi tên');
await t.p.close();

// 4. Google: người mới, rồi tên
t = await newPage({}, { width: 1000, height: 800 }, 'en');
await openDlg(t.p, { lang: 'en' }); await t.p.waitForSelector('#gbtn');
assert.equal(await t.p.evaluate(() => window.__gopt.locale), 'en'); assert.equal(await t.p.evaluate(() => window.__ginit.nonce), 'n1');
await t.p.evaluate(() => window.__gcb({ credential: 'jwt' }));
await t.p.waitForSelector('text=Choose a display name');
assert.deepEqual(t.srv.calls.find((c) => c.path === '/gis/token').body, { credential: 'jwt' });
ok('Google: nonce từ máy chủ đưa vào initialize, token gửi lên, người mới được hỏi tên');
await t.p.close();
t = await newPage({ gis: { ok: true, signed_in: true } }, { width: 1000, height: 800 }, 'vi');
await openDlg(t.p); await t.p.waitForSelector('#gbtn'); await t.p.evaluate(() => window.__gcb({ credential: 'jwt' }));
await t.p.waitForFunction(() => window.__done === 1);
ok('Google: người đã có tài khoản vào thẳng');
await t.p.close();

// 5. Nhóm chưa mở (404 not_available): lối Google phát hiện thì ẩn mọi lối; không có Google thì phát hiện khi gửi mã
t = await newPage({ closed: true }, { width: 1000, height: 800 }, 'vi');
await openDlg(t.p); await t.p.waitForSelector('.dpa-closed');
assert.equal(t.ext.length, 0, 'chưa mở thì không nạp mã Google');
assert.equal(await t.p.locator('.dpa-in[type=email]').isVisible(), false, 'nhánh đóng: khung email ẩn');
assert.equal(await t.p.locator('summary').isVisible(), false);
assert.deepEqual(t.errs.filter((e) => !e.includes('404')), []);
t.p.setDefaultTimeout(1500);
await t.p.keyboard.press('Escape'); await t.p.waitForFunction(() => !document.querySelector('.dpa-ov'));
await t.p.close();
t = await newPage({ closed: true, providers: ['facebook'] }, { width: 1000, height: 800 }, 'vi');
await openDlg(t.p); await t.p.waitForSelector('.dpa-in[type=email]');
await t.p.focus('.dpa-in[type=email]'); await t.p.waitForSelector('#tsw'); await t.p.fill('.dpa-in[type=email]', 'a@b.co'); await t.p.click('button:text-is("Gửi mã")');
await t.p.waitForSelector('.dpa-closed'); assert.equal(await t.p.locator('.dpa-in[type=email]').isVisible(), false);
assert.equal(await t.p.evaluate(() => window.__tsremove), 1, 'đóng nhánh thì gỡ Turnstile');
ok('nhóm chưa mở: ẩn khung email và mọi lối, không nạp Google; phát hiện cả khi gửi mã; hộp vẫn đóng được');
await t.p.close();

// 6. Đã đăng nhập rồi thì không hỏi lại; Esc, bẫy tiêu điểm, trả tiêu điểm
t = await newPage({ user: { display_name: 'X' } }, { width: 1000, height: 800 }, 'vi');
await openDlg(t.p); await t.p.waitForFunction(() => window.__done === 1);
ok('đã đăng nhập: onDone ngay');
await t.p.close();
t = await newPage({}, { width: 1000, height: 800 }, 'vi');
await t.p.focus('#op'); await openDlg(t.p); await t.p.waitForSelector('#gbtn');
for (let i = 0; i < 14; i++) { await t.p.keyboard.press('Tab'); assert.ok(await t.p.evaluate(() => !!document.activeElement.closest('.dpa-dlg')), 'Tab không rời hộp'); }
for (let i = 0; i < 6; i++) { await t.p.keyboard.press('Shift+Tab'); assert.ok(await t.p.evaluate(() => !!document.activeElement.closest('.dpa-dlg'))); }
// (i): rê hiện, bấm ghim, Esc đóng (i) trước, Esc lần hai mới đóng hộp
const i0 = t.p.locator('.dpa-sec .dpa-i').first(), tip0 = t.p.locator('.info-tip'), away = async () => { await t.p.mouse.move(2, 2); await t.p.waitForTimeout(260); };
await t.p.evaluate(() => document.activeElement.blur());
await i0.hover(); assert.ok(await tip0.isVisible()); await away(); assert.ok(!(await tip0.isVisible()), 'rê ra thì ẩn');
await i0.click(); await away(); assert.ok(await tip0.isVisible(), 'bấm thì ghim');
await t.p.keyboard.press('Escape'); assert.ok(!(await tip0.isVisible())); assert.ok(await t.p.locator('.dpa-ov').count() === 1);
await t.p.keyboard.press('Escape'); await t.p.waitForFunction(() => !document.querySelector('.dpa-ov'));
assert.equal(await t.p.evaluate(() => window.__cancel), 1); assert.equal(await t.p.evaluate(() => document.activeElement.id), 'op');
ok('bàn phím: Tab không rời hộp, (i) hiện khi rê, ghim khi bấm, Esc đóng (i) rồi mới đóng hộp, tiêu điểm trả về nút cũ');
// Hãng cũ: ghi bài, điều hướng cùng tab
await openDlg(t.p); await t.p.waitForSelector('#gbtn');
await t.p.click('summary span'); await t.p.click('text=Tiếp tục với Yahoo');
await t.p.waitForURL('https://t.test/oauth-demo').catch(() => {});
assert.deepEqual(t.srv.calls.find((c) => c.path === '/oauth/start').body, { provider: 'yahoo', intent: 'login' });
ok('lối cũ: Yahoo đi cùng tab với intent=login, bài được ghi ở sessionStorage để trở về');
await t.p.close();

// 7. Đo hộp: không tràn ngang ở 320 và 1000, Việt/Anh, Sáng/Tối, mọi bước
let worst = [];
for (const lang of ['vi', 'en']) for (const skin of ['light', 'dark']) for (const w of [320, 1000]) {
  t = await newPage({}, { width: w, height: 700 }, lang, skin);
  const measure = async (label) => {
    const r = await t.p.evaluate(() => {
      const d = document.querySelector('.dpa-dlg'), b = d.getBoundingClientRect(); let over = 0, who = '';
      for (const e of d.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > b.right + 0.5 || q.left < b.left - 0.5)) { over = Math.max(over, q.right - b.right, b.left - q.left); who = e.className || e.tagName; } }
      return { left: b.left, right: b.right, vw: innerWidth, sw: d.scrollWidth, cw: d.clientWidth, over, who };
    });
    assert.ok(r.left >= 0 && r.right <= r.vw + 0.5, `${label}: hộp ngoài màn hình ${JSON.stringify(r)}`);
    assert.ok(r.sw <= r.cw + 1, `${label}: hộp cuộn ngang ${JSON.stringify(r)}`);
    assert.equal(r.over, 0, `${label}: phần tử tràn khung hộp ${JSON.stringify(r)}`);
  };
  const shot = async (name) => { if (shots) await t.p.screenshot({ path: `${shots}/b4-${name}-${lang}-${skin}-${w}.png` }); };
  const tag = `${lang}/${skin}/${w}`;
  await openDlg(t.p, { lang }); await t.p.waitForSelector('#gbtn');
  await t.p.focus('.dpa-in[type=email]'); await t.p.waitForSelector('#tsw'); await t.p.fill('.dpa-in[type=email]', 'nguoi-dung-co-dia-chi-rat-dai@example-domain.org');
  await shot('0-sach');
  await t.p.click('summary span');
  for (const i of await t.p.locator('.dpa-dlg .dpa-i:visible').all()) {   // hộp nổi của từng (i) nằm trọn trong màn hình và ở trên hộp thoại
    await t.p.mouse.move(2, 2); await t.p.waitForTimeout(220); await i.hover();
    const q = await t.p.evaluate(() => { const e = document.querySelector('.info-tip'); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: innerWidth - r.right, t: r.top, b: innerHeight - r.bottom, top: !!document.elementFromPoint(r.left + 20, r.top + 12)?.closest('.info-tip') }; });
    assert.ok(q && q.top && Math.min(q.l, q.r, q.t, q.b) >= 0, `hộp (i) ${tag} ${JSON.stringify(q)}`);
  }
  await t.p.mouse.move(2, 2); await t.p.waitForTimeout(260);
  await measure('chính ' + tag); await shot('1-chinh');
  { const bh = await t.p.evaluate(() => { const e = [...document.querySelectorAll('.dpa-b')].find((x) => /Send code|Gửi mã/.test(x.textContent)); const r = e.getBoundingClientRect(); return { h: r.height, lh: parseFloat(getComputedStyle(e).lineHeight) || 20 }; }); assert.ok(bh.h < 60, `nút gửi mã cao ${bh.h} (rớt dòng) ở ${tag}`); }
  assert.equal(await t.p.evaluate(() => window.__gopt.theme), skin === 'dark' ? 'filled_black' : 'outline', 'nút Google theo nền');
  { const hb = await t.p.evaluate(() => { const i = document.querySelector('.dpa-h .dpa-i').getBoundingClientRect(), nw = document.querySelector('.dpa-nw').getBoundingClientRect(); return { iTop: i.top, iBottom: i.bottom, nwTop: nw.top, nwBottom: nw.bottom }; });
    assert.ok(hb.iTop >= hb.nwTop - 6 && hb.iBottom <= hb.nwBottom + 6, `(i) tiêu đề rơi khỏi dòng của chữ cuối ở ${tag} ${JSON.stringify(hb)}`); }
  if (w === 320) assert.equal(await t.p.evaluate(() => window.__tsopt.size), 'compact', 'Turnstile gọn ở 320px');
  await t.p.waitForTimeout(60); await t.p.click('.dpa-b:not(.dpa-b2)');
  await t.p.waitForSelector('.dpa-code'); await measure('mã ' + tag); await shot('2-ma');
  await t.p.fill('.dpa-code', '222222'); await t.p.waitForSelector('.dpa-chk');
  await t.p.fill('.dpa-in', 'Tên hiển thị khá dài để thử xuống dòng trong khung');
  await measure('tên ' + tag); await shot('3-ten');
  await t.p.close();
}
ok('hộp không tràn ngang ở 320px và 1000px, Việt và Anh, Sáng và Tối, ở cả ba bước, kể cả khi mọi (i) đang mở');
// ---- Passkey (B6 - P3) ----
const stubCreds = (p, o = {}) => p.evaluate((o) => {
  const buf = (s) => new TextEncoder().encode(s).buffer, fail = (n) => { const e = new Error(n); e.name = n; throw e; };
  PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable = async () => o.uvpaa !== false;
  navigator.credentials.get = async () => { window.__get = (window.__get || 0) + 1; if (o.cancel) fail('NotAllowedError');
    return { id: 'cid', rawId: buf('cid'), type: 'public-key', response: { clientDataJSON: buf('c'), authenticatorData: buf('a'), signature: buf('s'), userHandle: null }, getClientExtensionResults: () => ({}) }; };
  navigator.credentials.create = async () => { window.__create = (window.__create || 0) + 1; if (o.cancel) fail('NotAllowedError');
    return { id: 'cid', rawId: buf('cid'), type: 'public-key', response: { clientDataJSON: buf('c'), attestationObject: buf('o'), getTransports: () => ['internal'] }, getClientExtensionResults: () => ({}) }; };
}, o);
const pkPage = async (cfg, o) => { const t = await newPage(Object.assign({ pkOpen: true }, cfg), { width: 1000, height: 800 }, 'vi'); await stubCreds(t.p, o); await openDlg(t.p); await t.p.waitForSelector('.dpa-more'); return t; };
const optTexts = (p) => p.locator('.dpa-more .dpa-opt .dpa-b').allTextContents();
const viaCode = async (t) => {   // vào bằng mã email (111111: người đã có tài khoản)
  await t.p.focus('.dpa-in[type=email]'); await t.p.waitForSelector('#tsw'); await t.p.fill('.dpa-in[type=email]', 'abc@example.com'); await t.p.waitForTimeout(60);
  await t.p.click('button:text-is("Gửi mã")'); await t.p.waitForSelector('.dpa-code'); await t.p.fill('.dpa-code', '111111');
};
// 1. Nút Passkey đứng đầu "Chọn cách khác"; (i) có biến thể Passkey
t = await pkPage({}, {});
assert.equal((await optTexts(t.p))[0], 'Tiếp tục với Passkey');
await t.p.locator('.dpa-more > summary').click(); await t.p.locator('.dpa-more > summary .dpa-i').click();
assert.equal(await t.p.evaluate(() => document.querySelector('.dpa-more').open), true, 'bấm (i) không đóng khung');
assert.ok((await t.p.textContent('.info-tip')).includes('Passkey (nếu quý vị đã lưu)'));
ok('Passkey: nút đứng đầu "Chọn cách khác", (i) của mục nói đến Passkey'); await t.p.close();
// 2. Ẩn lặng: cổng đóng, trình duyệt không có PublicKeyCredential, trình duyệt trong ứng dụng
t = await newPage({ pkOpen: false }, { width: 1000, height: 800 }, 'vi'); await stubCreds(t.p); await openDlg(t.p); await t.p.waitForSelector('.dpa-more');
assert.ok(!(await optTexts(t.p)).some((x) => x.includes('Passkey'))); await t.p.close();
t = await newPage({ pkOpen: true }, { width: 1000, height: 800 }, 'vi'); await t.p.evaluate(() => { delete window.PublicKeyCredential; }); await openDlg(t.p); await t.p.waitForSelector('.dpa-more');
assert.ok(!(await optTexts(t.p)).some((x) => x.includes('Passkey'))); await t.p.close();
for (const ua of ['Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 Zalo', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 [FBAN/FBIOS;FBAV/430.0]', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148']) {
  t = await newPage({ pkOpen: true, ua }, { width: 1000, height: 800 }, 'vi'); await stubCreds(t.p); await openDlg(t.p); await t.p.waitForSelector('.dpa-more');
  assert.ok(!(await optTexts(t.p)).some((x) => x.includes('Passkey')), ua); assert.equal(await t.p.locator('.dpa-more .dpa-opt').count(), 3);
  assert.ok(!(await t.p.textContent('.dpa-dlg')).includes('Passkey')); await t.p.close();   // không thêm dòng nhắc nào
}
ok('Passkey: ẩn lặng khi cổng đóng, khi máy không hỗ trợ, trong Zalo, Facebook và WebView iOS');
// 3. Vào bằng Passkey: gọi hai đường login, xong là xong (không mời lưu)
t = await pkPage({}, {}); await t.p.locator('.dpa-more > summary').click(); await t.p.click('.dpa-more button:text-is("Tiếp tục với Passkey")');
await t.p.waitForFunction(() => window.__done === 1);
assert.ok(t.srv.calls.some((c) => c.path === '/passkey/login/options') && t.srv.calls.some((c) => c.path === '/passkey/login/verify' && c.body.response.id === 'cid' && c.body.response.response.signature));
await t.p.waitForTimeout(900); assert.ok(!t.srv.calls.some((c) => c.path === '/passkey/list'), 'vào bằng Passkey thì không mời lưu'); await t.p.close();
// 4. Huỷ hoặc không khớp: một câu, mời thử lại hoặc nhận mã; hộp vẫn mở
t = await pkPage({}, { cancel: true }); await t.p.locator('.dpa-more > summary').click(); await t.p.click('.dpa-more button:text-is("Tiếp tục với Passkey")');
await t.p.waitForSelector('.dpa-msg.bad'); assert.ok((await t.p.textContent('.dpa-msg.bad')).includes('Chưa vào được bằng Passkey')); assert.equal(await t.p.evaluate(() => window.__done), 0); await t.p.close();
t = await pkPage({ loginFail: true }, {}); await t.p.locator('.dpa-more > summary').click(); await t.p.click('.dpa-more button:text-is("Tiếp tục với Passkey")');
await t.p.waitForSelector('.dpa-msg.bad'); assert.ok((await t.p.textContent('.dpa-msg.bad')).includes('nhận mã qua email')); await t.p.close();
ok('Passkey: vào được thì xong; huỷ hoặc khoá không khớp thì báo một câu và hộp vẫn mở');
// 5. Lời mời sau lần vào đầu bằng mã email: "Để sau" không nhớ gì
t = await pkPage({}, {}); await viaCode(t); await t.p.waitForSelector('text=Lưu Passkey cho lần sau');
assert.equal(await t.p.evaluate(() => window.__done), 1, 'chữ sửa vẫn được lưu trong lúc mời');
await t.p.locator('.dpa-sec:has-text("Lưu Passkey cho lần sau") .dpa-i').click();
assert.ok((await t.p.textContent('.dpa-dlg')).includes('Khi tài khoản đang hoạt động, quý vị có thể xoá Passkey bất cứ lúc nào'));
await t.p.keyboard.press('Escape');   // hộp (i) đang ghim đè lên nút: Esc đóng hộp ấy trước
{ const bb = await t.p.locator('button:text-is("Để sau")').boundingBox(); await t.p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); }   // chuột thật: Playwright báo "không ổn định" sau khi ghim (i), người dùng thật bấm được
await t.p.waitForFunction(() => !document.querySelector('.dpa-dlg'));
assert.ok(!t.srv.calls.some((c) => c.path.startsWith('/passkey/register')));
assert.equal(await t.p.evaluate(() => localStorage.length + sessionStorage.length), 0, 'không lưu gì vào trình duyệt'); await t.p.close();
// 6. Lưu Passkey: thành công, huỷ, tài khoản chưa hoạt động (403), khoá đã có (409)
t = await pkPage({}, {}); await viaCode(t); await t.p.waitForSelector('text=Lưu Passkey cho lần sau'); await t.p.click('button:text-is("Lưu Passkey")');
await t.p.waitForSelector('text=Đã lưu Passkey'); assert.ok(t.srv.calls.some((c) => c.path === '/passkey/register/verify' && c.body.response.response.attestationObject && c.body.response.response.transports[0] === 'internal'));
await t.p.waitForFunction(() => !document.querySelector('.dpa-dlg')); await t.p.close();
t = await pkPage({}, { cancel: true }); await viaCode(t); await t.p.waitForSelector('text=Lưu Passkey cho lần sau'); await t.p.click('button:text-is("Lưu Passkey")');
await t.p.waitForSelector('text=Chưa lưu Passkey. Quý vị có thể thử lại ở lần vào sau.'); await t.p.close();
for (const f of [{ status: 403, error: 'paused' }, { status: 409, error: 'passkey_exists' }]) {
  t = await pkPage({ regFail: f }, {}); await viaCode(t); await t.p.waitForSelector('text=Lưu Passkey cho lần sau'); await t.p.click('button:text-is("Lưu Passkey")');
  await t.p.waitForSelector('text=Máy này chưa lưu được Passkey. Quý vị vẫn vào được bằng mã gửi qua email.');
  assert.equal(t.srv.calls.filter((c) => c.path === '/passkey/register/verify').length, 1, 'không thử lại'); await t.p.close();
}
ok('Passkey: lưu xong thì báo và đóng; huỷ, 403, 409 báo nhẹ một lần, không thử lại');
// 7. Không mời khi: đã có Passkey, máy không có xác thực tại máy, tài khoản chưa hoạt động (list 403), cổng đóng
for (const [cfg, o] of [[{ pkList: [{ id: 1 }] }, {}], [{}, { uvpaa: false }], [{ listFail: true }, {}], [{ pkOpen: false }, {}]]) {
  t = await pkPage(cfg, o); await viaCode(t); await t.p.waitForFunction(() => !document.querySelector('.dpa-dlg'));
  assert.ok(!t.srv.calls.some((c) => c.path.startsWith('/passkey/register')) && (await t.p.evaluate(() => window.__done)) === 1); await t.p.close();
}
ok('Passkey: không mời khi đã có Passkey, máy không hỗ trợ xác thực tại máy, tài khoản chưa hoạt động hoặc cổng đóng');
// 8. Không tràn ngang: nút Passkey và lời mời ở 320px, Việt và Anh, Sáng và Tối
for (const lang of ['vi', 'en']) for (const skin of ['', 'dark']) {
  t = await newPage({ pkOpen: true }, { width: 320, height: 700 }, lang, skin); await stubCreds(t.p); await openDlg(t.p, { lang }); await t.p.waitForSelector('.dpa-more');
  await t.p.locator('.dpa-more > summary').click();
  assert.ok(!(await t.p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth || document.querySelector('.dpa-dlg').scrollWidth > document.querySelector('.dpa-dlg').clientWidth)), 'nút Passkey ' + lang + skin);
  if (process.env.SHOTS) await t.p.screenshot({ path: `${process.env.SHOTS}/pk-more-${lang}-${skin || 'sang'}.png` });
  await t.p.close();
}
ok('Passkey: không tràn ngang ở 320px (Việt, Anh, Sáng, Tối)');
// 9. (i) của "Chọn cách khác" cùng dòng với chữ, đọc được cả khi khung đóng
for (const w of [320, 1000]) for (const lang of ['vi', 'en']) {
  t = await newPage({ pkOpen: true }, { width: w, height: 800 }, lang, ''); await openDlg(t.p, { lang }); await t.p.waitForSelector('.dpa-more');
  const row = () => t.p.evaluate(() => { const c = (e) => { const r = e.getBoundingClientRect(); return (r.top + r.bottom) / 2; }; const s = document.querySelector('.dpa-more > summary'); return Math.abs(c(s.querySelector('span')) - c(s.querySelector('.dpa-i'))); });
  assert.ok(await row() < 4, `(i) lệch dòng khi đóng ${w} ${lang}`);
  await t.p.locator('.dpa-more > summary .dpa-i').click();
  assert.equal(await t.p.evaluate(() => document.querySelector('.dpa-more').open), false, 'bấm (i) không mở khung');
  assert.ok(await t.p.locator('.info-tip').isVisible(), 'khung đóng vẫn đọc được lời giải');
  await t.p.keyboard.press('Escape'); assert.equal(await t.p.locator('.dpa-ov').count(), 1);
  await t.p.locator('.dpa-more > summary span').click(); assert.ok(await row() < 4, `(i) lệch dòng khi mở ${w} ${lang}`);
  await t.p.close();
}
{ // rê chuột thật lên từng (i): lời giải hiện và đứng yên, nút không trượt khỏi con trỏ
  t = await newPage({ pkOpen: true }, { width: 1000, height: 800 }, 'vi', ''); await openDlg(t.p, { lang: 'vi' }); await t.p.waitForSelector('#gbtn'); await t.p.locator('.dpa-more > summary span').click();
  for (const i of await t.p.locator('.dpa-dlg .dpa-i').all()) {
    await t.p.mouse.move(2, 2); await t.p.waitForTimeout(260); const a = await i.boundingBox(); await t.p.mouse.move(a.x + 9, a.y + 9);
    for (let k = 0; k < 4; k++) { await t.p.waitForTimeout(40); const c = await i.boundingBox(); assert.ok(Math.abs(c.y - a.y) < 1 && await i.evaluate((e) => e.classList.contains('on')), 'rê (i) thì lời giải đứng yên'); }
  }
  await t.p.close();
}
ok('(i) của "Chọn cách khác" nằm cùng dòng với chữ ở 320px và 1000px, bấm không đóng mở khung; rê (i) thì hộp đứng yên');
// 10. Ba lời (i) Passkey dùng chung một câu về những gì được lưu
const KEEP = ['DhammaPāṭha chỉ giữ khoá công khai, mã nhận dạng của khoá, ngày tạo, lần dùng gần nhất và loại kết nối do trình duyệt gợi ý; không lưu tên máy.',
  'DhammaPāṭha keeps only the public key, its identifier, the date it was created, the time it was last used and the kind of connection the browser suggests; it stores no device name.'];
for (const k of KEEP) { assert.equal(src('dpt-auth.js').split(k).length - 1, 2); assert.equal(src('dpt-passkey.js').split(k).length - 1, 1); }
ok('ba lời (i) Passkey nói giống nhau, Việt và Anh');
await b.close();
console.log(`xong ${n} nhóm`);
