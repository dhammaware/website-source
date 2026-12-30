// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
//
// Dựng chỉ mục tìm kiếm cho toàn website (Sư giao 06/12/2026): tệp tĩnh trong /search/, không máy chủ, không AI, không tốn phí.
//  - search/site.json: Hỏi đáp, Giới thiệu, Chính sách, hướng dẫn, mục từ DhammaSadda đã đăng, các trang chính (Việt và Anh).
//  - search/kinh-<bộ>.json: toàn văn các trang kinh (Pāli và Việt), mỗi bộ một tệp, chỉ tải khi người dùng tìm.
// CHỈ ĐỌC các trang kinh, không sửa trang nào (Sư dặn 06/12/2026: kinh bất khả xâm phạm).
// Chữ giữ nguyên dạng NFC có dấu; phía trình duyệt bỏ dấu từng chữ một nên vị trí khớp không lệch.
// Dùng: node tools/build_search.mjs [gốc kho]
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.argv[2] || ".");
const OUT = path.join(ROOT, "search");
fs.mkdirSync(OUT, { recursive: true });
const rd = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const dec = s => s.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, "&");
const txt = s => dec(s.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim().normalize("NFC");
const write = (f, o) => { const s = JSON.stringify(o); fs.writeFileSync(path.join(OUT, f), s); return s.length; };

// ---------- trang chung ----------
const site = [];
const add = (l, kind, title, body, url, extra = "") => { if (title && url) site.push({ l, k: kind, t: title, b: (body || "").slice(0, 1800), u: url, x: extra }); };

// Hỏi đáp và Giới thiệu: đọc từ trang tĩnh đã sinh (cùng một nguồn với trang người đọc thấy)
for (const [l, f, u] of [["vi", "faq/index.html", "/faq/"], ["en", "en/faq/index.html", "/en/faq/"]]) {
  const s = rd(f);
  for (const m of s.matchAll(/<details id="([^"]+)"><summary>[\s\S]*?<span class="q">([\s\S]*?)<\/span>[\s\S]*?<div class="ans">([\s\S]*?)<\/div><\/details>/g))
    add(l, "faq", txt(m[2]), txt(m[3]), `${u}#${m[1]}`);
}
for (const [l, f, u] of [["vi", "about/index.html", "/about/"], ["en", "en/about/index.html", "/en/about/"]]) {
  const s = rd(f);
  for (const m of s.matchAll(/<section id="([^"]+)"[^>]*>\s*<h2>([\s\S]*?)<\/h2>([\s\S]*?)<\/section>/g))
    add(l, "about", txt(m[2]), txt(m[3]), `${u}#${m[1]}`);
  const h1 = s.match(/<h1>([\s\S]*?)<\/h1>\s*<p class="lead">([\s\S]*?)<\/p>/); if (h1) add(l, "about", txt(h1[1]), txt(h1[2]), u);
}
// Chính sách: từ T của app.js
const app = rd("app.js");
const a0 = app.indexOf("\nconst T = {"), b0 = app.indexOf("\n};\n", a0);
const T = new Function(app.slice(a0, b0 + 3) + "\nreturn T;")();
for (const l of ["vi", "en"]) {
  const t = T[l];
  (t.legal || []).forEach(([h, blocks]) => {
    if (!h) return;
    const body = blocks.map(b => Array.isArray(b) ? b.flat().join(" ") : (b && b.h3 ? b.h3 : (b === "@tk" ? [t.tk.a0, t.tk.a1, t.tk.a1b, t.tk.a2, t.tk.a2b].join("") : String(b)))).join(" ");
    add(l, "policy", `${t.legalShort}: ${h}`, txt(body), `${l === "en" ? "/?lang=en" : "/"}#privacy`);
  });
}
// Gõ tiếng Hoa: cùng bộ câu với app.js, chỉ khi bản Windows đã đăng có nó; thêm từ khoá để tìm ra
const cfg = (() => { const w = {}; new Function("window", rd("config.js"))(w); return w.SITE || {}; })();
const hanOut = String((cfg.dhammakey || {}).version || "").localeCompare("0.4.1.24", "en", { numeric: true }) >= 0;
const hanText = new Function(app.slice(app.indexOf("/* han:begin */"), app.indexOf("/* han:end */")) + "\nreturn hanText;")();
const HAN_KEYS = "tieng hoa chinese pinyin phon the gian the traditional simplified";
// Thành viên ở trang Tải về: Sampajañña (giới thiệu) và hướng dẫn cách dùng DhammaKey
for (const l of ["vi", "en"]) {
  const t = T[l], sj = t.pt && t.pt.sj;
  if (sj) add(l, "page", "Sampajañña Monitor & Optimize", txt([sj.sub, sj.p1, ...sj.why.map(w => w.join(" ")), sj.whyEnd, ...sj.now.map(r => r[2]), ...sj.dev.map(r => r[2]), sj.p2].join(" ")), l === "en" ? "/en/sampajanna/" : "/sampajanna/", "sampajanna");
  const g = t.g;
  if (g) {
    const body = txt([g.lead, ...(g.h || []), g.w1Lead, g.w2Lead].filter(x => typeof x === "string").join(" "));
    add(l, "guide", g.t, body, `${l === "en" ? "/?lang=en" : "/"}#usage`, "cach dung how to use windows macos linux" + (hanOut ? ` ${HAN_KEYS}` : ""));
  }
}
// Trang hướng dẫn (làm tay): mỗi tiêu đề h2 có id là một mục
for (const [f, u, name] of [["dpt/guide/index.html", "/dpt/guide/", "Hướng dẫn sử dụng DhammaPāṭha"], ["dpt/invitation/index.html", "/dpt/invitation/", "Thư mời cùng làm DhammaPāṭha"], ["dpt/origins/index.html", "/dpt/origins/", "Khởi nguyên của DhammaPāṭha"]]) {
  const s = rd(f); if (s.includes("noindex")) continue; // trang tạm ẩn (Thư mời) không đưa vào tìm kiếm
  const main = (s.match(/<main[\s\S]*?<\/main>/) || [s])[0];
  const parts = main.split(/(?=<h2 id=")/);
  if (f.includes("/invitation/") || f.includes("/origins/")) add("vi", "guide", name, txt(main), u);
  else for (const p of parts) { const m = p.match(/^<h2 id="([^"]+)">([\s\S]*?)<\/h2>([\s\S]*)/); if (m) add("vi", "guide", `${name}: ${txt(m[2])}`, txt(m[3]), `${u}#${m[1]}`); }
}
// Khởi nguyên bản tiếng Anh, tiếng Hoa
for (const [l, dir] of [["en", "en"], ["zh-hant", "zh-hant"], ["zh-hans", "zh-hans"]]) {
  const s = rd(`${dir}/dpt/origins/index.html`);
  add(l, "guide", txt(s.match(/<h1>([\s\S]*?)<\/h1>/)[1]), txt(s.match(/<main[\s\S]*?<\/main>/)[0]), `/${dir}/dpt/origins/`);
}
// Mục từ DhammaSadda đã đăng
const words = JSON.parse(rd("sadda/words.json"));
for (const w of words) {
  let d; try { d = JSON.parse(rd(`data/sadda/${w.id}.json`)); } catch { continue; }
  for (const l of ["vi", "en"]) {
    const mean = (d.meanings || []).map(m => m[l] || "").filter(Boolean).join(" ");
    const ex = (d.examples || []).map(e => (typeof e === "object" ? Object.values(e).filter(v => typeof v === "string").join(" ") : "")).join(" ");
    add(l, "sadda", d.lemma, `${d.hint_vi ? d.hint_vi + ". " : ""}${mean} ${ex}`, `${l === "en" ? "/en/sadda/" : "/sadda/"}${w.id}/`, `${d.id} ${d.syllables || ""}`);
  }
}
// Trang chính
const nav = [
  ["vi", "Trang chủ DhammaWare", "Cổng của hệ sinh thái: DhammaPāṭha, DhammaSadda, DhammaKey.", "/"],
  ["vi", "Tải về DhammaKey", "Bộ gõ tiếng Việt và Pāli, bản cho Windows, macOS, Linux. Mã băm SHA-256.", "/#software"],
  ["vi", "Hướng dẫn cài DhammaKey", "Cài trên Windows, macOS, Linux; cảnh báo hệ điều hành; kiểm SHA-256.", "/#install-guide"],
  ["vi", "Góp ý", "Gửi góp ý, báo lỗi cho DhammaWare.", "/#feedback"],
  ["vi", "DhammaPāṭha · Mục lục kinh", "Đọc song song Pāli và Việt kinh Nikāya, bản dịch Hòa thượng Thích Minh Châu.", "/dpt/"],
  ["vi", "DhammaSadda · Từ của ngày", "Mỗi ngày một từ Pāli kèm câu kinh.", "/sadda/"],
  ["vi", "Việc cần làm · Người góp sức DhammaPāṭha", "Đăng nhập, làm quen, rà soát chữ trong kinh.", "/dpt/contribute/"],
  ["vi", "DhammaPāṭha · Báo cáo sửa lỗi", "Những chỗ đã sửa trên bản kinh: chữ cũ, chữ đã sửa, căn cứ, liên kết tới đúng đoạn.", "/dpt/report/"],
  ["en", "DhammaWare home", "The portal of the ecosystem: DhammaPāṭha, DhammaSadda, DhammaKey.", "/?lang=en"],
  ["en", "Download DhammaKey", "Input method for Vietnamese and Pāli; Windows, macOS and Linux builds; SHA-256.", "/?lang=en#software"],
  ["en", "DhammaPāṭha · Sutta contents", "Pāli and Vietnamese side by side for the Nikāya, translation by Venerable Thích Minh Châu.", "/dpt/"],
  ["en", "DhammaPāṭha · Corrections report", "Places corrected in the texts: old wording, corrected wording, basis, link to the passage.", "/dpt/report/"],
  ["en", "DhammaSadda · Word of the day", "One Pāli word each day with a passage from the suttas.", "/en/sadda/"],
];
for (const [l, t, b, u] of nav) {
  const han = hanOut && /DhammaKey/.test(t + b);
  add(l, "page", t, han ? hanText(b, l) : b, u, han ? HAN_KEYS : "");
}
// Tiếng Hoa: chữ ở assets/i18n/<mã>.json. Chỉ người đang đọc trang tiếng Hoa thấy các mục này (dw-search.js lọc theo ngôn ngữ trang).
for (const l of ["zh-hant", "zh-hans"]) {
  const t = JSON.parse(rd(`assets/i18n/${l}.json`));
  for (const [kind, u, re] of [["faq", `/${l}/faq/`, /<details id="([^"]+)"><summary>[\s\S]*?<span class="q">([\s\S]*?)<\/span>[\s\S]*?<div class="ans">([\s\S]*?)<\/div><\/details>/g],
    ["about", `/${l}/about/`, /<section id="([^"]+)"[^>]*>\s*<h2>([\s\S]*?)<\/h2>([\s\S]*?)<\/section>/g]])
    for (const m of rd(`${u.slice(1)}index.html`).matchAll(re)) add(l, kind, txt(m[2]), txt(m[3]), `${u}#${m[1]}`);
  t.legal.forEach(([h, blocks]) => {
    if (!h) return;
    const body = blocks.map(b => Array.isArray(b) ? b.flat().join(" ") : (b && b.h3 ? b.h3 : (b === "@tk" ? [t.tk.a0, t.tk.a1, t.tk.a1b, t.tk.a2, t.tk.a2b].join("") : String(b)))).join(" ");
    add(l, "policy", `${t.legalShort}: ${h}`, txt(body), `/${l}/#privacy`);
  });
  const sj = t.pt.sj, g = t.g;
  add(l, "page", "Sampajañña Monitor & Optimize", txt([sj.sub, sj.p1, ...sj.why.map(w => w.join(" ")), sj.whyEnd, ...sj.now.map(r => r[2]), ...sj.dev.map(r => r[2]), sj.p2].join(" ")), `/${l}/sampajanna/`, "sampajanna");
  add(l, "guide", g.t, txt([g.lead, ...(g.h || []), g.w1Lead, g.w2Lead].filter(x => typeof x === "string").join(" ")), `/${l}/#usage`, "how to use windows macos linux");
  add(l, "page", t.homeTitle, t.shell.description, `/${l}/`);
  add(l, "page", `${t.nav.download} DhammaKey`, t.dkShort, `/${l}/#software`);
}
const siteBytes = write("site.json", site);

// ---------- kinh (chỉ đọc) ----------
const BO = { dn: "Trường Bộ", mn: "Trung Bộ", sn: "Tương Ưng Bộ", an: "Tăng Chi Bộ", kn: "Tiểu Bộ" };
const dirs = fs.readdirSync(path.join(ROOT, "dpt"), { withFileTypes: true }).filter(d => d.isDirectory() && /^(dn|mn|sn|an|kn|kp|dhp|ud|iti|snp|thag|thig)[0-9]/.test(d.name)).map(d => d.name);
const shards = {};
for (const d of dirs) {
  const f = path.join(ROOT, "dpt", d, "index.html");
  if (!fs.existsSync(f)) continue;
  const s = fs.readFileSync(f, "utf8");
  const title = (s.match(/<h1 class="title"[^>]*>([\s\S]*?)<\/h1>/) || [])[1];
  const sub = (s.match(/<p class="title-sub">([\s\S]*?)<\/p>/) || [])[1];
  if (!title) continue;
  const rows = [];
  for (const m of s.matchAll(/<p class="para( pali)?" lang="(pi|vi)"><span class="n">([^<]*)<\/span>([\s\S]*?)<\/p>/g)) {
    const text = txt(m[4]); if (!text) continue;
    const first = (m[3].match(/[0-9]+(?:\.[0-9]+)?/) || [""])[0];
    rows.push([first, m[2] === "pi" ? "p" : "v", text]);
  }
  const bo = ((d.match(/^(dn|mn|sn|an)/) || [])[1]) || "kn";
  (shards[bo] ||= []).push({ u: d, t: txt(title), s: txt(sub || ""), r: rows });
}
const kinhInfo = {};
for (const [bo, arr] of Object.entries(shards)) { arr.sort((x, y) => x.u.localeCompare(y.u, "en", { numeric: true })); kinhInfo[bo] = { n: arr.length, bytes: write(`kinh-${bo}.json`, arr), name: BO[bo] }; }
write("meta.json", { built: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), site: site.length, kinh: kinhInfo });
console.log("site", site.length, "mục,", siteBytes, "byte;", Object.entries(kinhInfo).map(([k, v]) => `${k}:${v.n} bài ${(v.bytes / 1e6).toFixed(1)}MB`).join(" "));
