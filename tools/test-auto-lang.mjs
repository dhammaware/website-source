// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Kiểm hàm autoLang: bốn tệp chép giống nhau và chọn đúng ngôn ngữ theo trình duyệt.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const files = ["app.js", "assets/dpt.js", "assets/dpt-tnv.js", "assets/dw-footer.js", "assets/dw-stats.js"];
const blocks = files.map(f => {
  const m = readFileSync(f, "utf8").match(/\/\* auto-lang:begin \*\/[\s\S]*?\/\* auto-lang:end \*\//);
  assert.ok(m, `${f}: thiếu khối auto-lang`);
  return m[0].split("\n").map(l => l.trim()).join("\n");
});
blocks.forEach((b, i) => assert.equal(b, blocks[0], `${files[i]}: khối auto-lang khác app.js`));
const pick = (list, timeZone = "Europe/Paris") => new Function("navigator", "Intl", blocks[0] + "\nreturn autoLang();")(
  { languages: list }, { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone }) }) });
const cases = [[["vi-VN"], "vi"], [["en-US", "vi"], "en"], [["zh-CN"], "zh-hans"], [["zh-TW"], "zh-hant"],
  [["zh-Hant-HK"], "zh-hant"], [["zh-Hans-HK"], "zh-hans"], [["zh"], "zh-hans"], [["fr-FR", "vi"], "vi"], [["th-TH"], "en"], [[], "en"]];
for (const [list, want] of cases) assert.equal(pick(list), want, list.join(","));
const zoneCases = [[["en-US"], "Asia/Ho_Chi_Minh", "vi"], [["en-GB"], "Asia/Saigon", "vi"], [["en-US"], "Asia/Bangkok", "en"],
  [["th-TH"], "Asia/Saigon", "en"], [["zh-CN"], "Asia/Saigon", "zh-hans"]];
for (const [list, zone, want] of zoneCases) assert.equal(pick(list, zone), want, `${list} ${zone}`);
console.log(`auto-lang: ${files.length} tệp khớp, ${cases.length + zoneCases.length} ca đúng`);
