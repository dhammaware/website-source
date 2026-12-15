// SPDX-FileCopyrightText: 2026 Ujudhammo
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
// Kiểm thử assets/pali-audio-proto.js bằng môi trường giả. Chạy: node tools/test-pali-audio-proto.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const P = require("../assets/pali-phonetics.js");
const A = require("../assets/pali-audio-proto.js");
const TABLE = JSON.parse(fs.readFileSync(new URL("../assets/audio-proto/samples.json", import.meta.url), "utf8"));
const WORDS = ["samatha", "vipassanā", "saṅghāṭi", "satipaṭṭhāna", "bhagavā", "kammāsadhamma", "duṭṭha", "ñāṇa", "nibbāna", "dukkha"];

test("bảng mẫu có đủ âm tiết của mười từ khó", () => {
  for (const w of WORDS) assert.deepEqual(A.planWord(P.analyze(w), TABLE, 0).missing, [], w);
});

test("lịch phát: nối tiếp, không chồng, âm tiết nhấn to hơn", () => {
  const pl = A.planWord(P.analyze("vipassanā"), TABLE, 1).plan;
  assert.equal(pl.length, 4);
  for (let i = 1; i < pl.length; i++) assert.ok(pl[i].when >= pl[i - 1].when + pl[i - 1].dur);
  assert.equal(pl[0].when, 1);
  assert.equal(pl[1].gain, 1.0); // vi·PAS·sa·nā: nhấn âm tiết thứ hai
  assert.equal(pl[0].gain, 0.8);
});

test("mẫu nằm gọn trong tệp và không chồng nhau", () => {
  const u = Object.values(TABLE.units).sort((a, b) => a.start - b.start);
  for (let i = 1; i < u.length; i++) assert.ok(u[i].start >= u[i - 1].start + u[i - 1].dur);
});

test("thiếu mẫu thì báo, không ném lỗi", () => {
  const pl = A.planWord(P.analyze("khuppipāsā"), TABLE, 0);
  assert.ok(pl.missing.length > 0);
});

function fakeEnv({ failM4a = false } = {}) {
  const log = { starts: [], resumed: 0, urls: [], audioPlayed: 0 };
  class Ctx {
    constructor() { this.state = "suspended"; this.currentTime = 0; this.destination = {}; }
    resume() { log.resumed++; this.state = "running"; return Promise.resolve(); }
    createBuffer() { return {}; }
    createGain() { return { gain: {}, connect() {} }; }
    createBufferSource() { const s = { connect() {}, start: (...a) => log.starts.push(a), stop() {} }; return s; }
    decodeAudioData(ab) { if (failM4a && ab.tag === "m4a") return Promise.reject(new Error("codec")); return Promise.resolve({ ok: true, tag: ab.tag }); }
  }
  const fetch = (url) => {
    log.urls.push(url);
    if (url.endsWith(".json")) return Promise.resolve({ ok: true, json: () => Promise.resolve(TABLE) });
    return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve({ tag: url.endsWith(".m4a") ? "m4a" : "ogg" }) });
  };
  const win = { navigator: { audioSession: {} } };
  const doc = { createElement: () => ({ setAttribute() {}, play: () => { log.audioPlayed++; return Promise.resolve(); } }), addEventListener() {}, hidden: false };
  return { env: { window: win, document: doc, AudioContext: Ctx, fetch }, log, win };
}

test("phát: mở khoá trong thao tác chạm, đặt kênh playback, phát mồi, lên lịch đủ âm tiết", async () => {
  const { env, log, win } = fakeEnv();
  const p = A.createPlayer(env);
  const r = await p.playWord(P.analyze("samatha"));
  assert.deepEqual(r.missing, []);
  assert.equal(win.navigator.audioSession.type, "playback");
  assert.ok(log.audioPlayed >= 1);
  assert.ok(log.resumed >= 1);
  assert.equal(log.starts.length, 1 + 3); // một mẫu rỗng mở khoá và ba âm tiết
});

test("m4a không giải mã được thì dùng ogg", async () => {
  const { env, log } = fakeEnv({ failM4a: true });
  await A.createPlayer(env).playWord(P.analyze("dukkha"));
  assert.ok(log.urls.some((u) => u.endsWith("samples.ogg")));
});

test("không có Web Audio thì báo không hỗ trợ", async () => {
  const p = A.createPlayer({ window: {}, document: { addEventListener() {} }, fetch: () => {} });
  assert.equal(p.supported(), false);
  await assert.rejects(p.playWord(P.analyze("dukkha")));
});

test("mã không gọi mạng ngoài tệp mẫu cố định, không dùng sendBeacon", () => {
  const src = fs.readFileSync(new URL("../assets/pali-audio-proto.js", import.meta.url), "utf8");
  assert.ok(!/sendBeacon|XMLHttpRequest|https?:\/\//.test(src.replace(/\/\*[\s\S]*?\*\//g, "")));
  assert.ok(src.includes('BASE = "/assets/audio-proto/"'));
});
