// SPDX-FileCopyrightText: 2027 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Sinh bốn trang /calendar/ kèm bảng dự phòng khi tắt JavaScript, lấy ngày từ hai tệp dữ liệu.
// Chạy: node tools/build_calendar.mjs (thêm --check để chỉ kiểm).
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url), json = (p) => JSON.parse(readFileSync(new URL(p, root), "utf8"));
const table = json("assets/today/uposatha-days.json"), vassa = json("assets/calendar/vassa.json");
const JS = "20270101x", CSS = "20270102a", YEAR = "2027";
const PAGES = [
  { key: "vi", dir: "calendar", lang: "vi", label: "Lịch", desc: "Lịch Bố-tát, trăng và An cư: nhập Hạ, Tự tứ, Kaṭhina theo bốn truyền thống.", home: "/", homeLabel: "Trang chủ", foot: "Lịch Bố-tát &amp; An cư Theravāda · Tuỳ chọn lưu trên máy", months: "Tháng", full: "Rằm", dark: "Hắc nguyệt", ns: "Trang cần JavaScript để hiện lịch tương tác. Dưới đây là bảng ngày năm 2027.", rows: ["Nhập Hạ trước", "Nhập Hạ sau", "Tự tứ (Hạ trước)", "Tự tứ (Hạ sau)", "Hết mùa Kaṭhina"], others: "Myanmar · Thái Lan · Campuchia", vn: "Việt Nam" },
  { key: "en", dir: "en/calendar", lang: "en", label: "Calendar", desc: "Uposatha, moon and rains retreat: rains entry, Pavāraṇā and Kaṭhina in four traditions.", home: "/?lang=en", homeLabel: "Home", foot: "Theravāda Uposatha &amp; rains calendar · Choices are kept on this device", months: "Month", full: "Full moon", dark: "New moon", ns: "The interactive calendar needs JavaScript. The 2027 dates are listed below.", rows: ["First rains entry", "Second rains entry", "Pavāraṇā (first rains)", "Pavāraṇā (second rains)", "End of Kaṭhina season"], others: "Myanmar · Thailand · Cambodia", vn: "Vietnam" },
  { key: "zh-hant", dir: "zh-hant/calendar", lang: "zh-Hant", label: "曆法", desc: "布薩日、月相與雨安居：四個傳統的入安居、自恣與迦絺那衣日期。", home: "/zh-hant/", homeLabel: "首頁", foot: "上座部布薩與安居曆 · 選項保存在本機", months: "月份", full: "滿月", dark: "新月", ns: "互動曆需要 JavaScript。以下為 2027 年日期。", rows: ["前安居入雨安居", "後安居入雨安居", "自恣（前安居）", "自恣（後安居）", "迦絺那衣時節結束"], others: "緬甸 · 泰國 · 柬埔寨", vn: "越南" },
  { key: "zh-hans", dir: "zh-hans/calendar", lang: "zh-Hans", label: "历法", desc: "布萨日、月相与雨安居：四个传统的入安居、自恣与迦絺那衣日期。", home: "/zh-hans/", homeLabel: "首页", foot: "上座部布萨与安居历 · 选项保存在本机", months: "月份", full: "满月", dark: "新月", ns: "互动历需要 JavaScript。以下为 2027 年日期。", rows: ["前安居入雨安居", "后安居入雨安居", "自恣（前安居）", "自恣（后安居）", "迦絺那衣时节结束"], others: "缅甸 · 泰国 · 柬埔寨", vn: "越南" }
];
const dm = (iso) => iso.slice(8) + "/" + iso.slice(5, 7);
const days = (cal, phase, m) => table.calendars[cal].days.filter((e) => e[1] === phase && e[0].startsWith(`${YEAR}-${String(m).padStart(2, "0")}`)).map((e) => +e[0].slice(8)).join(", ");

function fallback(p) {
  const cals = [vassa.years[YEAR].vietnam, vassa.years[YEAR].myanmar];
  const head = `<tr><th></th><th>${p.vn}</th><th>${p.others}</th></tr>`;
  const rows = ["enter1", "enter2", "pavarana1", "pavarana2", "kathinaEnd"].map((k, i) => `<tr><th>${p.rows[i]}</th>${cals.map((c) => `<td>${dm(c[k])}</td>`).join("")}</tr>`).join("\n");
  const moons = Array.from({ length: 12 }, (_, i) => i + 1).map((m) => `<tr><th>${m}</th>${["vietnam", "myanmar"].map((c) => `<td>○ ${days(c, "full", m)} · ● ${days(c, "new", m)}</td>`).join("")}</tr>`).join("\n");
  return `<p>${p.ns}</p>\n<table class="cal-table">${head}\n${rows}</table>\n<table class="cal-table"><tr><th>${p.months}</th><th>${p.vn}</th><th>${p.others}</th></tr>\n${moons}</table>\n<p>○ ${p.full} · ● ${p.dark}</p>`;
}
const HREF = { vi: "vi", en: "en", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" };
const url = (p) => `https://dhammaware.org/${p.dir}/`;
function page(p) {
  return `<!DOCTYPE html>
<!--
 SPDX-FileCopyrightText: 2027 Devamanussānaṃ
 SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 Tệp sinh bởi tools/build_calendar.mjs, không sửa tay.
-->
<html lang="${p.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DhammaCalendar · ${p.label}</title>
<meta name="description" content="${p.desc}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${url(p)}">
${PAGES.map((x) => `<link rel="alternate" hreflang="${HREF[x.key]}" href="${url(x)}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${url(PAGES[0])}">
<meta property="og:type" content="website">
<meta property="og:title" content="DhammaCalendar · ${p.label}">
<meta property="og:description" content="${p.desc}">
<meta property="og:url" content="${url(p)}">
<meta name="theme-color" content="#4B1E3F">
<link rel="icon" href="/favicon.ico?v=2" sizes="48x48">
<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml">
<script src="/assets/calendar/calendar.js?v=${JS}"></script>
<link rel="stylesheet" href="/assets/site.css?v=20261231b">
<link rel="stylesheet" href="/assets/calendar/calendar.css?v=${CSS}">
</head>
<body>
<main class="cal-page">
  <div class="cal-top">
    <div class="cal-lead">
    <a class="cal-home" href="${p.home}" aria-label="${p.homeLabel}" title="${p.homeLabel}"><img src="/favicon.svg?v=2" width="20" height="20" alt=""></a>
    <h1 class="cal-brand">
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M11 3a9 9 0 1 0 10 10.5A7.5 7.5 0 0 1 11 3z"/><circle cx="18" cy="6" r="3"/></svg>
      <span>Dhamma<b>Calendar</b></span>
    </h1>
    </div>
    <div id="cal-pick"></div>
    <div class="cal-tools">
      <button type="button" id="cal-print" hidden></button>
      <button type="button" id="cal-settings" hidden></button>
      <button type="button" id="cal-about" hidden></button>
    </div>
  </div>
  <div id="cal"></div>
  <noscript><div class="cal-fallback">
${fallback(p)}
<p>${PAGES.filter((x) => x !== p).map((x) => `<a href="/${x.dir}/" lang="${HREF[x.key]}">${x.label}</a>`).join(" · ")}</p>
  </div></noscript>
  <p class="cal-foot"><a href="${p.home}">DhammaWare</a> · ${p.foot}</p>
</main>
<dialog class="cal-dialog" id="cal-dialog"></dialog>
<script src="/assets/calendar/vassa.js?v=20270101a" defer></script>
<script src="/assets/calendar/moon.js?v=20270101a" defer></script>
<script src="/assets/calendar/vn-lunar.js?v=20270101a" defer></script>
</body>
</html>
`;
}
let stale = 0;
for (const p of PAGES) {
  const path = new URL(p.dir + "/index.html", root), html = page(p);
  if (readFileSync(path, "utf8") === html) continue;
  if (process.argv.includes("--check")) { console.error(p.dir + "/index.html đã cũ: chạy node tools/build_calendar.mjs"); stale = 1; }
  else writeFileSync(path, html);
}
process.exitCode = stale;
