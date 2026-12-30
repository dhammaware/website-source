// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
// Kiểm thử lõi lưu của danh sách từ riêng (assets/sadda-saved.js) bằng localStorage giả. Chạy: node tools/test-sadda-saved.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { KEY, parse, createStore } = require("../assets/sadda-saved.js");

// localStorage giả; fail = "read" | "write" | "all" mô phỏng trình duyệt chặn lưu
function fakeStorage(initial, fail) {
  const m = new Map(initial === undefined ? [] : [[KEY, initial]]);
  return {
    m,
    getItem(k) { if (fail === "read" || fail === "all") throw new Error("blocked"); return m.has(k) ? m.get(k) : null; },
    setItem(k, v) { if (fail === "write" || fail === "all") throw new Error("quota"); m.set(k, String(v)); },
  };
}

test("khoá và dạng dữ liệu", () => {
  const st = fakeStorage();
  const s = createStore(() => st);
  assert.equal(KEY, "dw_sadda_saved_v1");
  s.save("arati");
  assert.deepEqual(JSON.parse(st.m.get(KEY)), { v: 1, items: { arati: "review" } });
});

test("lưu mới mặc định review, lưu lại không đổi trạng thái đã có", () => {
  const s = createStore(() => fakeStorage());
  assert.equal(s.has("jhana"), false);
  assert.equal(s.save("jhana"), true);
  assert.equal(s.state("jhana"), "review");
  s.setState("jhana", "known");
  s.save("jhana");
  assert.equal(s.state("jhana"), "known");
});

test("đổi trạng thái chỉ với từ đã lưu và trạng thái hợp lệ", () => {
  const s = createStore(() => fakeStorage());
  assert.equal(s.setState("arati", "known"), false);
  s.save("arati");
  assert.equal(s.setState("arati", "xyz"), false);
  assert.equal(s.setState("arati", "known"), true);
  assert.equal(s.state("arati"), "known");
});

test("bỏ lưu và đảo trạng thái", () => {
  const st = fakeStorage();
  const s = createStore(() => st);
  assert.equal(s.toggle("panna"), true);
  assert.equal(s.has("panna"), true);
  assert.equal(s.toggle("panna"), false);
  assert.equal(s.has("panna"), false);
  assert.deepEqual(JSON.parse(st.m.get(KEY)).items, {});
  assert.equal(s.remove("panna"), false);
});

test("không lưu ngày giờ hay số lần xem", () => {
  const st = fakeStorage();
  const s = createStore(() => st);
  s.save("kama"); s.setState("kama", "known");
  assert.equal(st.m.get(KEY), '{"v":1,"items":{"kama":"known"}}');
});

test("dữ liệu hỏng thì coi như trống, không ném lỗi", () => {
  for (const raw of ["", "{", "null", "[]", '{"v":2,"items":{"a":"review"}}', '{"v":1}', '{"v":1,"items":[1]}', '{"v":1,"items":"x"}']) {
    const s = createStore(() => fakeStorage(raw));
    assert.deepEqual(s.all(), {}, raw);
  }
  assert.deepEqual(parse(123), {});
  assert.deepEqual(parse("x".repeat(300000)), {});
});

test("bỏ mục có mã lạ hoặc trạng thái lạ, giữ mục đúng", () => {
  const raw = JSON.stringify({ v: 1, items: { arati: "review", "Bad Id": "review", "__proto__": "review", kama: "other", jhana: "known", "a_b": "review" } });
  const s = createStore(() => fakeStorage(raw));
  assert.deepEqual(s.all(), { arati: "review", jhana: "known" });
  assert.equal(Object.getPrototypeOf(parse(raw)), Object.prototype);
  // "constructor" đúng dạng mã nhưng chưa lưu thì không được coi là đã lưu (không lấy từ nguyên mẫu)
  assert.equal(s.has("constructor"), false);
  assert.equal(s.has("toString"), false);
  assert.equal(s.save("__proto__"), false);
});

test("trình duyệt chặn đọc: vẫn dùng tạm trong phiên", () => {
  const s = createStore(() => fakeStorage(undefined, "all"));
  assert.equal(s.isBlocked(), true);
  assert.equal(s.save("arati"), true);
  assert.equal(s.has("arati"), true);
  assert.equal(s.toggle("arati"), false);
});

test("trình duyệt chặn ghi: báo chặn nhưng trạng thái trong bộ nhớ vẫn đúng", () => {
  const s = createStore(() => fakeStorage(undefined, "write"));
  assert.equal(s.isBlocked(), false);
  s.save("arati");
  assert.equal(s.isBlocked(), true);
  assert.equal(s.state("arati"), "review");
});

test("không có localStorage (ném lỗi khi truy cập)", () => {
  const s = createStore(() => { throw new Error("SecurityError"); });
  assert.equal(s.isBlocked(), true);
  assert.equal(s.save("arati"), true);
  const s2 = createStore(() => null);
  assert.equal(s2.isBlocked(), true);
});

test("sự kiện storage: nạp lại từ thẻ khác, bỏ qua khoá lạ, báo người nghe", () => {
  const st = fakeStorage();
  const s = createStore(() => st);
  let n = 0; s.subscribe(() => n++);
  st.m.set(KEY, '{"v":1,"items":{"ekaggata":"known"}}');
  s.onStorageEvent({ key: "khac" });
  assert.equal(n, 0);
  s.onStorageEvent({ key: KEY });
  assert.equal(n, 1);
  assert.equal(s.state("ekaggata"), "known");
  st.m.delete(KEY);
  s.onStorageEvent({ key: null });
  assert.equal(n, 2);
  assert.deepEqual(s.all(), {});
});

test("người nghe lỗi không làm hỏng việc lưu", () => {
  const s = createStore(() => fakeStorage());
  s.subscribe(() => { throw new Error("x"); });
  let ok = 0; s.subscribe(() => ok++);
  assert.equal(s.save("arati"), true);
  assert.equal(ok, 1);
});

// ---- Sao lưu: xuất và nhập (S2d) ----
const { parseBackup, MAX_BYTES } = require("../assets/sadda-saved.js");
const backup = (items, extra) => JSON.stringify({ app: "dhammasadda", v: 1, items, ...(extra || {}) });

test("xuất: đúng dạng, chỉ mã và trạng thái", () => {
  const s = createStore(() => fakeStorage());
  s.save("arati"); s.save("jhana"); s.setState("jhana", "known");
  const out = JSON.parse(s.exportJson());
  assert.deepEqual(out, { app: "dhammasadda", v: 1, items: { arati: "review", jhana: "known" } });
});

test("xuất rồi nhập lại vào kho trống cho kết quả giống hệt", () => {
  const a = createStore(() => fakeStorage());
  a.save("arati"); a.save("kama"); a.setState("kama", "known");
  const b = createStore(() => fakeStorage());
  const r = b.importMerge(a.exportJson());
  assert.deepEqual(r, { ok: true, added: 2, existing: 0, skipped: 0 });
  assert.deepEqual(b.all(), a.all());
});

test("nhập luôn gộp: từ đã có giữ nguyên trạng thái, từ mới lấy trạng thái trong tệp", () => {
  const st = fakeStorage();
  const s = createStore(() => st);
  s.save("arati"); s.setState("arati", "known");
  const r = s.importMerge(backup({ arati: "review", panna: "known", sati: "review" }));
  assert.deepEqual(r, { ok: true, added: 2, existing: 1, skipped: 0 });
  assert.deepEqual(s.all(), { arati: "known", panna: "known", sati: "review" });
  assert.deepEqual(JSON.parse(st.m.get(KEY)).items, s.all());
});

test("nhập: mục sai mã hoặc trạng thái bị bỏ qua và đếm", () => {
  const s = createStore(() => fakeStorage());
  // "__proto__" phải viết thẳng trong chuỗi JSON (trong đối tượng JS nó không thành khoá riêng)
  const r = s.importMerge('{"app":"dhammasadda","v":1,"items":{"ok1":"review","Bad Id":"review","x":"zzz","y":5,"__proto__":"review"}}');
  assert.deepEqual(r, { ok: true, added: 1, existing: 0, skipped: 4 });
  assert.deepEqual(s.all(), { ok1: "review" });
});

test("nhập: tệp sai dạng thì không đổi gì", () => {
  const st = fakeStorage();
  const s = createStore(() => st);
  s.save("arati");
  const before = st.m.get(KEY);
  const bad = ["", "{", "null", "[]", "123", '"x"', backup({}, { app: "khac" }), JSON.stringify({ app: "dhammasadda", v: 2, items: {} }),
    JSON.stringify({ app: "dhammasadda", v: 1 }), JSON.stringify({ app: "dhammasadda", v: 1, items: [] }), JSON.stringify({ app: "dhammasadda", v: 1, items: "x" }),
    JSON.stringify({ v: 1, items: { a: "review" } }), JSON.stringify({ v: 1, items: { arati: "known" } })];
  bad.forEach((t) => { assert.deepEqual(s.importMerge(t), { ok: false, reason: "format" }, t); });
  assert.equal(st.m.get(KEY), before);
  assert.equal(s.importMerge(123).ok, false);
});

test("nhập: quá 256 KB hoặc quá 2.000 mục thì từ chối, không đổi gì", () => {
  const s = createStore(() => fakeStorage());
  assert.deepEqual(s.importMerge("x".repeat(MAX_BYTES + 1)), { ok: false, reason: "size" });
  const many = {}; for (let i = 0; i < 2001; i++) many["w" + i] = "review";
  assert.deepEqual(s.importMerge(backup(many)), { ok: false, reason: "size" });
  assert.deepEqual(s.all(), {});
  const exact = {}; for (let i = 0; i < 2000; i++) exact["w" + i] = "review";
  const r = s.importMerge(backup(exact));
  assert.equal(r.ok, true); assert.equal(r.added, 2000);
  assert.equal(s.importMerge(backup({ moi: "review" })).skipped, 1);   // kho đầy: từ mới bị bỏ qua
});

test("nhập: báo cho giao diện đúng một lần, không báo khi không có gì mới", () => {
  const s = createStore(() => fakeStorage());
  let n = 0; s.subscribe(() => n++);
  s.importMerge(backup({ a: "review", b: "known" })); assert.equal(n, 1);
  s.importMerge(backup({ a: "known" })); assert.equal(n, 1);
});

test("nhập khi trình duyệt chặn lưu: vẫn gộp trong phiên", () => {
  const s = createStore(() => fakeStorage(undefined, "all"));
  const r = s.importMerge(backup({ a: "review" }));
  assert.equal(r.added, 1); assert.equal(s.isBlocked(), true); assert.equal(s.has("a"), true);
});

test("parseBackup độc lập với kho", () => {
  assert.equal(parseBackup(backup({ a: "review" })).ok, true);
  assert.equal(Object.getPrototypeOf(parseBackup(backup({ a: "review" })).items), Object.prototype);
});
