// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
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
  const { beta, ...base } = l;
  assert.deepEqual(Object.keys(base).sort(), ["badge", "code", "hreflang", "live", "name"], l.code);
  assert.ok(beta === undefined || typeof beta === "boolean", "beta phải là true hoặc false: " + l.code);
  assert.ok(l.badge.length >= 1 && l.badge.length <= 2, "ký hiệu lạ: " + l.code);
}
// Cùng cấu trúc với tiếng Anh: cùng khoá, cùng số phần tử; khoá là hàm thì lấy từ tiếng Anh
function sameShape(ref, got, where) {
  if (typeof ref === "function") { assert.ok(got === undefined || /\{[a-z]+\}/.test(got), "khoá hàm: chỉ được ghi mẫu chữ có chỗ điền: " + where); return; }
  if (Array.isArray(ref)) {
    assert.ok(Array.isArray(got) && got.length === ref.length, "số phần tử lệch: " + where);
    ref.forEach((v, i) => sameShape(v, got[i], `${where}[${i}]`));
  } else if (ref && typeof ref === "object") {
    const need = Object.keys(ref).filter(k => (typeof ref[k] !== "function" || (got && k in got)) && !(UNUSED.includes(`${where.slice(where.indexOf(".") + 1)}.${k}`) && !(got && k in got)));
    assert.deepEqual(Object.keys(got || {}).sort(), need.sort(), "khoá lệch: " + where);
    need.forEach(k => sameShape(ref[k], got[k], `${where}.${k}`));
  } else assert.equal(typeof got, typeof ref, "khác kiểu: " + where);
}
// Tệp chưa đủ: khoá nào có thì phải đúng dạng
function partShape(ref, got, where) {
  if (Array.isArray(ref)) assert.ok(Array.isArray(got) && got.length === ref.length, "số phần tử lệch: " + where);
  else if (ref && typeof ref === "object") for (const [k, v] of Object.entries(got)) { assert.ok(k in ref, "khoá lạ: " + where + "." + k); partShape(ref[k], v, `${where}.${k}`); }
  else if (typeof ref === "function" && typeof got === "string") assert.ok(/\{[a-z]+\}/.test(got), "mẫu chữ thiếu chỗ điền: " + where);   // JSON không chứa được hàm
  else assert.equal(typeof got, typeof ref, "khác kiểu: " + where);
}
// Khoá mà không trang tiếng Hoa nào hiện ra: các trang cũ không còn đường vào (vHome, vStore, vPrep, vAbout), mục chưa dịch (người góp sức)
const UNUSED = "contribLogin dptJoinTip slogan introShort heroMeta seeFeatures demoLabel demoText demoKeys homeStore homeStoreLead dpt tiles highlights hlVP hlPW dlTitle dlCount logTitle roadTitle dwFaqNav dptRead dptGuide homeProducts storeTitle storeLead all detail noApp dictTitle lookupTitle prepLead dictItems lookupItems aboutTitle aboutP wheelT wheelP scripts foot pt.homeStat pt.dptGuideL pt.dptInviteL pt.total pt.suttas pt.nk pt.princH pt.princ pt.princMore".split(" ");
for (const l of config.languages) {
  if (T[l.code]) continue;   // vi, en nằm trong app.js
  const file = `assets/i18n/${l.code}.json`;
  if (!fs.existsSync(new URL("../" + file, import.meta.url))) { assert.ok(!l.live, "ngôn ngữ đã mở mà thiếu tệp chữ: " + l.code); continue; }
  const data = JSON.parse(read(file)), ref = T[config.fallback];
  const { partial, shell, footer, page, gated, legalNote, ...text } = data;
  assert.ok(shell && shell.title && shell.description && footer && page, "thiếu shell, footer hoặc page: " + l.code);
  assert.ok(legalNote, "bản dịch Chính sách phải ghi rõ bản tiếng Việt là bản chuẩn: " + l.code);
  if (partial) {
    assert.ok(!l.live || l.beta, "ngôn ngữ đã mở mà chưa đủ chữ thì phải gắn beta: " + l.code);   // thiếu khoá thì hiện tiếng Anh
    partShape(ref, text, l.code);
  } else sameShape(Object.fromEntries(Object.entries(ref).filter(([k]) => !UNUSED.includes(k) || k in text)), text, l.code);
}
// Mã nạp đồng bộ không đọc được languages.json lúc chạy: danh sách chép trong mã phải khớp bảng
const extra = config.languages.filter(l => l.code !== "vi" && l.code !== "en");
const appMap = new Function("return " + app.match(/const EXTRA_LANGS = (\{[^}]*\});/)[1])();
assert.deepEqual(appMap, Object.fromEntries(extra.map(l => [l.code, l.hreflang])), "app.js: EXTRA_LANGS lệch languages.json");
const pattern = `var EXTRA = /^(${extra.map(l => l.code).join("|")})$/;`;
for (const f of ["assets/skin.js", "assets/dw-footer.js"]) assert.ok(read(f).includes(pattern), `${f}: thiếu dòng ${pattern}`);
console.log("ĐẠT: ngôn ngữ giao diện");
