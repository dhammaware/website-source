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
  assert.match(html, />DhammaPāṭha</);
  assert.match(html, /name="color-scheme" content="light dark"/);
  assert.match(html, /prefers-color-scheme:dark/);
  assert.ok(!/<table|border|#F1E9D9|#FBF7EE|#8A3214/i.test(html), 'không khung, không bảng, không nền giấy');
  assert.ok(bytes(html) < LIMIT);
}

test('mailHtml: khung chung, thoát HTML, liên kết chữ', () => {
  const html = mailHtml({ title: 'Mã <b>', paras: ['a & "b" <script>x</script>'], link: { href: 'https://x.test/?a=1&b="2"', label: 'Vào' }, after: ['sau'], foot: 'cuối <i>' });
  common(html);
  assert.ok(html.includes('a &amp; &quot;b&quot; &lt;script&gt;'));
  assert.ok(html.includes('href="https://x.test/?a=1&amp;b=&quot;2&quot;"'));
  assert.ok(html.includes('cuối &lt;i&gt;'));
});

test('mailHtml: gạch đầu dòng, địa chỉ web thành liên kết', () => {
  const html = mailHtml({ title: 't', items: ['một', 'hai'], foot: 'Dừng thư: https://x.test/off?t=a&b=1.' });
  assert.ok(html.includes('<li') && html.includes('>hai</li>'));
  assert.ok(html.includes('href="https://x.test/off?t=a&amp;b=1"'));
});

test('digestHtml: tiêu đề mục và gạch đầu dòng', () => {
  const html = digestHtml({ ...base, flags: [{ display_name: '<Tên>', kind: 'k', detail: 'chi tiết' }], helpful: [{ page: '/dpt/dn1/', yes: 3, no: 1 }] });
  common(html);
  for (const x of ['Tổng quan', 'mới trong tuần: 3', 'Chờ kiểm lượt hai: 8', '250 xong, 750 còn lại (25%)', 'tỷ lệ giữ: 90%', 'có 3 / không 1', '&lt;Tên&gt;: chi tiết']) assert.ok(html.includes(x), x);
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
