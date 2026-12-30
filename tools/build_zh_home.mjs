// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Dựng /zh-hant/ và /zh-hans/ (trang chủ tiếng Hoa) từ index.html: cùng khung, app.js đọc data-lang và nạp tệp chữ.
// Ngôn ngữ chưa mở (live: false trong assets/i18n/languages.json) thì trang mang noindex. Chạy: node tools/build_zh_home.mjs [--check]
import fs from "node:fs";

const ROOT = new URL("../", import.meta.url);
const read = p => fs.readFileSync(new URL(p, ROOT), "utf8");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const config = JSON.parse(read("assets/i18n/languages.json"));
const source = read("index.html");
const stale = [];

for (const lang of config.languages.filter(l => l.code.startsWith("zh-"))) {
  const s = JSON.parse(read(`assets/i18n/${lang.code}.json`)), url = `https://dhammaware.org/${lang.code}/`;
  const swap = (html, from, to) => {
    if (!from.test(html)) throw new Error("index.html đổi khung, không thấy: " + from);
    return html.replace(from, () => to);
  };
  let page = source;
  page = swap(page, /<html lang="vi">/, `<html lang="${lang.hreflang}" data-lang="${lang.code}">`);
  page = swap(page, /<title>[^<]*<\/title>/, `<title>${esc(s.shell.title)}</title>`);
  page = swap(page, /<meta name="description"[^>]*>/, `<meta name="description" content="${esc(s.shell.description)}">`);
  page = swap(page, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}">`);
  page = swap(page, /<meta name="robots"[^>]*>/, `<meta name="robots" content="${lang.live ? "index, follow" : "noindex, nofollow"}">`);
  page = swap(page, /<script type="application\/ld\+json">.*<\/script>\n/, "");
  page = page.replace(/<meta (property="og:locale:alternate"|property="og:image:alt"|name="twitter:image")[^>]*>\n/g, "");
  page = swap(page, /<meta property="og:locale"[^>]*>/, `<meta property="og:locale" content="${lang.code === "zh-hant" ? "zh_TW" : "zh_CN"}">`);
  page = swap(page, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}">`);
  for (const [attr, value] of [["property=\"og:title\"", s.shell.title], ["property=\"og:description\"", s.shell.description], ["name=\"twitter:title\"", s.shell.title], ["name=\"twitter:description\"", s.shell.description]])
    page = swap(page, new RegExp(`<meta ${attr}[^>]*>`), `<meta ${attr} content="${esc(value)}">`);
  page = swap(page, /<a class="skip"[^>]*>[^<]*<\/a>/, `<a class="skip" href="#app" id="skip">${esc(s.skipT)}</a>`);
  page = swap(page, /<section class="nojs">[\s\S]*?<\/section>/, `<section class="nojs">\n    <h1>DhammaWare</h1>\n    <p>${esc(s.shell.description)}</p>\n    <p>${esc(s.shell.noscript)}</p>\n  </section>`);
  page = page.replace(/(href|src)="(assets\/|config\.js|app\.js)/g, '$1="/$2');

  const path = `${lang.code}/index.html`, url_ = new URL(path, ROOT);
  if (fs.existsSync(url_) && fs.readFileSync(url_, "utf8") === page) continue;
  stale.push(path);
  if (!process.argv.includes("--check")) { fs.mkdirSync(new URL(`${lang.code}/`, ROOT), { recursive: true }); fs.writeFileSync(url_, page); }
}
if (process.argv.includes("--check") && stale.length) { console.error("Chưa dựng lại: " + stale.join(", ")); process.exit(1); }
console.log(stale.length ? "đã ghi " + stale.join(", ") : "khớp");
