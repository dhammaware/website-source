// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Kiểm khung "Hôm nay": giờ mặt trời, bảng ngày Bố-tát, chữ đủ bốn ngôn ngữ, và lời hứa không gửi vị trí đi đâu.
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url), root = new URL("../", import.meta.url).pathname;
// kho không khai "type", nên nạp như tệp CommonJS
const sun = require(root + "assets/today/sun-times.js"), upo = require(root + "assets/today/uposatha.js");
const read = p => readFileSync(root + p, "utf8"), json = p => JSON.parse(read(p));
const cities = json("assets/today/cities.json"), table = json("assets/today/uposatha-days.json");

/* Giờ mặt trời */
const at = (id, y, m, d) => { const [lat, lon, zone] = cities[id]; return [sun.localDate(new Date(Date.UTC(y, m - 1, d, 5)), zone), { lat, lon }]; };
const [date, saigon] = at("saigon", 2026, 12, 31);
assert.deepEqual([date.y, date.m, date.d, date.offset], [2026, 12, 31, 420]);
const t = sun.dayTimes(date, saigon, { minutes: 40 }, 1);
assert.ok(Math.abs(t.sunrise - 371) <= 1, "mặt trời mọc ở TP. HCM 31/12 khoảng 06:11");
assert.ok(Math.abs(t.noon - 715) <= 1, "đứng bóng trừ 1 phút khoảng 11:55");
const exact = sun.minutesAt(date, saigon, -0.833);
assert.equal(t.dawn, Math.ceil(exact - 40) + 1, "rạng đông làm tròn lên rồi cộng mức an toàn");
assert.ok(sun.dayTimes(date, saigon, { angle: 12 }, 0).dawn < sun.dayTimes(date, saigon, { angle: 6 }, 0).dawn);
assert.equal(sun.minutesAt({ y: 2027, m: 6, d: 21, offset: 120 }, { lat: 70, lon: 20 }, -6), null, "vùng gần cực: không có giờ thì trả null");
for (const [id, [lat, lon, zone]] of Object.entries(cities)) {
  const day = sun.localDate(new Date("2027-03-20T05:00:00Z"), zone), noon = sun.minutesAt(day, { lat, lon }, null);
  assert.ok(noon > 640 && noon < 860, `đứng bóng ở ${id} phải quanh trưa, đang là ${noon}`);
}
// Chùa, thiền viện: toạ độ hợp lệ, tên kèm địa phương trong ngoặc để tìm theo cả hai
const homes = Object.keys(cities).filter(id => cities[id][3] === "monastery"), names = json("assets/i18n/today-vi.json").cities;
assert.equal(homes.length, 24);
assert.equal(Object.keys(cities)[0], "saigon", "nơi mặc định theo múi giờ là thành phố, không phải chùa");
for (const id of homes) {
  const [lat, lon] = cities[id];
  assert.ok(Math.abs(lat) <= 60 && Math.abs(lon) <= 180, id);
  assert.match(names[id], / \([^)]+\)$/, id);
}

/* Bảng ngày Bố-tát */
for (const [name, cal] of Object.entries(table.calendars)) {
  let last = null;
  for (const [iso, phase, n] of cal.days) {
    const gap = last && upo.toDay(iso) - upo.toDay(last[0]);
    if (last) assert.ok(gap >= (name === "vietnam" ? 1 : 6) && gap <= 9, `${name} ${last[0]} → ${iso}: ${gap} ngày`);
    if (last && name !== "vietnam") assert.deepEqual([last[1], phase].join(), { waxing: "waxing,full", full: "full,waning", waning: "waning,new", new: "new,waxing" }[last[1]]);
    assert.ok(n >= 1 && n <= 30);
    last = [iso, phase];
  }
  // Mỗi ngày trong khoảng bảng có đều phải đọc được
  for (let d = upo.toDay(table.from); d <= upo.toDay(cal.days.at(-1)[0]); d++) {
    const u = upo.describe(table, name, upo.toIso(d));
    assert.ok(u.now && u.now.day >= 1 && u.now.day <= 30 && u.yearBE > 2500, `${name} ${upo.toIso(d)} ${JSON.stringify(u.now)}`);
    if (name !== "vietnam") assert.ok(u.now.day <= 15);
  }
}
const visakha = upo.describe(table, "myanmar", "2027-05-20");
assert.deepEqual([visakha.next[0].inDays, visakha.next[0].phase], [0, "full"]);
assert.equal(upo.describe(table, "myanmar", "2028-06-01"), null, "ngoài bảng thì không đoán");

/* Kỳ tụng giới: mọi ngày rằm và hết trăng trong bảng đều thuộc đúng một mùa */
for (const [name, cal] of Object.entries(table.calendars)) {
  for (const [iso, phase] of cal.days.filter(e => e[0] >= table.from)) {
    const s = upo.season(table, name, iso);
    assert.equal(s.date === iso, phase === "full" || phase === "new", `${name} ${iso}`);
  }
  for (const [id, days] of cal.seasons) assert.ok([8, 10].includes(days.length), `${name} ${id} ${days[0]}: ${days.length} kỳ`);
}
const hemanta = upo.season(table, "myanmar", "2026-12-31");
assert.deepEqual([hemanta.id, hemanta.no, hemanta.total, hemanta.date], ["hemanta", 3, 8, "2027-01-07"]);

/* Chữ đủ bốn ngôn ngữ */
const keys = o => Object.entries(o).flatMap(([k, v]) => typeof v === "object" ? Object.keys(v).map(x => k + "." + x) : [k]).sort();
const vi = json("assets/i18n/today-vi.json");
for (const l of ["en", "zh-hant", "zh-hans"]) assert.deepEqual(keys(json(`assets/i18n/today-${l}.json`)), keys(vi), l);
assert.deepEqual(Object.keys(vi.cities).sort(), Object.keys(cities).sort());
const code = read("assets/today/today-panel.js");
for (const [, key] of code.matchAll(/\btext\.(\w+)/g)) assert.ok(key in vi, "thiếu chữ " + key);
for (const [, key] of code.matchAll(/"(tip[A-Z]\w+)"/g)) assert.ok(key in vi, "thiếu chữ " + key);

/* Trang Chính sách hứa: không gửi đi đâu, chỉ đọc vị trí khi bấm nút */
assert.ok(!/XMLHttpRequest|sendBeacon|innerHTML|watchPosition/.test(code));
// openstreetmap.org chỉ là liên kết ghi công, trang không tự gọi tới
assert.deepEqual([...code.matchAll(/https:\/\/[a-z0-9.-]+/g)].map((m) => m[0]).sort(), ["https://api.open-meteo.com", "https://open-meteo.com", "https://www.openstreetmap.org"]);
assert.equal(code.match(/fetch\(/g).length, 2, "một chỗ tải tệp tĩnh, một chỗ hỏi thời tiết");
/* Thời tiết: mặc định tắt, chỉ hỏi khi đã bật, toạ độ một số lẻ */
assert.ok(/weather: false/.test(code) && /if \(!choice\.weather\) return/.test(code) && /lat\.toFixed\(1\)/.test(code));
assert.equal(code.match(/getCurrentPosition/g).length, 1);
/* Cao độ: đủ mọi nơi, làm tròn 10 m; không tự gọi mạng khi thời tiết tắt */
const heights = json("assets/today/elevation.json").elevation_m;
assert.deepEqual(Object.keys(heights).sort(), Object.keys(cities).sort(), "chạy lại tools/build_today_elevation.py");
for (const [id, m] of Object.entries(heights)) assert.ok(Number.isInteger(m) && m % 10 === 0 && m >= 0 && m < 6000, id);
assert.ok(heights.dalat > 1300 && heights.saigon < 100);
assert.ok(/choice\.weather && reading\(/.test(code));
/* Trang /today/: manifest riêng, không Service Worker, không mã nạp thêm */
const manifest = json("today/manifest.webmanifest"), todayPage = read("today/index.html");
assert.equal(manifest.start_url, "/today/"); assert.equal(manifest.scope, "/today/"); assert.equal(manifest.display, "standalone");
for (const icon of manifest.icons) assert.ok(existsSync(new URL("../" + icon.src.slice(1), import.meta.url)), icon.src);
assert.ok(todayPage.includes('id="today-page"') && todayPage.includes("/today/manifest.webmanifest") && /noindex/.test(todayPage));
assert.ok(!/serviceWorker/.test(code + todayPage));
/* Chùa Theravāda: toạ độ trong khung Việt Nam, mã không trùng, chỉ tải khi mở "Nơi ở" */
const temples = json("assets/today/temples-vn.json");
assert.ok(temples.v === 1 && temples.items.length > 0);
assert.equal(new Set(temples.items.map(x => x.id)).size, temples.items.length);
for (const x of temples.items) assert.ok(x.n && x.p && /^[kx]$/.test(x.t) && x.lat >= 8.18 && x.lat <= 23.39 && x.lon >= 102.14 && x.lon <= 109.47 && x.el % 10 === 0, x.id);
assert.equal(code.split("temples-vn.json").length, 2);
assert.ok(code.includes("if (temples || templesState) return;"), "tải hỏng không được tự thử lại thành vòng lặp");
assert.match(code, /function drawPlace\(today\) \{\s*loadTemples\(\);/);
for (const page of ["index.html", "today/index.html"]) assert.ok(!read(page).includes("temples-vn"), page);
console.log("Khung Hôm nay: đạt");
