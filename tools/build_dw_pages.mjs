// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
//
// Trang tĩnh có đường dẫn thật cho Hỏi đáp và Giới thiệu (Sư duyệt 01/12/2026: "Mở link công khai"),
// và hai khối tự sinh trong sitemap.xml: "dw" (hai trang này) và "dpt" (các trang đọc /dpt/).
//
// Chữ lấy thẳng từ T.vi / T.en của app.js (một nguồn, không gõ lại): sửa Hỏi đáp hay Giới thiệu thì sửa app.js
// rồi chạy lại công cụ này. Dùng: node tools/build_dw_pages.mjs [gốc kho]
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.argv[2] || ".");
const SITE = "https://dhammaware.org";
const TODAY = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // ngày theo giờ Việt Nam

// ---------- đọc T từ app.js ----------
const app = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");
const a = app.indexOf("\nconst T = {"), b = app.indexOf("\n};\n", a);
if (a < 0 || b < 0) throw new Error("Không tìm thấy khối const T trong app.js");
const T = new Function(app.slice(a, b + 3) + "\nreturn T;")();

// Hỏi đáp tự cập nhật theo dữ liệu (Sư dặn 01/12/2026: "Phải làm tự động"). Số liệu kho kinh (dpt/stats.json do tools/build_dpt_stats.py đếm) điền vào {dptNow}, {dptDone} của Hỏi đáp.
const STATS = JSON.parse(fs.readFileSync(path.join(ROOT, "dpt", "stats.json"), "utf8"));
// Mục từ DhammaSadda đã đăng (sadda/words.json do tools/build_sadda.py sinh) điền vào {saddaNow}.
const WORDS = JSON.parse(fs.readFileSync(path.join(ROOT, "sadda", "words.json"), "utf8"));
const fillDpt = (s, l) => s.replace("{dptNow}", T[l].dptNow(STATS)).replace("{dptDone}", T[l].dptDone(STATS))
  .replace("{saddaNow}", T[l].saddaNow(WORDS));
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const text = s => String(s).replace(/<[^>]+>/g, "").replace(/&amp;/g, "&");

// Trang tĩnh, liên kết "#…" trong câu trả lời trỏ về trang chủ; liên kết tới trang tĩnh đổi sang đường dẫn thật.
const PATHS = {
  vi: { faq: "/hoi-dap/", about: "/gioi-thieu/", home: "/" },
  en: { faq: "/en/faq/", about: "/en/about/", home: "/?lang=en" },
};
const fixLinks = (html, l) => html.replace(/href="#([a-z0-9-]+)"/g, (_, h) =>
  h === "hoi-dap" ? `href="${PATHS[l].faq}"` : h === "gioi-thieu" ? `href="${PATHS[l].about}"`
    : `href="${l === "en" ? "/?lang=en" : "/"}#${h}"`);

const L = {
  vi: { home: "Trang chủ", other: "Bản tiếng Anh", otherLang: "en", crumb: "Vị trí hiện tại", locale: "vi_VN",
    policy: "Chính sách & Điều khoản", mail: "Mọi đóng góp, chỉ dẫn xin gửi email về",
    marks: "DhammaWare™, DhammaPāṭha™, DhammaSadda™ và DhammaKey™ thuộc về DhammaWare. Copyright © 2026 Ujudhammo." },
  en: { home: "Home", other: "Bản tiếng Việt", otherLang: "vi", crumb: "Breadcrumb", locale: "en_GB",
    policy: "Privacy & Terms", mail: "Feedback and suggestions are welcome at",
    marks: "DhammaWare™, DhammaPāṭha™, DhammaSadda™ and DhammaKey™ belong to DhammaWare. Copyright © 2026 Ujudhammo." },
};

function page({ l, key, title, h1, desc, body, ld }) {
  const t = L[l], me = PATHS[l][key], other = PATHS[t.otherLang][key], url = SITE + me;
  const crumbs = [{ name: "DhammaWare", item: SITE + PATHS[l].home }, { name: h1, item: url }];
  const graph = [{ "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })) }, ...ld];
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<!--
 SPDX-FileCopyrightText: 2026 Ujudhammo
 SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 Trang do tools/build_dw_pages.mjs sinh từ T.${l} trong app.js; không sửa tay.
-->
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="vi" href="${SITE + PATHS.vi[key]}">
<link rel="alternate" hreflang="en" href="${SITE + PATHS.en[key]}">
<link rel="alternate" hreflang="x-default" href="${SITE + PATHS.vi[key]}">
<meta name="robots" content="index, follow">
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
<script src="/assets/skin.js?v=20261201a"></script>
<link rel="stylesheet" href="/assets/sadda.css?v=20261201a">
<link rel="stylesheet" href="/assets/dw-page.css?v=20261201a">
<script type="application/ld+json">${json}</script>
</head>
<body>
<header class="top"><div class="wrap">
<a class="homebtn" href="${PATHS[l].home}"><span aria-hidden="true">←</span> ${esc(t.home)}</a>
<a href="${PATHS[l].home}" aria-label="DhammaWare"><img class="only-light" src="/assets/dhammaware-wordmark.svg" alt="DhammaWare"><img class="only-dark" src="/assets/dhammaware-wordmark-dark.svg" alt="DhammaWare"></a>
<nav class="crumb" aria-label="${t.crumb}"><a href="${PATHS[l].home}">DhammaWare</a><span>›</span>${esc(h1)}</nav>
<a class="lang" href="${other}" hreflang="${t.otherLang}" lang="${t.otherLang}">${esc(t.other)}</a>
</div></header>
<main><div class="wrap"><article class="dwp">
${body}
</article></div></main>
<footer class="foot"><div class="wrap">
<p><a href="${PATHS[l].home}">DhammaWare</a><span class="sep">•</span><a href="${PATHS[l].about}">${esc(T[l].nav.about)}</a><span class="sep">•</span><a href="${PATHS[l].faq}">${esc(T[l].nav.faq)}</a><span class="sep">•</span><a href="${l === "en" ? "/?lang=en" : "/"}#bao-mat">${esc(t.policy)}</a></p>
<p>${esc(t.mail)} <a href="mailto:feedback@dhammaware.org">feedback@dhammaware.org</a>.</p>
<p>${esc(t.marks)}</p>
</div></footer>
</body>
</html>
`;
}

function faqPage(l) {
  const t = T[l];
  const body = `<h1>${esc(t.dwFaqT)}</h1>
<p class="lead">${esc(t.dwFaqLead)}</p>
${t.dwFaq.map(([h, qs]) => `<h2>${esc(h)}</h2>
<div class="faq">${qs.map(([q, ans]) => `<details><summary>${esc(q)}</summary><div class="ans"><p>${fixLinks(fillDpt(ans, l), l)}</p></div></details>`).join("\n")}</div>`).join("\n")}`;
  const ld = [{ "@type": "FAQPage", inLanguage: l, mainEntity: t.dwFaq.flatMap(([, qs]) => qs.map(([q, ans]) =>
    ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: text(fillDpt(ans, l)) } }))) }];
  return page({ l, key: "faq", title: `${t.dwFaqT} · DhammaWare`, h1: t.dwFaqT, desc: t.dwFaqLead, body, ld });
}

function aboutPage(l) {
  const t = T[l], p = t.pt;
  const sec = p.about.map(([h, txt]) => `<h2>${esc(h)}</h2>\n` + (txt ? `<p>${esc(txt)}</p>`
    : p.members.map(([n, d]) => `<h3>${esc(n)}</h3>\n<p>${esc(d)}</p>`).join("\n"))).join("\n");
  const body = `<h1>${esc(t.nav.about)}</h1>
<p class="lead">${esc(p.lead)}</p>
${sec}
<p class="next"><a href="${PATHS[l].faq}">${esc(t.dwFaqNav)} ›</a></p>`;
  const ld = [{ "@type": "AboutPage", inLanguage: l, name: `${t.nav.about} · DhammaWare`, url: SITE + PATHS[l].about }];
  return page({ l, key: "about", title: `${t.nav.about} · DhammaWare`, h1: t.nav.about, desc: p.lead, body, ld });
}

function write(rel, s) {
  const f = path.join(ROOT, rel, "index.html");
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const old = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "";
  if (old !== s) { fs.writeFileSync(f, s); console.log("ghi", rel); }
  return old !== s;
}

const changed = {};
for (const l of ["vi", "en"]) {
  changed[PATHS[l].faq] = write(PATHS[l].faq, faqPage(l));
  changed[PATHS[l].about] = write(PATHS[l].about, aboutPage(l));
}

// ---------- sitemap.xml: khối dw và dpt (giữ lastmod cũ nếu trang không đổi) ----------
const smFile = path.join(ROOT, "sitemap.xml");
let sm = fs.readFileSync(smFile, "utf8");
const oldLast = Object.fromEntries([...sm.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map(m => [m[1], m[2]]));
const lm = (u, isNew) => (isNew || !oldLast[u]) ? TODAY : oldLast[u];

const dwUrls = ["faq", "about"].flatMap(k => ["vi", "en"].map(l => {
  const u = SITE + PATHS[l][k];
  return `  <url>
    <loc>${u}</loc>
    <lastmod>${lm(u, changed[PATHS[l][k]])}</lastmod>
    <xhtml:link rel="alternate" hreflang="vi" href="${SITE + PATHS.vi[k]}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE + PATHS.en[k]}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE + PATHS.vi[k]}"/>
  </url>`;
}));

// Trang đọc DhammaPāṭha: mọi /dpt/<…>/index.html đã mở cho máy tìm kiếm (không có noindex), trừ trang tình nguyện viên.
const dptDir = path.join(ROOT, "dpt");
const dptUrls = [];
const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
  const f = path.join(d, e.name);
  if (e.isDirectory()) walk(f);
  else if (e.name === "index.html") {
    const rel = "/" + path.relative(ROOT, d).split(path.sep).join("/") + "/";
    if (rel.startsWith("/dpt/tinh-nguyen/") || fs.readFileSync(f, "utf8").includes("noindex")) continue;
    dptUrls.push(rel);
  } } };
if (fs.existsSync(dptDir)) walk(dptDir);
const nat = (x, y) => x.localeCompare(y, "en", { numeric: true });
dptUrls.sort(nat);
const dptXml = dptUrls.map(r => `  <url>
    <loc>${SITE + r}</loc>
    <lastmod>${oldLast[SITE + r] || TODAY}</lastmod>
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
console.log("sitemap:", dwUrls.length, "trang chung,", dptUrls.length, "trang DhammaPāṭha");
