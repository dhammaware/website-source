// SPDX-FileCopyrightText: 2027 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Trang Lịch: mốc An cư phải khớp ngày rằm trong bảng Bố-tát; ngày tự chỉnh được kiểm chặt.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const require = createRequire(import.meta.url), root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8"), json = (p) => JSON.parse(read(p));
const vassa = require("../assets/calendar/vassa.js"), table = json("assets/today/uposatha-days.json"), data = json("assets/calendar/vassa.json");
const next = (iso) => vassa.toIso(vassa.toDay(iso) + 1);

for (const [year, calendars] of Object.entries(data.years)) {
  assert.deepEqual(Object.keys(calendars).sort(), Object.keys(table.calendars).sort());
  for (const [name, d] of Object.entries(calendars)) {
    const full = table.calendars[name].days.filter((e) => e[1] === "full").map((e) => e[0]);
    // nhập Hạ là hôm sau ngày rằm; Tự tứ và cuối mùa Kaṭhina là ngày rằm
    for (const k of ["enter1", "enter2"]) assert.ok(full.map(next).includes(d[k]), `${name} ${k} ${d[k]}`);
    for (const k of ["pavarana1", "pavarana2", "kathinaEnd"]) assert.ok(full.includes(d[k]), `${name} ${k} ${d[k]}`);
    const months = (a, b) => full.filter((x) => x >= a && x <= b).length;
    assert.equal(months(d.enter1, d.pavarana1), 3, `${name}: Hạ trước ba tháng`);
    assert.equal(months(d.enter2, d.pavarana2), 3, `${name}: Hạ sau ba tháng`);
    assert.equal(d.kathinaEnd, d.pavarana2);
    // đại lễ đều là ngày rằm; Āsāḷha là hôm trước ngày nhập Hạ
    for (const [k, v] of Object.entries(d.days)) assert.ok(full.includes(v), `${name} ${k} ${v}`);
    assert.equal(next(d.days.asalha), d.enter1);
    if (d.maghaAlt) assert.ok(full.includes(d.maghaAlt) && d.maghaAlt !== d.days.magha, `${name} maghaAlt`);
    assert.deepEqual(vassa.merge(d, null, +year).changed, {});
  }
}
const base = data.years["2027"].myanmar;
const moved = vassa.merge(base, { pavarana1: "2027-10-16" }, 2027).dates;
assert.equal(moved.kathinaStart, "2027-10-17");
assert.equal(moved.kathinaEnd, "2027-11-14");
for (const bad of ["2028-07-19", "2027-02-30", "x", "2027-11-30"]) assert.equal(vassa.merge(base, { enter1: bad }, 2027).dates.enter1, base.enter1, bad);

// Pha trăng vẽ ở cột trái phải khớp mốc thiên văn đã biết (giờ UTC)
const moon = require("../assets/calendar/moon.js"), at = (iso) => moon.phase(Date.parse(iso));
assert.ok(at("2027-01-07T20:24Z").lit < 0.01, "hắc nguyệt 07/01/2027");
assert.ok(at("2027-01-22T12:17Z").lit > 0.99, "rằm 22/01/2027");
assert.ok(Math.abs(at("2027-01-15T20:34Z").lit - 0.5) < 0.03 && at("2027-01-15T20:34Z").waxing, "thượng huyền 15/01/2027");
assert.ok(Math.abs(at("2027-01-29T10:55Z").lit - 0.5) < 0.03 && !at("2027-01-29T10:55Z").waxing, "hạ huyền 29/01/2027");

// Âm lịch Việt Nam: mốc Tết, tháng nhuận, và khớp bảng Bố-tát (rằm là 14 đến 16 âm, hắc nguyệt là 29, 30 hoặc mồng 1)
const am = (iso) => { const x = require("../assets/calendar/vn-lunar.js").fromSolar(iso); return x.day + "/" + x.month + (x.leap ? "n" : ""); };
for (const [iso, want] of [["2025-01-29", "1/1"], ["2025-07-25", "1/6n"], ["2026-02-17", "1/1"], ["2027-02-06", "1/1"], ["2027-01-08", "1/12"],
  ["2027-09-15", "15/8"], ["2028-01-26", "1/1"], ["2028-06-23", "1/5n"], ["2033-12-22", "1/11n"]]) assert.equal(am(iso), want, "âm lịch " + iso);
for (const e of JSON.parse(readFileSync(new URL("assets/today/uposatha-days.json", root), "utf8")).calendars.vietnam.days) {
  const d = parseInt(am(e[0]), 10);
  if (e[1] === "full") assert.ok(d >= 14 && d <= 16, "rằm " + e[0] + " là " + am(e[0]));
  if (e[1] === "new") assert.ok(d >= 29 || d === 1, "hắc nguyệt " + e[0] + " là " + am(e[0]));
}

const words = ["vi", "en", "zh-hant", "zh-hans"].map((l) => json(`assets/i18n/calendar-${l}.json`));
// fullOf, lunarMonths chỉ dùng cho tên tháng âm lịch ở bản Việt
const keys = (w) => Object.keys(w).filter((k) => k !== "fullOf" && k !== "lunarMonths").sort();
for (const w of words) assert.deepEqual(keys(w), keys(words[0]));
for (const page of ["calendar/", "en/calendar/", "zh-hant/calendar/", "zh-hans/calendar/"]) {
  const html = read(page + "index.html");
  assert.ok(html.includes("/assets/calendar/calendar.js") && !html.includes("noindex") && html.includes(`<link rel="canonical" href="https://dhammaware.org/${page}">`), page);
}
const code = read("assets/calendar/calendar.js");
assert.ok(!code.includes("innerHTML") && !/https?:\/\//.test(code.replaceAll("http://www.w3.org/2000/svg", "")), "trang Lịch không gọi ra ngoài, không ghép HTML");
execFileSync(process.execPath, [new URL("tools/build_calendar.mjs", root).pathname, "--check"], { stdio: "inherit" });


// Tệp .docx sinh tại máy: đủ các phần, CRC đúng (soát bằng zipfile của Python)
const sample = { title: "Thử <&>", sub: "a · b", source: "nguồn", blocks: [{ head: ["A", "B"], rows: [["1", "Puṇṇamī"]] }] };
const docxParts = require("../assets/calendar/docx.js").parts(sample, { paper: "A4", turn: "portrait", name: "Chùa", address: "", note: "", logo: null });
execFileSync("python3", ["-c", "import io,sys,zipfile,xml.dom.minidom as m\nz=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))\nassert z.testzip() is None\n[m.parseString(z.read(n)) for n in z.namelist()]"], { input: Buffer.concat(docxParts.map((p) => Buffer.from(p))) });
const exportCode = read("assets/calendar/export.js");
assert.ok(!exportCode.includes("innerHTML") && !/https?:\/\/|fetch\(|XMLHttpRequest|sendBeacon/.test(exportCode), "in và xuất lịch không gửi gì đi, không ghép HTML");

console.log("Trang Lịch: đạt");
