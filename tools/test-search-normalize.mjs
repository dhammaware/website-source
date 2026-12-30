// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
// Kiểm thử assets/search-normalize.js theo data/search-normalize-cases.json. Chạy: node tools/test-search-normalize.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const { foldKey } = require("../assets/search-normalize.js");
const cases = JSON.parse(readFileSync(new URL("../data/search-normalize-cases.json", import.meta.url), "utf8"));

test("các ca chung với bản Python", () => {
  for (const c of cases) assert.equal(foldKey(c.in), c.out, JSON.stringify(c.in));
});
test("rỗng và null", () => {
  assert.equal(foldKey(null), "");
  assert.equal(foldKey(undefined), "");
});
test("chạy lại trên kết quả không đổi", () => {
  for (const c of cases) assert.equal(foldKey(foldKey(c.in)), foldKey(c.in));
});
