// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Chụp lại ảnh của /dpt/guide/ và /dpt/guide/steps/ từ bản xem thử trong máy (?thu: số liệu giả, không gọi máy chủ).
// Chạy sau mỗi lần đổi giao diện "Việc của quý vị":  node tools/shoot-dpt-guide.mjs <thư mục ảnh PNG>
// In ra kích thước ảnh (để ghi width, height ở trang) và toạ độ các khung sáng (chép vào assets/huong-dan-tung-buoc.js).
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url)), out = process.argv[2] || 'guide-shots';
mkdirSync(out, { recursive: true });
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2' };
const b = await chromium.launch(), report = {};

async function open(path, width, init = {}) {
  const c = await b.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'vi-VN' });
  const p = await c.newPage();
  await p.addInitScript((o) => { localStorage.setItem('dw-lang', 'vi'); for (const k in o) localStorage.setItem(k, o[k]); }, init);
  await p.route('https://t.test/**', (r) => {
    let x = new URL(r.request().url()).pathname; if (x.endsWith('/')) x += 'index.html';
    const f = root + x.slice(1);
    if (x.startsWith('/api/') || !existsSync(f)) return r.fulfill({ status: 404, body: '{}' });
    r.fulfill({ status: 200, contentType: MIME[f.split('.').pop()] || 'application/octet-stream', body: readFileSync(f) });
  });
  await p.goto('https://t.test' + path); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700);
  // Ẩn dải "Bản xem thử" và mục Passkey (chưa mở cho người dùng)
  await p.addStyleTag({ content: '.tnv-demo,[id^="pk-"],.pk-card{display:none!important}header.top{position:static!important}*{caret-color:transparent!important;animation:none!important;transition:none!important}' });
  return p;
}
const work = (who, w, done = true) => open('/dpt/contribute/?thu&xem=' + who, w, done ? { 'dpt-practice': 'done' } : {});
async function shot(p, sel, name, from) {
  const l = p.locator(sel).first(), r = await l.boundingBox(), y0 = await p.evaluate(() => scrollY);
  const clip = { x: r.x, y: r.y + y0, width: r.width, height: r.height };
  if (from) { const t = (await p.locator(from).first().boundingBox()).y + y0 - 14; clip.height -= t - clip.y; clip.y = t; }   // chỉ lấy từ phần tử `from` trở xuống
  await p.screenshot({ path: `${out}/${name}.png`, fullPage: true, clip }); report[name] = [Math.round(clip.width * 2), Math.round(clip.height * 2)];
}
// Toạ độ từng khung sáng, tính theo góc trên bên trái của khung ảnh
const boxes = (p, frame, sels) => p.evaluate(([f, ss]) => {
  const o = document.querySelector(f).getBoundingClientRect(), n = (v) => Math.round(v * 10) / 10;
  return { w: n(o.width), h: n(o.height), boxes: ss.map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [n(r.left - o.left), n(r.top - o.top), n(r.width), n(r.height)]; }) };
}, [frame, sels]);

const jobs = {
  async entry() {
    const p = await work('khach', 380); await shot(p, '#v-login', '01-tham-gia');
    const q = await open('/dpt/contribute/?thu&xem=khach&buoc=ten#s=xem-thu', 380); await shot(q, '#v-name', '02-dang-ky');
  },
  async practice() {
    const p = await work('thu', 800, false); await shot(p, '#task', '04-practice-row');
    await p.click('#t-agree'); await p.click('#t-send'); await p.waitForTimeout(500); await shot(p, '#task', '05-hang-tap');
    await p.click('#t-agree'); await p.waitForTimeout(200); await shot(p, '#task', '06-nhan-xet');
  },
  async task() {
    const p = await work('tnv', 800); await shot(p, '#cur', '07-bai-dang-lam'); await shot(p, '#task', '08-ba-cot');
    await p.click('.c3 [data-i="c3"]'); await p.waitForTimeout(200);
    const r = await p.locator('#task').boundingBox(); await p.screenshot({ path: `${out}/12-bieu-tuong-i.png`, fullPage: true, clip: { x: r.x, y: r.y + await p.evaluate(() => scrollY), width: Math.min(r.width + 16, 800 - r.x), height: 620 } }); report['12-bieu-tuong-i'] = [Math.round(Math.min(r.width + 16, 800 - r.x) * 2), 1240];
    await p.keyboard.press('Escape'); await p.click('#cur-change'); await p.waitForTimeout(200); await shot(p, '#cur', '13-doi-bai');
  },
  async agree() { const p = await work('tnv', 800); await p.click('#t-agree'); await p.waitForTimeout(200); await shot(p, '#task', '11-dong-y', '#note-wrap'); },
  async change() {
    const p = await work('tnv', 800); await p.locator('#editors .tnv-cand').first().click(); await p.locator('#editors .tnv-use').first().click();
    await p.locator('.tnv-chip:has([value="diacritic"])').click(); await p.click('#t-send'); await p.waitForTimeout(300); await p.evaluate(() => { document.getElementById('lech-wrap').hidden = true; });
    await shot(p, '#task', '10-sua-ban-may');
  },
  async misaligned() { const p = await work('tnv', 800); await p.locator('#mis-numbers button').first().click(); await p.waitForTimeout(200); await shot(p, '#task', '17-ghep-lech', '#lech-wrap'); },
  async feedback() {
    const p = await work('tnv', 800); await p.locator('#gy button', { hasText: 'Mở' }).click();
    await p.locator('.tnv-chip:has([value="nghi_nham"])').click(); await p.fill('#gy-note', 'Chữ này thường dùng, máy không cần gạch.'); await p.waitForTimeout(200); await shot(p, '#gy', '18-gop-y-may');
  },
  async dictionary() {
    const p = await work('tnv', 800); await shot(p, 'section:has(> h2:has-text("Đề xuất từ điển")), .tnv-card:has(h2:has-text("Đề xuất từ điển"))', '15-de-xuat-cua-ban');
    await p.locator('#editors .tnv-link', { hasText: 'Góp vào từ điển' }).click(); await p.waitForTimeout(500); await shot(p, '.td-pop', '14-gop-tu-dien');
  },
  async admin() {
    const p = await work('quantri', 800); await shot(p, '#v-review', '16-kiem-luot-hai'); await shot(p, '#v-invite', '19-moi-nguoi');
    const q = await work('quantri', 1100); await shot(q, '.tnv-card:has(h2:has-text("kiểm duyệt đề xuất"))', '18-duyet-tu-dien');   // hai khung cạnh nhau cần màn rộng
  },
  async reading() {
    const p = await open('/dpt/mn10/', 1100, { 'dpt-mode': 'rv' }); const w = p.locator('.para.c3 .fq', { hasText: 'Sanghati' }).first();
    await w.scrollIntoViewIfNeeded(); await w.click(); await p.waitForTimeout(400);
    const r = await w.boundingBox(); await p.screenshot({ path: `${out}/09-chu-xanh-gach-song.png`, clip: { x: 0, y: Math.max(64, r.y - 170), width: 1100, height: 440 } }); report['09-chu-xanh-gach-song'] = [2200, 880];
  },
  async phone() { const p = await work('tnv', 350); await p.evaluate(() => { const t = document.getElementById('task'); t.style.maxHeight = '1100px'; t.style.overflow = 'hidden'; }); await shot(p, '#task', '20-dien-thoai'); },
  async steps() {
    // Mỗi ảnh "tham gia" gồm hai màn đặt chồng nhau: cửa vào và màn hỏi tên
    for (const [w, tag] of [[400, 'tung-buoc-tham-gia'], [460, 'tung-buoc-tham-gia-may-tinh']]) {
      const p = await work('khach', w);
      await p.evaluate(() => {
        const f = document.createElement('div'); f.id = 'frame'; f.style.cssText = 'position:absolute;left:0;top:0;width:100%;box-sizing:border-box;padding:12px;background:var(--canvas);z-index:9';
        const a = document.getElementById('v-login'), n = document.getElementById('v-name'); n.hidden = false; n.querySelector('[name=display_name]').value = 'Thiện hữu 4821';
        const e = document.getElementById('entry-new'); if (e) e.remove();
        a.style.margin = '0 0 16px'; n.style.margin = '0'; f.append(a, n); document.body.append(f);
      });
      await shot(p, '#frame', tag); report[tag + ' boxes'] = await boxes(p, '#frame', ['#v-login .tnv-oauth', '#email-door', '#f-name input', '#f-name .btn']);
    }
    for (const [w, tag] of [[400, 'tung-buoc-mot-hang'], [1060, 'tung-buoc-mot-hang-may-tinh']]) {
      const p = await work('tnv', w); await p.addStyleTag({ content: 'main.tnv,.tnv-in{padding:0!important;margin:0!important;max-width:none!important}' }); await p.waitForTimeout(300);
      // Chọn sẵn một chữ và lý do: nút gửi sáng, đúng với lời "Bấm gửi" ở bước cuối
      await p.locator('#editors .tnv-cand').first().click(); await p.locator('#editors .tnv-use').first().click(); await p.locator('.tnv-chip:has([value="diacritic"])').click();
      await p.evaluate(() => document.activeElement.blur()); await p.mouse.move(0, 0); await p.waitForTimeout(300);
      await shot(p, '#task', tag); report[tag + ' boxes'] = await boxes(p, '#task', ['.tnv-pair .c3', '.tnv-pair .c1', '#editors', '#why-wrap', '#t-send']);
    }
  },
};
const pick = process.argv.slice(3);
await Promise.all(Object.entries(jobs).filter(([k]) => !pick.length || pick.includes(k)).map(async ([k, f]) => { try { await f(); } catch (e) { report['LỖI ' + k] = String(e).slice(0, 300); process.exitCode = 1; } }));
await b.close();
console.log(JSON.stringify(report, null, 1));
