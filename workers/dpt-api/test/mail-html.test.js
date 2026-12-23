// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
import test from 'node:test';
import assert from 'node:assert/strict';
import { mailHtml } from '../src/lib.js';
import { digestHtml } from '../src/digest-html.js';
import { digestText } from '../src/index.js';

const LIMIT = 102 * 1024;   // Gmail cắt thư dài hơn 102 KB
const bytes = (x) => new TextEncoder().encode(x).length;
const stats = { volunteers_active: 12, new_this_week: 3, accepted_week: 45, returned_week: 5, pending_reviews: 8, tasks_done: 250, tasks_open: 750 };
const base = { stats, eligible: [], flags: [], helpful: [] };

function common(html) {
  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.ok(!/<img|<svg|<script|<link|url\(|data:/i.test(html), 'không ảnh, không SVG, không tải gì');
  assert.match(html, />Dhamma<\/span><span[^>]*>Pāṭha</);
  assert.match(html, /name="color-scheme" content="light dark"/);
  assert.match(html, /prefers-color-scheme:dark/);
  assert.ok(!/#1F883D|#F6F8FA|#D1D9E0/i.test(html), 'không còn tông GitHub cũ');
  assert.ok(bytes(html) < LIMIT);
}

test('mailHtml: khung chung, thoát HTML, có nút', () => {
  const html = mailHtml({ title: 'Mã <b>', paras: ['a & "b" <script>x</script>'], button: { href: 'https://x.test/?a=1&b="2"', label: 'Vào' }, after: ['sau'], foot: 'cuối <i>' });
  common(html);
  assert.ok(html.includes('a &amp; &quot;b&quot; &lt;script&gt;'));
  assert.ok(html.includes('href="https://x.test/?a=1&amp;b=&quot;2&quot;"'));
  assert.ok(html.includes('cuối &lt;i&gt;'));
});

test('digestHtml: bốn ô số và thanh tiến độ', () => {
  const html = digestHtml({ ...base, helpful: [{ page: '/dpt/dn1/', yes: 3, no: 1 }] });
  common(html);
  for (const x of ['Người góp sức', 'mới trong tuần: 3', 'Chờ kiểm lượt hai', '>250<', 'còn lại: 750', '90%', 'có 3 / không 1']) assert.ok(html.includes(x), x);
  assert.ok(html.includes('width="25%"'));
  assert.ok(html.includes('width="75%"'));
});

test('digestHtml: chỉ tô nền cảnh báo khi có việc cần xem', () => {
  assert.ok(!digestHtml(base).includes('class="mz"'));
  const html = digestHtml({ ...base, flags: [{ display_name: '<Tên>', kind: 'k', detail: 'chi tiết' }] });
  assert.ok(html.includes('class="mz"'));
  assert.ok(html.includes('&lt;Tên&gt;: chi tiết'));
});

test('digestHtml: tuần trống và danh sách dài', () => {
  const zero = Object.fromEntries(Object.keys(stats).map((k) => [k, 0]));
  const html = digestHtml({ stats: zero, eligible: [], flags: [] });
  assert.ok(html.includes('—') && !/NaN|undefined|Infinity/.test(html));
  const many = digestHtml({ stats, helpful: Array.from({ length: 50 }, (_, i) => ({ page: '/dpt/x' + i, yes: i, no: 1 })),
    flags: Array.from({ length: 200 }, (_, i) => ({ display_name: 'Người ' + i, detail: 'tỷ lệ giữ thấp trong 20 hàng gần nhất' })),
    eligible: Array.from({ length: 100 }, (_, i) => ({ name: 'Người ' + i, k16: { kept: 100, accuracy: 0.95, weeks: 4 } })) });
  assert.ok(bytes(many) < LIMIT, String(bytes(many)));
});

test('digestText: bản chữ thường vẫn đủ số', () => {
  const t = digestText(base);
  for (const x of ['tóm tắt tuần', '250 xong, 750 còn lại', 'tỷ lệ giữ: 90%']) assert.ok(t.includes(x), x);
});
