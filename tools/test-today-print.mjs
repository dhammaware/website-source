// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Kiểm bản in tháng: chữ hai tiếng đủ khoá, không gọi mạng, tệp Word đúng khổ và thoát ký tự.
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const root = new URL("../", import.meta.url), read = p => readFileSync(new URL(p, root), "utf8");
const words = JSON.parse(read("assets/i18n/today-print.json"));
for (const l of ["en", "zh-hant", "zh-hans"]) assert.deepStrictEqual(Object.keys(words[l]).sort(), Object.keys(words.vi).sort(), "khoá lệch: " + l);
for (const l of ["vi", "en", "zh-hant", "zh-hans"]) assert(JSON.parse(read(`assets/i18n/today-${l}.json`)).print, `${l}: thiếu chữ nút in`);
for (const f of ["assets/today/today-print.js", "assets/today/today-docx.js"])
  assert(!/fetch\(|XMLHttpRequest|sendBeacon|innerHTML|WebSocket/.test(read(f)), `${f}: không được gọi mạng hay ghép HTML`);
assert(!/today-(print|docx)/.test(read("index.html")), "mã in chỉ tải khi bấm");

const docx = createRequire(import.meta.url)("../assets/today/today-docx.js");
for (const [size, page] of [["a4", 'w:w="11906" w:h="16838"/>'], ["a3", 'w:w="23811" w:h="16838" w:orient="landscape"/>']]) {
  const rows = [{ d: 1, w: 5, label: "T6 01/01", values: ["05:33"], u: { sym: "○", name: "Trăng tròn", day: "ngày 15" } }];
  const blob = docx.build({ size, title: "A<B & C", sub: "", logo: "data:image/png;base64,iVBORw0KGgo=", logoW: 10, logoH: 10, month: "1", be: "",
    cols: [{ label: "Rạng đông" }], rows, upo: true, strings: { date: "Ngày", uposatha: "Bố-tát", long: words.vi.long }, foot: [] });
  const text = Buffer.from(await blob.arrayBuffer()).toString("utf8");
  assert(text.startsWith("PK"), "không phải tệp zip");
  assert(text.includes(page), `${size}: sai khổ giấy`);
  assert(text.includes("A&lt;B &amp; C") && text.includes("word/media/logo.png"), `${size}: thiếu tên hoặc logo`);
}
console.log("Bản in tháng: đạt");
