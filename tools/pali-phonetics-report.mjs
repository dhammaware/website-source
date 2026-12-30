// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
// Báo cáo đối chiếu assets/pali-phonetics.js với các mục từ trong data/sadda/*.json.
// Chỉ đọc và báo, không sửa dữ liệu. Chạy: node tools/pali-phonetics-report.mjs [--json]
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const P = require("../assets/pali-phonetics.js");
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "sadda");

export function compareAll() {
  const rows = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    const a = P.analyze(d.lemma, { stress: false });
    const sylSame = !!a && a.syllableText === (d.syllables || "");
    const ipaState = !a ? "error" : P.compareIpa(d.ipa, a.ipa);
    const hint = d.hint_vi || "";
    rows.push({
      id: d.id, lemma: d.lemma, storedSyllables: d.syllables || "", genSyllables: a ? a.syllableText : "",
      sylSame, storedIpa: d.ipa || "", genIpa: a ? a.ipa : "", ipaState,
      storedHint: hint, draftHint: a ? a.hintDraft : "", hintState: hint ? (hint === a.hintDraft ? "match" : "differ") : "none",
      stress: a ? a.ipa && P.analyze(d.lemma, { stress: true }).ipa : ""
    });
  }
  return rows;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rows = compareAll();
  if (process.argv.includes("--json")) { console.log(JSON.stringify(rows, null, 1)); process.exit(0); }
  const n = (f) => rows.filter(f).length;
  console.log(`Số mục: ${rows.length}`);
  console.log(`Tách âm tiết khớp: ${n((r) => r.sylSame)}/${rows.length}`);
  console.log(`IPA khớp: ${n((r) => r.ipaState === "match")}, lệch: ${n((r) => r.ipaState === "differ")}, thiếu: ${n((r) => r.ipaState === "missing")}`);
  console.log(`Gợi ý đọc có sẵn: ${n((r) => r.storedHint)}; khớp bản nháp: ${n((r) => r.hintState === "match")}`);
  for (const r of rows) {
    if (!r.sylSame) console.log(`- ÂM TIẾT ${r.lemma}: lưu ${r.storedSyllables} | sinh ${r.genSyllables}`);
    if (r.ipaState !== "match") console.log(`- IPA ${r.ipaState} ${r.lemma}: lưu ${r.storedIpa || "(trống)"} | sinh ${r.genIpa}`);
  }
}
