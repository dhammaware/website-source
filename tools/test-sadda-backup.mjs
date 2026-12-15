// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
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
