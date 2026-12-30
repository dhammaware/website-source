// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
// Kiểm thử thông báo nhập của hộp sao lưu (assets/sadda-backup.js). Chạy: node tools/test-sadda-backup.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { importMessage } = require("../assets/sadda-backup.js");
const s = {
  ok: "Đã nhập xong: thêm {added} từ, {existing} từ đã có sẵn, bỏ qua {skipped} mục không nhận ra.",
  err_format: "sai dạng", err_size: "quá lớn",
};

test("thành công: điền đủ ba số", () => {
  assert.deepEqual(importMessage({ ok: true, added: 4, existing: 2, skipped: 1 }, s), { text: "Đã nhập xong: thêm 4 từ, 2 từ đã có sẵn, bỏ qua 1 mục không nhận ra.", error: false });
  assert.equal(importMessage({ ok: true, added: 0, existing: 0, skipped: 0 }, s).error, false);
});

test("lỗi: sai dạng và quá lớn", () => {
  assert.deepEqual(importMessage({ ok: false, reason: "format" }, s), { text: "sai dạng", error: true });
  assert.deepEqual(importMessage({ ok: false, reason: "size" }, s), { text: "quá lớn", error: true });
  assert.equal(importMessage(null, s).error, true);
});

// ---- Liên kết giữ danh sách (#list=) ----
const { encodeLink, decodeLink } = require("../assets/sadda-backup.js");
const saved = require("../assets/sadda-saved.js");

test("liên kết: mã hoá gọn, có thứ tự, bỏ mã lạ", () => {
  assert.equal(encodeLink({ sati: "review", jhana: "known", samatha: "review", "__proto__x": "known", "Bad": "review" }), "1~r:samatha,sati~k:jhana");
  assert.equal(encodeLink({}), "");
  assert.equal(encodeLink({ a: "khác" }), "");
});

test("liên kết: giải mã khứ hồi và gộp không ghi đè", () => {
  const code = encodeLink({ sati: "review", jhana: "known" });
  const d = decodeLink(code);
  assert.equal(d.ok, true);
  const mem = {}; const storage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = v; } };
  const store = saved.createStore(() => storage);
  store.save("sati"); store.setState("sati", "known"); // đã có sẵn: giữ nguyên trạng thái
  const r = store.importMerge(d.text);
  assert.deepEqual([r.ok, r.added, r.existing], [true, 1, 1]);
  assert.equal(store.state("sati"), "known");
  assert.equal(store.state("jhana"), "known");
});

test("liên kết: từ chối dạng sai, quá lớn, mã lạ", () => {
  for (const bad of ["", "2~r:a", "1", "1~x:a", "1~r:a~r:b", "1~r:A", "1~r:__proto__", "1~r:a,,b", "1~r:a~k:b~k:c"]) assert.equal(decodeLink(bad).ok, false, bad);
  assert.equal(decodeLink("1~r:" + "a,".repeat(40000)).reason, "size");
  assert.equal(decodeLink("1~r:a").ok, true);
  assert.equal(decodeLink("1~r:").ok, true); // rỗng là hợp lệ, nhập 0 từ
});
