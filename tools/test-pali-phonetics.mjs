// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
// Kiểm thử assets/pali-phonetics.js. Chạy: node tools/test-pali-phonetics.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { compareAll } from "./pali-phonetics-report.mjs";

const require = createRequire(import.meta.url);
const P = require("../assets/pali-phonetics.js");
const syl = (w) => P.analyze(w).syllableText;

test("chuẩn hoá: chữ hoa, ṁ, dấu tách âm tiết", () => {
  assert.equal(P.normalize("Saṅghāṭi"), "saṅghāṭi");
  assert.equal(P.normalize("kaṁ·sa"), "kaṃsa");
  assert.equal(P.normalize(null), "");
});

test("tách âm tiết: chữ ghép bật hơi là một phụ âm", () => {
  assert.equal(syl("bhagavā"), "bha·ga·vā");
  assert.equal(syl("satipaṭṭhāna"), "sa·ti·paṭ·ṭhā·na");
  assert.equal(syl("kāmacchanda"), "kā·mac·chan·da");
  assert.equal(syl("uddhaccakukkucca"), "ud·dhac·ca·kuk·kuc·ca");
});

test("tách âm tiết: ṃ khép âm tiết, cụm đầu từ giữ ở âm tiết đầu", () => {
  assert.equal(syl("kaṃsa"), "kaṃ·sa");
  assert.equal(syl("byāpāda"), "byā·pā·da");
  assert.equal(syl("taṇhā"), "taṇ·hā");
});

test("nặng và nhẹ (garu, lahu)", () => {
  assert.deepEqual(P.analyze("samatha").weights, ["lahu", "lahu", "lahu"]);
  assert.deepEqual(P.analyze("vipassanā").weights, ["lahu", "garu", "lahu", "garu"]);
  assert.deepEqual(P.analyze("kaṃsa").weights, ["garu", "lahu"]);
});

test("nhấn: áp chót nếu nặng, không thì kế trước; hai âm tiết nhấn âm đầu", () => {
  assert.equal(P.analyze("samatha").stressIndex, 0);
  assert.equal(P.analyze("vipassanā").stressIndex, 1);
  assert.equal(P.analyze("nibbāna").stressIndex, 1);
  assert.equal(P.analyze("dukkha").stressIndex, 0);
  assert.equal(P.analyze("samatha", { stress: true }).ipa, "/ˈs̪ə.mə.t̪ʰə/");
});

test("IPA: các chữ đặc trưng", () => {
  assert.equal(P.analyze("jhāna").ipa, "/d͡ʒʰɑːn̪ə/");
  assert.equal(P.analyze("ñāṇa").ipa, "/ɲɑːɳə/");
  assert.equal(P.analyze("ekaggatā").ipa, "/eːkəggət̪ɑː/"); // e dài khi âm tiết mở
  assert.equal(P.analyze("saṅgha").ipa, "/s̪əŋgʰə/");
});

test("ṃ mũi hoá nguyên âm đứng trước", () => {
  assert.equal(P.analyze("kaṃsa").ipa, "/kə̃s̪ə/");
});

test("xác định: cùng chữ cho cùng kết quả", () => {
  assert.deepEqual(P.analyze("vipassanā", { stress: true }), P.analyze("vipassanā", { stress: true }));
});

test("chữ lạ hoặc rỗng trả null, không ném lỗi", () => {
  assert.equal(P.analyze(""), null);
  assert.equal(P.analyze("xyz"), null);
  assert.equal(P.analyze("k"), null);
});

test("ba truyền thống: chỉ một hiện ra, hai kia ẩn và chưa có bảng", () => {
  assert.deepEqual(P.visibleTraditions(), ["sinhala"]);
  assert.equal(P.analyze("samatha", { tradition: "myanmar" }), null);
  assert.equal(P.analyze("samatha", { tradition: "thai" }), null);
  assert.equal(P.TRADITIONS.myanmar.visible, false);
  assert.equal(P.TRADITIONS.thai.visible, false);
});

test("gợi ý đọc nháp khớp mẫu duy nhất hiện có (samatha)", () => {
  assert.equal(P.analyze("samatha").hintDraft, "xá má thá");
});

test("đối chiếu 30 mục từ: âm tiết khớp hết, lệch IPA chỉ ở ba mục đã biết", () => {
  const rows = compareAll();
  assert.equal(rows.length >= 30, true);
  assert.deepEqual(rows.filter((r) => !r.sylSame).map((r) => r.id), []);
  const notMatch = rows.filter((r) => r.ipaState !== "match").map((r) => r.id + ":" + r.ipaState).sort();
  assert.deepEqual(notMatch, ["attukkamsana:differ", "patibhaga-nimitta:missing", "samatha:differ"].sort().map((x) => x), "danh sách lệch đã đổi");
});
