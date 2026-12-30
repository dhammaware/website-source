// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
//
// Kiểm SEO tĩnh (Sư giao TK2 22/12/2026): chỉ đọc HTML có sẵn, KHÔNG chạy JavaScript, nên cũng là phép thử "tắt JavaScript".
// Mỗi trang cho máy tìm kiếm (không có noindex) phải có: <title>, meta description, canonical đúng chính địa chỉ, og:url trùng canonical,
// đúng MỘT <h1>, thuộc sơ đồ trang. Mỗi địa chỉ trong sitemap.xml phải có tệp, không noindex, không có "?" hay "#".
// Tiêu đề và mô tả không trùng giữa hai trang cùng ngôn ngữ; hreflang phải hai chiều. Dùng: node tools/test-seo-static.mjs [gốc kho]
// Trạng thái mã băm lastmod (data/sitemap-hash.json) lệch chỉ cảnh báo, vì nhiều quy trình sửa trang /dpt/ mà không chạy build_dw_pages.mjs.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.resolve(process.argv[2] || ".");
const SITE = "https://dhammaware.org";
const SKIP = new Set([".git", "node_modules", "workers", "download", "update", "search"]);
const errors = [], warns = [];
const bad = (rel, msg) => errors.push(`${rel}: ${msg}`);

const pages = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP.has(e.name)) walk(path.join(d, e.name)); }
    else if (e.name === "index.html") pages.push(path.join(d, e.name));
  }
})(ROOT);

const urlOf = f => { const r = path.relative(ROOT, path.dirname(f)).split(path.sep).join("/"); return SITE + "/" + (r ? r + "/" : ""); };
const one = (h, rx) => (h.match(rx) || [])[1]?.trim();
const stripCode = h => h.replace(/<!--[\s\S]*?-->/g, "").replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "");

const sm = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
const entries = [...sm.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => ({
  loc: one(m[1], /<loc>([^<]+)<\/loc>/), last: one(m[1], /<lastmod>([^<]+)<\/lastmod>/),
  alts: [...m[1].matchAll(/<xhtml:link[^>]*hreflang="([^"]+)"[^>]*href="([^"]+)"/g)].map(a => [a[1], a[2]]),
}));
const inMap = new Set(entries.map(e => e.loc));
if (inMap.size !== entries.length) bad("sitemap.xml", "có địa chỉ lặp");

const info = new Map(); // địa chỉ -> thông tin trang cho máy tìm kiếm
for (const f of pages) {
  const raw = fs.readFileSync(f, "utf8"), h = stripCode(raw), u = urlOf(f), rel = u.slice(SITE.length);
  const noindex = /<meta[^>]+name=["']robots["'][^>]+noindex/i.test(raw);
  if (noindex) { if (inMap.has(u)) bad(rel, "có noindex mà vẫn nằm trong sitemap.xml"); continue; }
  const title = one(raw, /<title>([\s\S]*?)<\/title>/), desc = one(raw, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/);
  const canon = one(raw, /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)/), og = one(raw, /<meta[^>]+property=["']og:url["'][^>]+content=["']([^"']*)/);
  const lang = one(raw, /<html[^>]*\blang=["']([^"']*)/);
  const h1 = (h.match(/<h1[\s>]/gi) || []).length;
  if (!title) bad(rel, "thiếu <title>"); else if (title.length > 70) bad(rel, `<title> dài ${title.length} ký tự (tối đa 70)`);
  if (!desc) bad(rel, "thiếu meta description");
  if (!canon) bad(rel, "thiếu rel=canonical"); else if (canon !== u) bad(rel, `canonical ${canon} khác địa chỉ trang`);
  if (og !== canon) bad(rel, `og:url (${og}) khác canonical (${canon})`);
  if (!lang) bad(rel, "thiếu lang trên <html>");
  if (h1 !== 1) bad(rel, `có ${h1} thẻ <h1> khi tắt JavaScript (cần đúng 1)`);
  if (!inMap.has(u)) bad(rel, "trang cho máy tìm kiếm nhưng không có trong sitemap.xml");
  info.set(u, { title, desc, lang, alts: [...raw.matchAll(/<link[^>]*hreflang=["']([^"']+)["'][^>]*href=["']([^"']+)["']/g)].map(a => [a[1], a[2]]) });
}

// trùng tiêu đề, mô tả trong cùng một ngôn ngữ
for (const key of ["title", "desc"]) {
  const seen = new Map();
  for (const [u, p] of info) {
    const k = `${p.lang}|${p[key]}`;
    if (seen.has(k)) bad(u.slice(SITE.length), `${key === "title" ? "tiêu đề" : "mô tả"} trùng với ${seen.get(k)}`); else seen.set(k, u.slice(SITE.length));
  }
}

// sitemap.xml: mọi địa chỉ có trang thật, sạch, lastmod hợp lệ; hreflang hai chiều và trỏ vào địa chỉ có trong sơ đồ
const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
for (const e of entries) {
  if (/[?#]/.test(e.loc)) bad("sitemap.xml", `${e.loc}: địa chỉ có ? hoặc # (không phải trang riêng)`);
  if (!info.has(e.loc) && !/[?#]/.test(e.loc)) bad("sitemap.xml", `${e.loc}: không có tệp index.html cho máy tìm kiếm (hoặc có noindex)`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.last || "")) bad("sitemap.xml", `${e.loc}: lastmod không đúng dạng`); else if (e.last > today) bad("sitemap.xml", `${e.loc}: lastmod ở tương lai`);
  for (const [, href] of e.alts) {
    if (!inMap.has(href)) bad("sitemap.xml", `${e.loc}: hreflang trỏ tới ${href} không có trong sơ đồ`);
    const back = info.get(href)?.alts.map(a => a[1]) || [];
    if (info.has(href) && href !== e.loc && !back.includes(e.loc)) bad(href.slice(SITE.length), `hreflang không trỏ ngược về ${e.loc}`);
  }
}

// lastmod theo nội dung (cảnh báo): mã băm trong data/sitemap-hash.json phải khớp trang hiện tại
const hf = path.join(ROOT, "data", "sitemap-hash.json");
if (fs.existsSync(hf)) {
  const H = JSON.parse(fs.readFileSync(hf, "utf8")); let stale = 0;
  for (const [rel, v] of Object.entries(H)) {
    const f = path.join(ROOT, rel === "/" ? "" : rel.slice(1), "index.html");
    if (!fs.existsSync(f)) { warns.push(`${rel}: có trong data/sitemap-hash.json nhưng không còn tệp`); continue; }
    const h = crypto.createHash("sha1").update(fs.readFileSync(f, "utf8").replace(/\?v=[\w.-]+/g, "")).digest("hex").slice(0, 12);
    if (h !== v.h) stale++;
    const e = entries.find(x => x.loc === SITE + rel);
    if (e && e.last !== v.d) bad("sitemap.xml", `${e.loc}: lastmod ${e.last} khác data/sitemap-hash.json (${v.d}); chạy node tools/build_dw_pages.mjs`);
  }
  if (stale) warns.push(`${stale} trang đổi nội dung sau lần chạy build_dw_pages.mjs gần nhất (lastmod sẽ cập nhật ở lần chạy sau)`);
}

// Workflow nào chạy build_dw_pages.mjs rồi commit sitemap.xml thì phải commit cả mã băm: thiếu thì lastmod của trang đã đổi
// nhảy sang ngày mới ở mỗi lần chạy, và hai tệp lệch nhau.
const wfDir = path.join(ROOT, ".github", "workflows");
for (const n of fs.existsSync(wfDir) ? fs.readdirSync(wfDir) : []) {
  const y = fs.readFileSync(path.join(wfDir, n), "utf8");
  if (!/^[^#\n]*node tools\/build_dw_pages\.mjs/m.test(y)) continue;
  for (const line of y.match(/^\s*git add .*$/gm) || [])
    if (/\bsitemap\.xml\b/.test(line) && !line.includes("data/sitemap-hash.json")) bad(n, "commit sitemap.xml mà thiếu data/sitemap-hash.json");
}

for (const w of warns) console.warn("CẢNH BÁO", w);
console.log(`Đã kiểm ${info.size} trang cho máy tìm kiếm và ${entries.length} địa chỉ trong sitemap.xml.`);
if (errors.length) { console.error(`${errors.length} lỗi:`); for (const e of errors.slice(0, 60)) console.error(" -", e); process.exit(1); }
console.log("Đạt.");
