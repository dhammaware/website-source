// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
// Kiểm thử phần tính toán của khối danh sách từ riêng (assets/sadda-list.js). Chạy: node tools/test-sadda-list.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { buildModel, cleanClusters } = require("../assets/sadda-list.js");

const words = ["arati", "byapada", "jhana", "kama", "panna"].map((id) => ({ id, lemma: id, meaning: "m", url: "/sadda/" + id + "/" }));
const clusters = [
  { id: "hind", title: "Hindrances", entries: ["byapada", "kama"] },
  { id: "fac", title: "Faculties", entries: ["panna"] },
];
const saved = { arati: "review", byapada: "known", jhana: "review", ghost: "review" };

test("đếm theo trạng thái, bỏ mã không có trong danh sách đã đăng", () => {
  const m = buildModel(saved, words, clusters, { status: "all", topic: "all" });
  assert.deepEqual(m.counts, { all: 3, review: 2, known: 1 });
  assert.deepEqual(m.rows.map((r) => r.word.id), ["arati", "byapada", "jhana"]);
});

test("thứ tự theo danh sách của trang, không theo thứ tự lưu", () => {
  const m = buildModel({ panna: "review", arati: "review" }, words, clusters, { status: "all", topic: "all" });
  assert.deepEqual(m.rows.map((r) => r.word.id), ["arati", "panna"]);
});

test("lọc theo trạng thái", () => {
  assert.deepEqual(buildModel(saved, words, clusters, { status: "known", topic: "all" }).rows.map((r) => r.word.id), ["byapada"]);
  assert.deepEqual(buildModel(saved, words, clusters, { status: "review", topic: "all" }).rows.map((r) => r.word.id), ["arati", "jhana"]);
});

test("lọc theo chủ đề; số đếm không đổi khi lọc", () => {
  const m = buildModel(saved, words, clusters, { status: "all", topic: "hind" });
  assert.deepEqual(m.rows.map((r) => r.word.id), ["byapada"]);
  assert.deepEqual(m.counts, { all: 3, review: 2, known: 1 });
});

test("từ chưa thuộc chủ đề nào chỉ hiện ở Mọi chủ đề", () => {
  assert.equal(buildModel(saved, words, clusters, { status: "all", topic: "fac" }).rows.length, 0);
  assert.ok(buildModel(saved, words, clusters, { status: "all", topic: "all" }).rows.some((r) => r.word.id === "arati"));
});

test("không khớp (B3): hai bộ lọc giao nhau rỗng", () => {
  const m = buildModel(saved, words, clusters, { status: "known", topic: "fac" });
  assert.equal(m.rows.length, 0);
  assert.equal(m.counts.all, 3);
});

test("chủ đề không tồn tại thì không có dòng nào", () => {
  assert.equal(buildModel(saved, words, clusters, { status: "all", topic: "nope" }).rows.length, 0);
  assert.equal(buildModel(saved, words, null, { status: "all", topic: "all" }).rows.length, 3);
});

test("danh sách trống", () => {
  const m = buildModel({}, words, clusters, { status: "all", topic: "all" });
  assert.deepEqual(m.counts, { all: 0, review: 0, known: 0 });
});

test("cleanClusters: chọn đúng ngôn ngữ, bỏ dữ liệu sai dạng", () => {
  const data = { version: 1, clusters: [
    { id: "a", title: { vi: "Một", en: "One" }, entries: ["x", 3, "y"] },
    { id: 5, title: { vi: "Sai", en: "Bad" }, entries: [] },
    { id: "b", title: { vi: "Hai" }, entries: ["z"] },
    null,
  ] };
  assert.deepEqual(cleanClusters(data, "vi"), [{ id: "a", title: "Một", entries: ["x", "y"] }, { id: "b", title: "Hai", entries: ["z"] }]);
  assert.deepEqual(cleanClusters(data, "en"), [{ id: "a", title: "One", entries: ["x", "y"] }]);
  assert.deepEqual(cleanClusters({ version: 2, clusters: [] }, "vi"), []);
  assert.deepEqual(cleanClusters(null, "vi"), []);
  assert.deepEqual(cleanClusters({ version: 1, clusters: "x" }, "vi"), []);
});
