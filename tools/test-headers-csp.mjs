// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Kiểm _headers: mọi khối "trang phụ" trả về đúng CSP chặt của /*, khối /dpt/* chỉ thêm Google + Turnstile, số quy tắc dưới trần 100 của Cloudflare Pages.
// Chạy: node tools/test-headers-csp.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const txt = readFileSync(new URL('../_headers', import.meta.url), 'utf8').split('\n');
const blocks = []; let cur = null;
for (const l of txt) {
  if (!l.trim() || l.startsWith('#')) continue;
  if (!/^\s/.test(l)) { cur = { path: l.trim(), lines: [] }; blocks.push(cur); } else cur.lines.push(l.trim());
}
const csp = (b) => { const l = b.lines.filter((x) => x.startsWith('Content-Security-Policy:')); assert.ok(l.length <= 1, b.path + ': nhiều hơn 1 dòng CSP'); return l[0] && l[0].slice(24).trim(); };
const by = Object.fromEntries(blocks.map((b) => [b.path, b]));
const strict = csp(by['/*']);
// Chỉ các trang chủ có khay "Hôm nay" được thêm nguồn thời tiết, và đúng một nguồn
import { readdirSync, existsSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const homes = ['', ...readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name + '/')]
  .filter((d) => existsSync(new URL(d + 'index.html', root)) && readFileSync(new URL(d + 'index.html', root), 'utf8').includes('/assets/today/today-panel.js'));
const WEATHER = 'https://api.open-meteo.com';
for (const d of homes) assert.equal(csp(by['/' + d] || { lines: [] }), strict.replace('; frame-ancestors', ` ${WEATHER}; frame-ancestors`), `/${d}: thiếu CSP cho mục thời tiết`);
for (const b of blocks) if (!homes.includes(b.path.slice(1))) assert.ok(!(csp(b) || '').includes(WEATHER), b.path + ': mở thừa nguồn thời tiết');
assert.equal(homes.length, 8, 'số trang chủ có khay đã đổi: ' + homes.join(' '));
// Cloudflare chỉ giữ khối sau cùng khi hai khối trùng đường dẫn, nên cấm trùng
assert.equal(new Set(blocks.map((b) => b.path)).size, blocks.length, 'có hai khối trùng đường dẫn');
assert.ok(by['/'].lines.includes('Cache-Control: no-cache'), 'trang chủ mất Cache-Control');
const rules = blocks.reduce((n, b) => n + b.lines.filter((x) => !x.startsWith('!')).length, 0);
const splat = csp(by['/dpt/*']);
const extra = { 'script-src': ['https://accounts.google.com/gsi/client', 'https://challenges.cloudflare.com'], 'frame-src': ['https://accounts.google.com/gsi/', 'https://challenges.cloudflare.com'], 'connect-src': ['https://accounts.google.com/gsi/'], 'style-src': ['https://accounts.google.com/gsi/style'] };
const parse = (c) => Object.fromEntries(c.split(';').map((s) => s.trim()).filter(Boolean).map((s) => { const [k, ...v] = s.split(/\s+/); return [k, v]; }));
const S = parse(strict), D = parse(splat);
for (const k of Object.keys(S)) for (const v of S[k]) assert.ok(D[k].includes(v), `/dpt/* thiếu nguồn ${k} ${v} của /*`);
for (const k of Object.keys(D)) for (const v of D[k]) assert.ok((S[k] || []).includes(v) || (extra[k] || []).includes(v), `/dpt/* thêm nguồn lạ ${k} ${v}`);
const tight = ['/dpt/', '/dpt/guide/', '/dpt/guide/steps/', '/dpt/origins/', '/dpt/report/', '/dpt/mn/', '/dpt/sn/', '/dpt/an/', '/dpt/kn/'];
for (const p of tight) assert.equal(csp(by[p]), strict, `${p}: CSP khác /*`);
// các khối trang phụ phải đứng SAU /dpt/*, hai trang có Turnstile đứng cuối
const idx = (p) => blocks.findIndex((b) => b.path === p);
for (const p of tight) assert.ok(idx(p) > idx('/dpt/*'), p + ' phải sau /dpt/*');
assert.ok(idx('/dpt/contribute/') > Math.max(...tight.map(idx)) && idx('/dpt/invitation/') > Math.max(...tight.map(idx)));
assert.ok(rules < 100, 'quá trần 100 quy tắc: ' + rules);
console.log(`ok - ${tight.length} khối chặt giống hệt /*, /dpt/* chỉ thêm Google và Turnstile, ${rules} quy tắc (< 100)`);
