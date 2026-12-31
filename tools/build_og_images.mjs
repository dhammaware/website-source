// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Tạo ảnh xem trước 1200×630 (nền Sáng, giấy ngà) cho từng từ DhammaSadda ĐÃ TỚI NGÀY ĐĂNG, bản Việt và Anh.
// Chạy TRƯỚC build_sadda.py. Chỉ vẽ ảnh còn thiếu hoặc đã đổi nội dung (mã băm ở sadda/og-images.json).
//   node tools/build_og_images.mjs            vẽ ảnh (cần gói playwright và Chromium)
//   node tools/build_og_images.mjs --check    chỉ đếm ảnh cần vẽ, không cần playwright
//   --today YYYY-MM-DD                        đổi ngày mốc (mặc định: hôm nay, giờ Việt Nam)
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f));
const args = process.argv.slice(2);
const today = args.includes("--today")
  ? args[args.indexOf("--today") + 1]
  : new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
const manifestPath = path.join(root, "sadda", "og-images.json");
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : {};

const footer = { vi: "Từ Pāli của ngày", en: "Pāli word of the day" };
const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Ảnh chỉ đủ chỗ cho ý chính: bỏ phần trong ngoặc và câu sau, còn dài thì bớt dần các vế sau dấu chấm phẩy, hai chấm
const stripNotes = (s) => s.replace(/\s*\([^)]*\)/g, "");
const shortMeaning = (s) => {
  let t = stripNotes(s).replace(/;\s*lit\.[^;]*/g, "").split(/\.\s/)[0].replace(/\.$/, "");
  if (t.length > 75 && t.includes(":")) t = t.split(":")[0];
  while (t.length > 75 && t.includes(";")) t = t.slice(0, t.lastIndexOf(";"));
  return t;
};

function card(entry, lang) {
  return `<div class="card"><img src="LOGO"><main><h1 lang="pi">${escapeHtml(entry.lemma)}</h1>
<div class="sub">${escapeHtml([entry.ipa, stripNotes(entry.pos?.[lang] || "")].filter(Boolean).join(" · "))}</div>
<div class="meaning">${escapeHtml(shortMeaning(entry.meanings[0][lang]))}</div></main>
<footer><span>${footer[lang]}</span><span>dhammaware.org</span></footer></div>`;
}

const style = `body{margin:0;width:1200px;height:630px;background:#F1E9D9;color:#2B2119;font-family:FONTS,serif}
.card{position:absolute;inset:36px;background:#FFFFFF;border:1px solid #DFD2BA;border-top:6px solid #8A3214;border-radius:14px;padding:44px 64px;display:flex;flex-direction:column}
img{height:54px;align-self:flex-start}main{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center}
h1{margin:0;font-weight:600;font-size:112px;line-height:1.15;color:#8A3214;white-space:nowrap;align-self:flex-start}
.sub{font-size:34px;color:#6A5B49;margin:6px 0 26px}
.meaning{font-size:46px;line-height:1.35;margin-bottom:8px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
footer{display:flex;justify-content:space-between;font-size:28px;color:#6A5B49;border-top:1px solid #DFD2BA;padding-top:18px}`;

// Đổi khuôn ảnh (style, card) thì mã băm đổi và mọi ảnh được vẽ lại
const template = style + card.toString() + shortMeaning.toString() + stripNotes.toString();
const pending = [];
for (const file of fs.readdirSync(path.join(root, "data", "sadda")).sort()) {
  if (!file.endsWith(".json")) continue;
  const entry = JSON.parse(read(`data/sadda/${file}`));
  if (entry.status !== "approved" || (entry.publish_date || entry.approved_date) > today) continue;
  for (const lang of ["vi", "en"]) {
    const key = `${entry.id}/og-${lang}.png`;
    const hash = crypto.createHash("sha256").update(template + card(entry, lang)).digest("hex").slice(0, 10);
    if (manifest[key] !== hash || !fs.existsSync(path.join(root, "sadda", key))) pending.push({ key, hash, entry, lang });
  }
}

if (args.includes("--check")) {
  console.log(pending.length);
} else if (pending.length) {
  const { chromium } = (await import("playwright")).default;
  const fontFiles = fs.readdirSync(path.join(root, "assets", "fonts")).filter((f) => /^SourceSerif.*\.woff2$/.test(f));
  // Mỗi tệp phông một tên riêng, để các bộ chữ con (latin, latin-ext, tiếng Việt) bù cho nhau
  const faces = fontFiles.map((f) => `@font-face{font-family:"${f}";font-weight:${/-(\d00)\./.exec(f)[1] === "600" ? "600 700" : "400"};src:url(data:font/woff2;base64,${read(`assets/fonts/${f}`).toString("base64")})}`).join("");
  const fonts = fontFiles.filter((f) => !f.includes("-700.")).map((f) => `"${f}"`).join(",");
  const logo = `data:image/svg+xml;base64,${read("assets/dhammasadda-wordmark-static.svg").toString("base64")}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const { key, hash, entry, lang } of pending) {
    await page.setContent(`<style>${faces}${style.replace("FONTS", fonts)}</style>${card(entry, lang).replace("LOGO", logo)}`);
    await page.evaluate(async () => {
      await document.fonts.ready;
      const h = document.querySelector("h1");
      for (let size = 112; h.offsetWidth > h.parentElement.offsetWidth && size > 48; size -= 4) h.style.fontSize = `${size - 4}px`;
    });
    const out = path.join(root, "sadda", key);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await page.screenshot({ path: out });
    manifest[key] = hash;
  }
  await browser.close();
  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(manifestPath, JSON.stringify(sorted, null, 1) + "\n");
  console.log(`Đã vẽ ${pending.length} ảnh.`);
}
