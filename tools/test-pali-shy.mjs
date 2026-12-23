// Kiểm ngắt âm tiết chữ Pāli ở cột 1 trang kinh: có dấu ngắt, chữ không đổi, liên kết DhammaSadda, tô sáng chéo và tô chữ tìm vẫn chạy, không tràn ngang.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.BASE || "http://localhost:8731";
const b = await chromium.launch(); let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log("FAIL", m); } else console.log("ok", m); };
for (const w of [320, 1000]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem("dpt-mode", "rv"); } catch (e) {} });
  await p.goto(base + "/dpt/dn2/", { waitUntil: "load" }); await p.waitForTimeout(2500);
  const r = await p.evaluate(() => {
    const ps = [...document.querySelectorAll(".para.pali")], before = ps.map(x => x.textContent).join("");
    const sy = ps.reduce((a, x) => a + x.querySelectorAll("i.sy").length, 0);
    return { sy, shy: (before.match(/\u00AD/g) || []).length, links: document.querySelectorAll(".para.pali a.ds-link").length, over: document.documentElement.scrollWidth - innerWidth };
  });
  ok(r.sy > 1000, `${w}px: có dấu ngắt âm tiết (${r.sy})`);
  ok(r.shy === 0, `${w}px: không chèn ký tự U+00AD vào chữ`);
  ok(r.links >= 5, `${w}px: liên kết DhammaSadda ở cột Pāli vẫn còn (${r.links})`);
  ok(r.over <= 0, `${w}px: không tràn ngang`);
  const pos = await p.evaluate(() => { const e = [...document.querySelectorAll(".fq, .fx:not(.ma)")].find(x => x.getClientRects().length && x.closest(".para")?.getClientRects().length); if (!e) return null; e.scrollIntoView({ block: "center" }); const q = e.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
  if (pos && w > 640) { await p.mouse.move(pos.x, pos.y); await p.waitForTimeout(1500); ok(await p.evaluate(() => document.querySelectorAll("mark.dpt-hl").length) >= 1, `${w}px: rê chuột vẫn tô sáng chéo cột 1`); }
  const back = await p.evaluate(() => document.querySelectorAll(".para.pali i.sy").length);
  ok(back > 1000, `${w}px: dấu ngắt được đặt lại sau khi tô sáng (${back})`);
  ok(errs.length === 0, `${w}px: không lỗi JavaScript ${errs.join("|")}`);
  await p.goto(base + "/dpt/dn2/?hl=Sāmaññaphalasutta#0.2", { waitUntil: "load" }); await p.waitForTimeout(3000);
  ok(await p.evaluate(() => document.querySelectorAll("mark.dws-hit").length) >= 1, `${w}px: tô chữ tìm trên chữ dài vẫn ra`);
  await ctx.close();
}
await b.close(); process.exit(bad ? 1 : 0);
