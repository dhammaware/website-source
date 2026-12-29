// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Kiểm bảng ngôn ngữ giao diện (assets/i18n/languages.json) và tệp chữ của từng ngôn ngữ.
import assert from "node:assert/strict";
import fs from "node:fs";

const read = p => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const app = read("app.js");
const start = app.indexOf("\nconst T = {"), end = app.indexOf("\n};\n", start);
const T = new Function(app.slice(start, end + 3) + "\nreturn T;")();
const config = JSON.parse(read("assets/i18n/languages.json"));
const codes = config.languages.map(l => l.code);
assert.equal(new Set(codes).size, codes.length, "mã ngôn ngữ trùng");
assert.ok(codes.includes(config.default) && codes.includes(config.fallback));
for (const l of config.languages) {
  assert.deepEqual(Object.keys(l).sort(), ["badge", "code", "hreflang", "live", "name"], l.code);
  assert.ok(l.badge.length >= 1 && l.badge.length <= 2, "ký hiệu lạ: " + l.code);
}
// Cùng cấu trúc với tiếng Anh: cùng khoá, cùng số phần tử; khoá là hàm thì lấy từ tiếng Anh
function sameShape(ref, got, where) {
  if (typeof ref === "function") { assert.equal(got, undefined, "khoá hàm không ghi trong JSON: " + where); return; }
  if (Array.isArray(ref)) {
    assert.ok(Array.isArray(got) && got.length === ref.length, "số phần tử lệch: " + where);
    ref.forEach((v, i) => sameShape(v, got[i], `${where}[${i}]`));
  } else if (ref && typeof ref === "object") {
    const need = Object.keys(ref).filter(k => typeof ref[k] !== "function");
    assert.deepEqual(Object.keys(got || {}).sort(), need.sort(), "khoá lệch: " + where);
    need.forEach(k => sameShape(ref[k], got[k], `${where}.${k}`));
  } else assert.equal(typeof got, typeof ref, "khác kiểu: " + where);
}
for (const l of config.languages) {
  if (T[l.code]) continue;   // vi, en nằm trong app.js
  const file = `assets/i18n/${l.code}.json`;
  if (!fs.existsSync(new URL("../" + file, import.meta.url))) { assert.ok(!l.live, "ngôn ngữ đã mở mà thiếu tệp chữ: " + l.code); continue; }
  sameShape(T[config.fallback], JSON.parse(read(file)), l.code);
}
console.log("ĐẠT: ngôn ngữ giao diện");
