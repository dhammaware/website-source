// Kiểm mục lục thu gọn sát mép: dải 40px, rê chuột mở, ghim, ngăn kéo ≤640px, không tràn ngang.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.BASE || "http://localhost:8731", dir = process.env.SHOTS || "";
const stamp = process.env.STAMP || "test";
const b = await chromium.launch(); let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log("FAIL", m); } else console.log("ok", m); };
async function run(w, h, scheme, lang, url) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, hasTouch: w <= 640 });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(String(e)));
  await p.addInitScript(l => { try { localStorage.setItem("dw-lang", l); } catch (e) {} }, lang);
  await p.goto(base + url, { waitUntil: "load" });
  const tag = `${w}-${scheme}-${lang}`;
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag} không tràn ngang`);
  ok(await p.evaluate(() => [...document.querySelectorAll('.cols>.para[lang=vi]')].every(x => getComputedStyle(x).display !== 'none')), `${tag} bản dịch Việt hiện đủ`);
  const langBtns = await p.evaluate(() => { const r = [...document.querySelectorAll(".langs-switch button")].map(x => x.getBoundingClientRect()); return r.length && r.every(x => x.top === r[0].top); });
  ok(langBtns, `${tag} nút ngôn ngữ cùng một hàng`);
  if (w > 640) {
    const left0 = await p.evaluate(() => document.querySelector("main.read").getBoundingClientRect().left);
    ok(Math.abs(left0 - 40) < 2, `${tag} main sát dải 40px (${left0})`);
    await p.mouse.move(20, 300); await p.waitForTimeout(100);
    ok(!(await p.evaluate(() => document.querySelector("aside.side").classList.contains("open"))), `${tag} chưa mở trước 200ms`);
    await p.waitForTimeout(350);
    ok(await p.evaluate(() => document.querySelector("aside.side").classList.contains("open")), `${tag} mở sau khi rê`);
    ok(Math.abs((await p.evaluate(() => document.querySelector("main.read").getBoundingClientRect().left)) - left0) < 1, `${tag} ba cột không bị đẩy`);
    if (dir) await p.screenshot({ path: `${dir}/muc-luc-that-${tag}-${stamp}.png` });
    await p.mouse.move(900, 400); await p.waitForTimeout(500);
    ok(!(await p.evaluate(() => document.querySelector("aside.side").classList.contains("open"))), `${tag} đóng khi rời`);
    await p.mouse.move(20, 300); await p.waitForTimeout(350);
    await p.click(".pin-btn"); await p.mouse.move(900, 400); await p.waitForTimeout(500);
    ok(await p.evaluate(() => localStorage.getItem("dpt-toc-pin") === "1" && document.querySelector(".shell").classList.contains("is-pinned")), `${tag} ghim lưu`);
    await p.reload({ waitUntil: "load" });
    ok(await p.evaluate(() => document.querySelector(".shell").classList.contains("is-pinned")), `${tag} ghim nhớ sau tải lại`);
    if (dir) await p.screenshot({ path: `${dir}/muc-luc-that-${tag}-ghim-${stamp}.png` });
  } else {
    ok(await p.evaluate(() => getComputedStyle(document.querySelector(".toc-fab")).display !== "none"), `${tag} có nút nổi`);
    await p.tap(".toc-fab"); await p.waitForTimeout(400);
    ok(await p.evaluate(() => document.querySelector("aside.side").getBoundingClientRect().left >= 0), `${tag} ngăn kéo mở`);
    const over = await p.evaluate(() => { const a = document.querySelector("aside.side"), r = a.getBoundingClientRect(); return [...a.querySelectorAll(".tree summary,.tree .leaf")].filter(e => e.getBoundingClientRect().right > r.right - 1).length; });
    ok(over === 0, `${tag} tên không chạm mép phải (${over})`);
    if (dir) await p.screenshot({ path: `${dir}/muc-luc-that-${tag}-ngan-keo-${stamp}.png` });
    await p.keyboard.press("Escape");
    await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(200);
    const gap = await p.evaluate(() => { const f = document.querySelector("footer.foot").getBoundingClientRect(), q = document.querySelector(".toc-fab").getBoundingClientRect(); return f.bottom - q.bottom; });
    const pb = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector("footer.foot")).paddingBottom));
    ok(pb >= 72, `${tag} chân trang có đệm đáy ${pb}`);
    if (dir) await p.screenshot({ path: `${dir}/muc-luc-that-${tag}-cuoi-bai-${stamp}.png` });
  }
  ok(errs.length === 0, `${tag} không lỗi JS ${errs.join("|")}`);
  await ctx.close();
}
for (const [w, h] of [[1000, 800], [1280, 800], [320, 640]])
  for (const s of ["light", "dark"]) for (const l of ["vi", "en"]) await run(w, h, s, l, "/dpt/sn1.1/");
await run(1280, 800, "light", "vi", "/dpt/mn/");
await run(320, 640, "dark", "vi", "/dpt/");
await b.close(); process.exit(bad ? 1 : 0);
