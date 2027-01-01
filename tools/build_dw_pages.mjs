// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
//
// Trang tĩnh có đường dẫn thật cho Hỏi đáp, Giới thiệu và Sampajañña (Sư duyệt 01/12/2026: "Mở link công khai"; trang Sampajañña 09/12/2026),
// và hai khối tự sinh trong sitemap.xml: "dw" (hai trang này) và "dpt" (các trang đọc /dpt/).
//
// Chữ lấy thẳng từ T.vi / T.en của app.js (một nguồn, không gõ lại): sửa Hỏi đáp hay Giới thiệu thì sửa app.js
// rồi chạy lại công cụ này. Dùng: node tools/build_dw_pages.mjs [gốc kho]
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.resolve(process.argv[2] || ".");
const SITE = "https://dhammaware.org";
const TODAY = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // ngày theo giờ Việt Nam

// ---------- đọc T từ app.js ----------
const app = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");
const a = app.indexOf("\nconst T = {"), b = app.indexOf("\n};\n", a);
if (a < 0 || b < 0) throw new Error("Không tìm thấy khối const T trong app.js");
const T = new Function(app.slice(a, b + 3) + "\nreturn T;")();

// Tiếng Hoa: chữ ở assets/i18n/<mã>.json, khoá thiếu lấy từ tiếng Anh. Ngôn ngữ chưa mở (live: false) thì trang mang noindex.
const LANGUAGES = JSON.parse(fs.readFileSync(path.join(ROOT, "assets", "i18n", "languages.json"), "utf8")).languages;
const ZH = LANGUAGES.filter(x => x.code.startsWith("zh-"));
const ZH_TEXT = Object.fromEntries(ZH.map(z => [z.code, JSON.parse(fs.readFileSync(path.join(ROOT, "assets", "i18n", z.code + ".json"), "utf8"))]));
const mergeText = (base, over) => over === undefined ? base
  : !base || typeof base !== "object" || Array.isArray(base) || typeof over !== "object" ? over
  : Object.fromEntries([...new Set([...Object.keys(base), ...Object.keys(over)])].map(k => [k, mergeText(base[k], over[k])]));

// Hỏi đáp tự cập nhật theo dữ liệu (Sư dặn 01/12/2026: "Phải làm tự động"). Số liệu kho kinh (dpt/stats.json do tools/build_dpt_stats.py đếm) điền vào {dptNow}, {dptDone} của Hỏi đáp.
const STATS = JSON.parse(fs.readFileSync(path.join(ROOT, "dpt", "stats.json"), "utf8"));
// Mục từ DhammaSadda đã đăng (sadda/words.json do tools/build_sadda.py sinh) điền vào {saddaNow}.
const WORDS = JSON.parse(fs.readFileSync(path.join(ROOT, "sadda", "words.json"), "utf8"));
// Trạng thái DhammaKey trên trang Giới thiệu đọc dhammakeyBuilds, macPaused của config.js (do publish_website.py ghi), không gõ tay.
const SITECFG = (() => { const w = {}; new Function("window", fs.readFileSync(path.join(ROOT, "config.js"), "utf8"))(w); return w.SITE || {}; })();
function dkStatus(l) {
  const b = SITECFG.dhammakeyBuilds || {}, ab = T[l].ab;
  const plat = [["Windows", k => k === "dhammakey" || k.startsWith("dhammakey-win")], ["macOS", k => k.startsWith("dhammakey-mac") && !SITECFG.macPaused], ["Linux", k => k.startsWith("dhammakey-linux")]];
  const ok = [], beta = [];
  for (const [n, f] of plat) { const ks = Object.keys(b).filter(f); if (!ks.length) continue; (ks.some(k => !b[k].beta) ? ok : beta).push(n); }
  return [...(ok.length ? [["ok", ok.join(ab.and)]] : []), ...(beta.length ? [["beta", `${beta.join(ab.and)} (${ab.beta})`]] : [])];
}
// Gõ tiếng Hoa (Beta) chỉ được nhắc ở Hỏi đáp khi bản Windows đã đăng có nó (sau 0.4.1.23, như HAN_FIRST của app.js).
const hanOut = () => String((SITECFG.dhammakey || {}).version || "").localeCompare("0.4.1.24", "en", { numeric: true }) >= 0;
const HAN = app.slice(app.indexOf("/* han:begin */"), app.indexOf("/* han:end */"));
const hanText = new Function(HAN + "\nreturn hanText;")();
// Trang tĩnh và thẻ mô tả: thêm tiếng Hoa vào câu giới thiệu DhammaKey; trong HTML dấu & viết &amp; (trừ JSON-LD)
const hanHtml = (html, l) => !hanOut() ? html : html.split(/(<script[\s\S]*?<\/script>)/)
  .map(p => p.startsWith("<script") ? hanText(p, l) : hanText(p, l).split("Traditional & Simplified").join("Traditional &amp; Simplified")).join("");
const hanNow = l => hanOut() ? (ZH_TEXT[l] ? ZH_TEXT[l].page.hanNow : l === "vi" ? " Tiếng Hoa gõ bằng pinyin." : " Chinese is typed with pinyin.") : "";
for (const z of ZH) {
  const data = ZH_TEXT[z.code];
  T[z.code] = mergeText(T.en, hanOut() && data.gated && data.gated.hanOut ? mergeText(data, data.gated.hanOut) : data);
}
const fillDpt = (s, l) => s.replace("{dptNow}", T[l].dptNow(STATS))
  .replace("{saddaNow}", T[l].saddaNow(WORDS))
  .replace("{hanNow}", hanNow(l));
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const text = s => String(s).replace(/<[^>]+>/g, "").replace(/&amp;/g, "&");

// Trang tĩnh, liên kết "#…" trong câu trả lời trỏ về trang chủ; liên kết tới trang tĩnh đổi sang đường dẫn thật.
const PATHS = {
  vi: { faq: "/faq/", about: "/about/", sampajanna: "/sampajanna/", home: "/" },
  en: { faq: "/en/faq/", about: "/en/about/", sampajanna: "/en/sampajanna/", home: "/?lang=en" },
};
for (const z of ZH) PATHS[z.code] = { faq: `/${z.code}/faq/`, about: `/${z.code}/about/`, sampajanna: `/${z.code}/sampajanna/`, home: `/${z.code}/` };
// Câu có số liệu của trang Hoa: mẫu chữ trong assets/i18n/<mã>.json (khoá page), số lấy từ cùng dữ liệu như vi, en
for (const z of ZH) {
  const m = ZH_TEXT[z.code].page;
  T[z.code].dptNow = st => m.dptNow.replace("{total}", st.total.toLocaleString("en"))
    .replace("{groups}", st.groups.map(g => `${g.en} ${g.n.toLocaleString("en")}`).join("、"));
  T[z.code].saddaNow = w => m.saddaNow.replace("{n}", w.length).replace("{list}", w.map(x => x.lemma).join("、"));
}
const fixLinks = (html, l) => html.replace(/href="#([a-z0-9-]+)"/g, (_, h) =>
  h === "faq" ? `href="${PATHS[l].faq}"` : h === "about" ? `href="${PATHS[l].about}"`
    : `href="${PATHS[l].home}#${h}"`);

const L = {
  vi: { home: "Trang chủ", other: "Bản tiếng Anh", otherLang: "en", crumb: "Vị trí hiện tại", locale: "vi_VN",
    policy: "Bảo mật & Bản quyền", mail: "Mọi đóng góp, chỉ dẫn xin gửi email về",
    marks: "© 2026 Devamanussānaṃ" },
  en: { home: "Home", other: "Bản tiếng Việt", otherLang: "vi", crumb: "Breadcrumb", locale: "en_GB",
    policy: "Privacy & Copyright", mail: "Feedback and suggestions are welcome at",
    marks: "© 2026 Devamanussānaṃ" },
};

for (const z of ZH) L[z.code] = { ...ZH_TEXT[z.code].page, locale: z.code === "zh-hant" ? "zh_TW" : "zh_CN" };

// Cặp VI | EN ở đầu trang (lang-menu.js đọc địa chỉ từ đây). Trang tiếng Hoa có thêm chính nó; bản Hoa đã mở thì liên kết nằm ẩn.
function langPair(l, key) {
  const item = (code, hreflang, badge) => code === l ? `<span class="lp-cur" aria-current="true" lang="${hreflang}">${badge}</span>`
    : `<a class="lang" href="${PATHS[code][key]}" hreflang="${hreflang}" lang="${hreflang}"${code.startsWith("zh-") ? " hidden" : ""}>${badge}</a>`;
  return item("vi", "vi", "VI") + item("en", "en", "EN") + LANGUAGES.filter(x => x.code.startsWith("zh-") && (x.code === l || (x.live && PATHS[x.code][key].startsWith(`/${x.code}/`))))
    .map(x => item(x.code, x.hreflang, x.badge)).join("");
}

// hreflang: vi, en, x-default và các bản Hoa đã mở; bản Hoa chưa mở thì không khai hreflang (trang noindex)
function alternates(l, key) {
  if (ZH.some(z => z.code === l && !z.live)) return "";
  const list = [["vi", PATHS.vi[key]], ["en", PATHS.en[key]], ["x-default", PATHS.vi[key]],
    ...ZH.filter(z => z.live && PATHS[z.code][key].startsWith(`/${z.code}/`)).map(z => [z.hreflang, PATHS[z.code][key]])];
  return list.map(([h, u]) => `<link rel="alternate" hreflang="${h}" href="${SITE + u}">`).join("\n");
}

function page({ l, key, title, h1, desc, body, ld }) {
  const t = L[l], me = PATHS[l][key], url = SITE + me;
  const zh = ZH.find(x => x.code === l), htmlLang = zh ? zh.hreflang : l;
  const searchLabel = zh ? t.search : l === "en" ? "Search" : "Tìm kiếm";
  const crumbs = [{ name: "DhammaWare", item: SITE + PATHS[l].home }, { name: h1, item: url }];
  const graph = [{ "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })) }, ...ld];
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<!--
 SPDX-FileCopyrightText: 2026 Devamanussānaṃ
 SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 Trang do tools/build_dw_pages.mjs sinh từ T.${l} trong app.js; không sửa tay.
-->
<html lang="${htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
${alternates(l, key)}
<meta name="robots" content="${zh && !zh.live ? "noindex, nofollow" : "index, follow"}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="DhammaWare">
<meta property="og:locale" content="${t.locale}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og-image.png">
<meta name="theme-color" content="#4B1E3F">
<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml">
<link rel="icon" href="/favicon.ico?v=2" sizes="48x48">
<script src="/assets/skin.js?v=20261230a"></script>
<link rel="stylesheet" href="/assets/sadda.css?v=20261229a">
<link rel="stylesheet" href="/assets/dw-page.css?v=20261224a">
<link rel="stylesheet" href="/assets/lang-menu.css?v=20261230k">
<script src="/assets/lang-menu.js?v=20261230j" defer></script>
<script src="/assets/dw-page.js?v=20261212b" defer></script>
<script src="/assets/dw-search.js?v=20261230a" defer></script>
<noscript><style>.dws-btn{display:none}</style></noscript>
<script type="application/ld+json">${json}</script>
</head>
<body class="dwpage">
<header class="top"><div class="wrap">
<a class="homebtn ic" href="${PATHS[l].home}" aria-label="${esc(t.home)}" title="${esc(t.home)}"><svg class="hi" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg></a>
${key === "sampajanna" ? `<a href="${PATHS[l].sampajanna}" aria-label="Sampajañña"><img class="only-light" src="/assets/sampajanna-wordmark.svg" alt="Sampajañña"><img class="only-dark" src="/assets/sampajanna-wordmark-dark.svg" alt="Sampajañña"></a>` : `<a href="${PATHS[l].home}" aria-label="DhammaWare"><img class="only-light" src="/assets/dhammaware-wordmark.svg" alt="DhammaWare"><img class="only-dark" src="/assets/dhammaware-wordmark-dark.svg" alt="DhammaWare"></a>`}
<nav class="crumb" aria-label="${t.crumb}"><a href="${PATHS[l].home}">DhammaWare</a><span>›</span>${esc(h1)}</nav>
<button type="button" class="lang dws-btn" data-dw-search aria-label="${searchLabel}" title="${searchLabel} ( / )"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg> ${searchLabel}</button>
<span class="lang-pair" role="group">${langPair(l, key)}</span>
</div></header>
<main class="dwp">
${body}
</main>
<footer class="foot"><div class="wrap">
<p><a href="${PATHS[l].home}">DhammaWare</a><span class="sep">•</span><a href="${PATHS[l].about}">${esc(T[l].nav.about)}</a><span class="sep">•</span><a href="${PATHS[l].faq}">${esc(T[l].nav.faq)}</a><span class="sep">•</span><a href="${PATHS[l].home}#privacy">${esc(t.policy)}</a></p>
<p>${esc(t.mail)} <a href="mailto:feedback@dhammaware.org">feedback@dhammaware.org</a>.</p>
<p>${esc(t.marks)}</p>
</div></footer>
</body>
</html>
`;
}

// Mã neo cho từng câu hỏi (ASCII, không dấu), để gửi liên kết tới đúng câu; trùng thì thêm số.
const slugOf = (q, seen) => {
  let b = q.toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).replace(/-$/, "");
  let s = b, i = 2; while (seen.has(s)) s = `${b}-${i++}`; seen.add(s); return s;
};
const ICON_SEARCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
const FAQ_ICON = {
'wheel':'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 4v6M12 14v6M4 12h6M14 12h6M6.3 6.3l4.2 4.2M13.5 13.5l4.2 4.2M17.7 6.3l-4.2 4.2M10.5 13.5l-4.2 4.2"/>',
'gift':'<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9c-1.5-4-5.5-4-5.5-1.5S9 9 12 9zM12 9c1.5-4 5.5-4 5.5-1.5S15 9 12 9z"/>',
'scale':'<path d="M12 4v16M7 20h10M5 8h14M5 8l-2.5 6a3 3 0 0 0 5 0zM19 8l-2.5 6a3 3 0 0 0 5 0z"/>',
'sprout':'<path d="M12 21v-9M12 12c0-4 3-6 7-6 0 4-2.5 6-7 6zM12 15c0-3-2.2-5-6-5 0 3.5 2.2 5 6 5z"/>',
'shield':'<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
'chat':'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
'login':'<path d="M14 4h5v16h-5M3 12h11M10 8l4 4-4 4"/>',
'book':'<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13"/>',
'lens':'<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M8 12.5l2.5-5 2.5 5M8.9 11h3.2"/>',
'gear':'<circle cx="12" cy="12" r="3"/><path d="M10.3 3h3.4l.5 2.4 1.7.7 2.1-1.3 2.4 2.4-1.3 2.1.7 1.7 2.4.5v3.4l-2.4.5-.7 1.7 1.3 2.1-2.4 2.4-2.1-1.3-1.7.7-.5 2.4h-3.4l-.5-2.4-1.7-.7-2.1 1.3-2.4-2.4 1.3-2.1-.7-1.7-2.4-.5v-3.4l2.4-.5.7-1.7-1.3-2.1 2.4-2.4 2.1 1.3 1.7-.7z"/>',
'lotus':'<path d="M12 5c2 2.5 2.5 6 0 10-2.5-4-2-7.5 0-10zM4 9c3 0 6 2 8 6-3.5 1-7-.5-8-6zM20 9c-3 0-6 2-8 6 3.5 1 7-.5 8-6zM6 19h12"/>',
'person':'<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>',
'people':'<circle cx="9" cy="8.5" r="3"/><path d="M3 19c0-3.5 2.7-5.5 6-5.5s6 2 6 5.5"/><circle cx="17" cy="9" r="2.4"/><path d="M17 14c2.5 0 4 1.7 4 4.5"/>',
'code':'<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
'link':'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
'calendar':'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M9 14h6"/>',
'steps':'<path d="M4 20h5v-5h5v-5h6M4 20V4"/>',
'keyboard':'<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/>',
'gauge':'<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/><path d="M4 17h2M18 17h2"/>',
'eyeoff':'<path d="M3 3l18 18M10.6 6.2A9 9 0 0 1 12 6c5 0 8.5 4.5 9.5 6a14 14 0 0 1-2.9 3.3M6.6 7.8C4.7 9.2 3.4 11 2.5 12c1 1.5 4.5 6 9.5 6 1.5 0 2.8-.4 4-1M9.9 10a3 3 0 0 0 4 4"/>',
'download':'<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/>',
'doc':'<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
'mail':'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
'globe':'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
};
// Symbol theo thứ tự câu hỏi (Sư duyệt mẫu 06/12/2026); câu thêm sau này dùng "chat" cho tới khi gán symbol ở đây.
const FAQ_ORDER = ["wheel", "gift", "scale", "sprout", "shield", "chat", "login", "book", "lens", "gear", "lotus", "person", "people", "code", "link", "calendar", "steps", "keyboard", "eyeoff", "download", "doc", "mail", "globe"];
const faqIcon = n => { const p = FAQ_ICON[FAQ_ORDER[n]] || FAQ_ICON.chat;
  return `<span class="qi" aria-hidden="true"><svg viewBox="0 0 24 24">${p}</svg></span>`; };

function faqPage(l) {
  const t = T[l], u = t.dwUi, seen = new Set();
  let qn = 0;
  const total = t.dwFaq.reduce((n, [, qs]) => n + qs.length, 0);
  const secId = i => `chu-de-${i + 1}`;
  const side = t.dwFaq.map(([h, qs], i) => `<a href="#${secId(i)}"${i ? "" : ' class="on"'}>${esc(h.split(/ \(|（/)[0])} <small>${qs.length}</small></a>`).join("");
  const secs = t.dwFaq.map(([h, qs], i) => `<section class="sec" id="${secId(i)}">
<h2>${esc(h)} <small>${qs.length} ${esc(u.qs)}</small></h2>
<div class="box">
${qs.map(([q, ans], j) => { const id = slugOf(T[ZH_TEXT[l] ? "en" : l].dwFaq[i][1][j][0], seen); /* trang Hoa dùng chung mã neo với bản Anh */ return `<details id="${id}"><summary>${faqIcon(qn++)}<span class="q">${esc(q)}</span><a class="anc" href="#${id}" title="${esc(u.link)}" aria-label="${esc(u.link)}">#</a></summary><div class="ans"><p>${fixLinks(fillDpt(ans, l), l)}</p></div></details>`; }).join("\n")}
</div>
</section>`).join("\n");
  const body = `<section class="hero"><div class="wrap">
<h1>${esc(t.dwFaqT)}</h1>
<p class="lead">${esc(t.dwFaqLead)}</p>
<div class="search" hidden>${ICON_SEARCH}<input id="dwq" type="search" placeholder="${esc(u.find)}" aria-label="${esc(u.find)}" autocomplete="off"></div>
<p class="meta">${esc(typeof u.count === "function" ? u.count(total, t.dwFaq.length) : u.count.replace("{q}", total).replace("{s}", t.dwFaq.length))}</p>
</div></section>
<div class="wrap body">
<nav class="side" aria-label="${esc(u.topics)}"><h2>${esc(u.topics)}</h2>${side}</nav>
<div class="main">
${secs}
<p class="empty" id="dwempty" hidden>${esc(u.none)}</p>
<aside class="help"><div><b>${esc(u.helpT)}</b><p>${esc(u.helpP)}</p></div><div class="btns"><a class="btn" href="mailto:feedback@dhammaware.org">feedback@dhammaware.org</a><a class="btn" href="mailto:contact@dhammaware.org">contact@dhammaware.org</a></div></aside>
</div>
</div>`;
  const ld = [{ "@type": "FAQPage", inLanguage: l, mainEntity: t.dwFaq.flatMap(([, qs]) => qs.map(([q, ans]) =>
    ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: text(fillDpt(ans, l)) } }))) }];
  return page({ l, key: "faq", title: `${t.dwFaqT} · DhammaWare`, h1: t.dwFaqT, desc: t.dwFaqLead, body, ld });
}

// Symbol nét mảnh cho các mục trang Giới thiệu (Sư dặn 06/12/2026), dùng chung bộ FAQ_ICON
// Logo thật của từng ứng dụng (bản chữ không khẩu hiệu; có bản sáng và tối), tên làm chữ thay thế
const APP_LOGO = { "DhammaPāṭha": ["dhammapatha-wordmark-static", "dhammapatha-wordmark-dark-static"], "DhammaSadda": ["dhammasadda-wordmark-static", "dhammasadda-wordmark-dark-static"], "DhammaKey": ["dhammakey-wordmark", "dhammakey-wordmark-dark"], "Sampajañña": ["sampajanna-wordmark", "sampajanna-wordmark-dark"] };
const appLogo = n => `<img class="alogo only-light" src="/assets/${APP_LOGO[n][0]}.svg" alt="${n}"><img class="alogo only-dark" src="/assets/${APP_LOGO[n][1]}.svg" alt="" aria-hidden="true">`;
const sy = n => `<svg class="sy" viewBox="0 0 24 24" aria-hidden="true">${FAQ_ICON[n]}</svg>`;
function aboutPage(l) {
  const t = T[l], a = t.ab, home = PATHS[l].home;
  const li = (c, s) => `<li><span class="dot ${c}" aria-hidden="true"></span>${esc(s)}</li>`;
  const apps = [
    ["DhammaPāṭha", a.dpt, "/dpt/", a.dpt.now.map(x => ["ok", typeof x === "function" ? x(STATS) : x.replace("{total}", STATS.total.toLocaleString("en"))])],
    ["DhammaSadda", a.sadda, l !== "vi" ? "/en/sadda/" : "/sadda/", a.sadda.now.map(x => ["ok", x])],
    ["DhammaKey", a.dk, `${home}#software`, dkStatus(l)],
    ["Sampajañña", a.sj, PATHS[l].sampajanna, a.sj.now.map(x => ["ok", x])],
  ];
  // Lộ trình: gom các mục "Đang phát triển" từ chính dữ liệu của từng ứng dụng, không gõ riêng
  const road = [["DhammaPāṭha", a.dpt.dev], ["DhammaSadda", a.sadda.dev], ["DhammaKey", a.dk.dev], ["Sampajañña", t.pt.sj.dev.map(x => x[2])]];
  const nextHref = [PATHS[l].faq, `${home}#privacy`, "mailto:contact@dhammaware.org"];
  const body = `<section class="hero"><div class="wrap">
<h1>${esc(a.h)}</h1>
<p class="lead">${esc(a.lead)}</p>
</div></section>
<div class="wrap ab">
<section id="apps"><h2>${sy("wheel")}${esc(a.appsH)}</h2><p class="sub">${esc(a.appsSub)}</p>
<div class="apps">
${apps.map(([n, x, href, now]) => `<article class="app"><header><h3>${appLogo(n)}</h3><p>${esc(x.d)}</p></header>
<div class="st"><h4>${esc(a.now)}</h4><ul>${now.map(([c, s]) => li(c, s)).join("")}</ul><h4>${esc(a.dev)}</h4><ul>${x.dev.map(s => li("dev", s)).join("")}</ul></div>
<footer><a class="btn" href="${href}">${esc(a.open)} ${n} →</a></footer></article>`).join("\n")}
</div></section>
<section id="cach-lam"><h2>${sy("steps")}${esc(a.prinH)}</h2><div class="prin">${a.prin.map(([b, p], i) => `<div><h3>${sy(["lens", "scale", "sprout"][i])}${esc(b)}</h3><p>${esc(p)}</p></div>`).join("")}</div></section>
<section id="giay-phep"><h2>${sy("doc")}${esc(a.freeH)}</h2><dl class="dl">${a.dl.map(([k, v], i) => `<dt>${sy(["gift", "download", "code", "doc"][i])}${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl></section>
<section id="roadmap"><h2>${sy("steps")}${esc(a.roadH)}</h2><p class="sub">${esc(a.roadSub)}</p><dl class="dl">${road.map(([n, items]) => `<dt>${esc(n)}</dt><dd>${items.map(esc).join("; ")}</dd>`).join("")}</dl></section>
<section><h2>${sy("link")}${esc(a.nextH)}</h2><div class="next">${a.next.map(([b, s], i) => `<a href="${nextHref[i]}"><b>${sy(["chat", "shield", "mail"][i])}${esc(b)} →</b><span>${esc(s)}</span></a>`).join("")}</div></section>
</div>`;
  const ld = [{ "@type": "AboutPage", inLanguage: l, name: `${t.nav.about} · DhammaWare`, url: SITE + PATHS[l].about }];
  return page({ l, key: "about", title: `${t.nav.about} · DhammaWare`, h1: t.nav.about, desc: a.lead, body, ld });
}


// Trang riêng của Sampajañña (Sư duyệt 09/12/2026): giới thiệu, tình trạng, bản tải kèm SHA-256, cách cài. Chữ lấy từ T.<lang>.pt.sj;
// bản tải lấy từ sampajannaBuilds của config.js (do tools/release/publish_installers.py của kho sampajanna-source ghi), không gõ tay.
function sampajannaPage(l) {
  const t = T[l], p = t.pt, sj = p.sj, ig = sj.ig, B = SITECFG.sampajannaBuilds || {};
  const sub = { "sampajanna-win-x64": "win", "sampajanna-win-arm64": "winarm", "sampajanna-mac-x64": "macx", "sampajanna-mac-arm64": "macarm" };
  const builds = Object.keys(sub).filter(k => B[k]).map(k => [k, B[k], p.platSub[sub[k]]]);
  const url = b => `${SITECFG.downloadBase || "/download/"}sampajanna/${b.version}/${b.file}`;
  const ol = a => `<ol class="pl">${a.map(x => `<li>${esc(x)}</li>`).join("")}</ol>`;
  const ul = a => `<ul class="pl">${a.map(x => `<li>${esc(x[2])}</li>`).join("")}</ul>`;
  const dl = builds.map(([, b, label]) => `<h3>${esc(label)} <small>${esc(p.betaL)}</small></h3>
<dl class="dl"><dt>${esc(t.fVersion)}</dt><dd>${esc(b.version)}</dd><dt>${esc(t.fDate)}</dt><dd>${esc(b.released || "")}</dd><dt>${esc(t.fFile)}</dt><dd>${esc(b.file)}</dd><dt>${esc(t.fSize)}</dt><dd>${esc(b.size || "")}</dd><dt>${esc(t.fSha)}</dt><dd class="sha">${esc(b.sha256)}</dd></dl>
<p><a class="btn" href="${esc(url(b))}">${esc(p.dlL)}</a></p>`).join("\n");
  const body = `<section class="hero"><div class="wrap">
<h1>Sampajañña</h1>
<p class="lead">${esc(sj.sub)}</p>
</div></section>
<div class="wrap ab">
<section id="gioi-thieu"><p>${esc(sj.p1)}</p></section>
<section id="vi-sao"><h2>${esc(sj.whyH)}</h2><dl class="dl">${sj.why.map(([x, y]) => `<dt lang="pi">${esc(x)}</dt><dd>${esc(y)}</dd>`).join("")}</dl><p>${esc(sj.whyEnd)}</p></section>
<section id="lam-duoc"><h2>${esc(sj.nowH)}</h2>${ul(sj.now)}<h2>${esc(sj.devH)}</h2>${ul(sj.dev)}</section>
<section id="tinh-trang"><h2>${esc(sj.statH)}</h2><p>${esc(sj.p2)}</p></section>
<section id="download"><h2>${esc(sj.dlH)}</h2><p>${esc(sj.dlNote)}</p>
${dl}
<p class="sub">${esc(sj.dlWinNote)}</p></section>
<section id="cai-dat"><h2>${esc(ig.h)}</h2><p>${esc(ig.intro)}</p>
<h3>${esc(ig.winT)}</h3>${ol(ig.win)}<p>${esc(ig.hash)}</p><pre class="cmd">${esc(ig.hashWin)}</pre>
<h3>${esc(ig.macT)}</h3>${ol(ig.mac)}<p>${esc(ig.hash)}</p><pre class="cmd">${esc(ig.hashMac)}</pre></section>
</div>`;
  const ld = [{ "@type": "SoftwareApplication", name: "Sampajañña", inLanguage: l, applicationCategory: "UtilitiesApplication",
    operatingSystem: "Windows, macOS", url: SITE + PATHS[l].sampajanna, description: sj.sub,
    ...(builds[0] ? { softwareVersion: builds[0][1].version } : {}), offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }];
  return page({ l, key: "sampajanna", title: "Sampajañña · DhammaWare", h1: "Sampajañña", desc: sj.sub, body, ld });
}

function write(rel, s) {
  const f = path.join(ROOT, rel, "index.html");
  if (!rel.startsWith("/zh-")) s = hanHtml(s, rel.replace(/^\//, "").startsWith("en/") ? "en" : "vi");
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const old = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "";
  if (old !== s) { fs.writeFileSync(f, s); console.log("ghi", rel); }
  return old !== s;
}

// Trang chủ làm tay: chỉ đổi câu giới thiệu DhammaKey trong thẻ mô tả và JSON-LD
{ const f = path.join(ROOT, "index.html"), old = fs.readFileSync(f, "utf8"), s = hanHtml(old, "vi");
  if (s !== old) { fs.writeFileSync(f, s); console.log("ghi index.html"); } }

const changed = {};
for (const l of ["vi", "en"]) {
  changed[PATHS[l].faq] = write(PATHS[l].faq, faqPage(l));
  changed[PATHS[l].about] = write(PATHS[l].about, aboutPage(l));
  changed[PATHS[l].sampajanna] = write(PATHS[l].sampajanna, sampajannaPage(l));
}

for (const z of ZH) {
  write(PATHS[z.code].faq, faqPage(z.code));
  write(PATHS[z.code].about, aboutPage(z.code));
  write(PATHS[z.code].sampajanna, sampajannaPage(z.code));
}

// ---------- sitemap.xml: khối dw và dpt (giữ lastmod cũ nếu trang không đổi) ----------
const smFile = path.join(ROOT, "sitemap.xml");
let sm = fs.readFileSync(smFile, "utf8");
const oldLast = Object.fromEntries([...sm.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map(m => [m[1], m[2]]));
const lm = (u, isNew) => (isNew || !oldLast[u]) ? TODAY : oldLast[u];

// lastmod theo nội dung thật (Sư giao TK2 22/12/2026, gói kỹ thuật SEO): trước đây trang /dpt/ giữ ngày cũ mãi dù chữ đã đổi.
// Mỗi trang ghi mã băm nội dung (đã bỏ số ?v= của tệp tĩnh, vì đổi số bản không phải đổi nội dung) ở data/sitemap-hash.json;
// mã băm đổi thì lastmod là hôm nay, không đổi thì giữ ngày cũ. Trang chưa có mã băm: ghi mã hiện tại, giữ ngày đang có.
const hashFile = path.join(ROOT, "data", "sitemap-hash.json");
const hashes = fs.existsSync(hashFile) ? JSON.parse(fs.readFileSync(hashFile, "utf8")) : {};
const hashOf = f => crypto.createHash("sha1").update(fs.readFileSync(f, "utf8").replace(/\?v=[\w.-]+/g, "")).digest("hex").slice(0, 12);
const seen = {};
function lastmodOf(rel, file) {
  const u = SITE + rel, h = hashOf(file);
  seen[rel] = h;
  if (!hashes[rel]) return oldLast[u] || TODAY;       // lần đầu thấy trang: giữ ngày cũ (nếu có)
  return hashes[rel].h === h ? hashes[rel].d : TODAY; // đổi nội dung: hôm nay
}
const dateOf = (rel, file) => {
  const d = lastmodOf(rel, file);
  hashes[rel] = { h: seen[rel], d };
  return d;
};

// Trang chủ: MỘT địa chỉ `/` (canonical của trang). `?lang=vi|en` chỉ đổi ngôn ngữ bằng JavaScript, cùng canonical, nên KHÔNG đưa vào sơ đồ trang
// và không dùng làm hreflang (hai địa chỉ ấy không phải trang riêng).
const rootUrl = `  <url>
    <loc>${SITE}/</loc>
    <lastmod>${dateOf("/", path.join(ROOT, "index.html"))}</lastmod>
  </url>`;

// Bản Hoa chỉ vào sơ đồ trang khi đã mở (live: true trong languages.json)
const liveZh = ZH.filter(z => z.live);
const zhHomes = liveZh.map(z => `  <url>
    <loc>${SITE}/${z.code}/</loc>
    <lastmod>${dateOf(`/${z.code}/`, path.join(ROOT, z.code, "index.html"))}</lastmod>
  </url>`);
const dwUrls = [rootUrl, ...zhHomes, ...["faq", "about", "sampajanna"].flatMap(k => ["vi", "en", ...liveZh.map(z => z.code)].map(l => {
  const u = SITE + PATHS[l][k];
  return `  <url>
    <loc>${u}</loc>
    <lastmod>${lm(u, changed[PATHS[l][k]])}</lastmod>
    <xhtml:link rel="alternate" hreflang="vi" href="${SITE + PATHS.vi[k]}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE + PATHS.en[k]}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE + PATHS.vi[k]}"/>${liveZh.map(z => `\n    <xhtml:link rel="alternate" hreflang="${z.hreflang}" href="${SITE + PATHS[z.code][k]}"/>`).join("")}
  </url>`;
}))];

// Trang Lịch (sinh bởi tools/build_calendar.mjs): bốn ngôn ngữ, hreflang hai chiều
const CALENDARS = [["vi", "/calendar/"], ["en", "/en/calendar/"], ["zh-Hant", "/zh-hant/calendar/"], ["zh-Hans", "/zh-hans/calendar/"]];
for (const [, rel] of CALENDARS) dwUrls.push(`  <url>
    <loc>${SITE + rel}</loc>
    <lastmod>${dateOf(rel, path.join(ROOT, rel.slice(1), "index.html"))}</lastmod>${CALENDARS.map(([h, r]) => `\n    <xhtml:link rel="alternate" hreflang="${h}" href="${SITE + r}"/>`).join("")}
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/calendar/"/>
  </url>`);

// Trang đọc DhammaPāṭha: mọi /dpt/<…>/index.html đã mở cho máy tìm kiếm (không có noindex), trừ trang người góp sức.
const dptDir = path.join(ROOT, "dpt");
const dptUrls = [];
const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
  const f = path.join(d, e.name);
  if (e.isDirectory()) walk(f);
  else if (e.name === "index.html") {
    const rel = "/" + path.relative(ROOT, d).split(path.sep).join("/") + "/";
    if (rel.startsWith("/dpt/contribute/") || fs.readFileSync(f, "utf8").includes("noindex")) continue;
    dptUrls.push(rel);
  } } };
if (fs.existsSync(dptDir)) walk(dptDir);
// Trang DhammaPāṭha bản ngôn ngữ khác
for (const p of ["en", "zh-hant", "zh-hans"]) if (fs.existsSync(path.join(ROOT, p, "dpt"))) walk(path.join(ROOT, p, "dpt"));
const nat = (x, y) => x.localeCompare(y, "en", { numeric: true });
dptUrls.sort(nat);
const dptXml = dptUrls.map(r => `  <url>
    <loc>${SITE + r}</loc>
    <lastmod>${dateOf(r, path.join(ROOT, r.slice(1), "index.html"))}</lastmod>
  </url>`);

function block(name, items, note) {
  const begin = `  <!-- ${name}:begin (${note}) -->`, end = `  <!-- ${name}:end -->`;
  const re = new RegExp(`  <!-- ${name}:begin[^\\n]*\\n[\\s\\S]*?  <!-- ${name}:end -->\\n`);
  const blk = [begin, ...items, end].join("\n") + "\n";
  sm = re.test(sm) ? sm.replace(re, blk) : sm.replace("</urlset>", blk + "</urlset>");
}
block("dw", dwUrls, "tools/build_dw_pages.mjs tự sinh, đừng sửa tay");
block("dpt", dptXml, "tools/build_dw_pages.mjs tự sinh từ các trang /dpt/, đừng sửa tay");
fs.writeFileSync(smFile, sm);
// Giữ mã băm của đúng các trang đang có trong sơ đồ (trang gỡ đi thì bỏ mục), thứ tự cố định để diff gọn.
const keep = Object.fromEntries(Object.keys(seen).sort(nat).map(k => [k, hashes[k]]));
fs.mkdirSync(path.dirname(hashFile), { recursive: true });
fs.writeFileSync(hashFile, JSON.stringify(keep, null, 0).replace(/\},/g, "},\n") + "\n");
console.log("sitemap:", dwUrls.length, "trang chung,", dptUrls.length, "trang DhammaPāṭha");
