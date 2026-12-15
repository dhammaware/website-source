/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
   DhammaSadda Đợt 3 (S3b): nguyên mẫu nghe thử bằng cách ghép mẫu âm tiết với Web Audio API.
   Chỉ dùng ở trang thử nghiệm /sadda/audio-proto/ (không lập chỉ mục, không nối vào trang công cộng).
   Không theo dõi, không gọi mạng nào ngoài việc đọc tệp mẫu cố định trong /assets/audio-proto/.
   Mẫu âm là âm tổng hợp thử nghiệm của DhammaWare, không phải giọng đọc chính thức. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.dwPaliAudioProto = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var BASE = "/assets/audio-proto/";
  var GAP = 0.03;        // khoảng nghỉ giữa hai âm tiết (giây)
  var STRESS_GAIN = 1.0, PLAIN_GAIN = 0.8;

  /* Lập lịch phát (hàm thuần, kiểm thử được): mỗi âm tiết một mẫu, âm tiết nhấn to hơn một chút. */
  function planWord(analysis, table, startAt) {
    var t = startAt || 0, plan = [], missing = [];
    analysis.syllables.forEach(function (s, i) {
      var key = String(s.text).normalize("NFC");
      var u = table && table.units && table.units[key];
      if (!u) { missing.push(key); return; }
      plan.push({ key: key, offset: u.start, dur: u.dur, when: t, gain: i === analysis.stressIndex && analysis.syllables.length > 1 ? STRESS_GAIN : PLAIN_GAIN });
      t += u.dur + GAP;
    });
    return { plan: plan, missing: missing, total: t - (startAt || 0) };
  }

  /* Tệp âm im lặng cực ngắn (WAV, 1 mẫu) để phát bằng thẻ audio: đưa trình duyệt sang kênh media.
     Dùng tệp cùng nguồn, vì chính sách bảo mật (CSP) của trang không cho địa chỉ data: ở thẻ audio. */
  var SILENT_WAV = BASE + "silent.wav";

  function createPlayer(env) {
    env = env || {};
    var win = env.window || (typeof window !== "undefined" ? window : null);
    var doc = env.document || (typeof document !== "undefined" ? document : null);
    var fetchFn = env.fetch || (win && win.fetch && win.fetch.bind(win));
    var Ctx = env.AudioContext || (win && (win.AudioContext || win.webkitAudioContext));
    var ctx = null, buffer = null, table = null, loading = null, sources = [], silentEl = null;

    function supported() { return !!Ctx && !!fetchFn; }

    /* Mở khoá âm thanh: PHẢI gọi ngay trong thao tác chạm của người đọc. */
    function unlock() {
      if (!supported()) return Promise.reject(new Error("unsupported"));
      try {
        // Safari 16.4 trở lên: khai báo kênh phát để công tắc im lặng không chặn Web Audio
        var nav = win && win.navigator;
        if (nav && nav.audioSession) nav.audioSession.type = "playback";
      } catch (e) { /* bỏ qua */ }
      if (!ctx) ctx = new Ctx();
      // Phát mồi bằng thẻ audio im lặng (cách dự phòng cho Safari cũ và trình duyệt nhúng)
      try {
        if (doc && !silentEl) {
          silentEl = doc.createElement("audio");
          silentEl.src = SILENT_WAV; silentEl.loop = false; silentEl.setAttribute("playsinline", "");
        }
        if (silentEl) { var p = silentEl.play(); if (p && p.catch) p.catch(function () {}); }
      } catch (e2) { /* bỏ qua */ }
      var r = ctx.resume ? ctx.resume() : null;
      try { // phát một mẫu rỗng ngay trong thao tác chạm
        var b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource();
        s.buffer = b; s.connect(ctx.destination); s.start(0);
      } catch (e3) { /* bỏ qua */ }
      return Promise.resolve(r).then(function () { return ctx.state; });
    }

    function decode(ab) {
      return new Promise(function (resolve, reject) { // Safari cũ chỉ có dạng gọi lại
        var p = ctx.decodeAudioData(ab, resolve, reject);
        if (p && p.then) p.then(resolve, reject);
      });
    }
    function getBytes(url) {
      return fetchFn(url, { cache: "no-cache" }).then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        return r.arrayBuffer();
      });
    }

    /* Tải bảng vị trí và tệp mẫu một lần: thử m4a trước, không giải mã được thì thử ogg. */
    function load() {
      if (buffer && table) return Promise.resolve();
      if (loading) return loading;
      loading = fetchFn(BASE + "samples.json", { cache: "no-cache" }).then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        return r.json();
      }).then(function (j) {
        table = j;
        return getBytes(BASE + "samples.m4a").then(decode).catch(function () {
          return getBytes(BASE + "samples.ogg").then(decode);
        });
      }).then(function (b) { buffer = b; }, function (e) { loading = null; throw e; });
      return loading;
    }

    function stop() {
      sources.forEach(function (s) { try { s.stop(); } catch (e) { /* đã dừng */ } });
      sources = [];
    }

    /* Phát một chữ đã phân tích bằng pali-phonetics.js. Trả về Promise<{missing}>. */
    function playWord(analysis) {
      return unlock().then(load).then(function () {
        if (ctx.state === "suspended" || ctx.state === "interrupted") return ctx.resume();
      }).then(function () {
        stop();
        var pl = planWord(analysis, table, ctx.currentTime + 0.05);
        pl.plan.forEach(function (p) {
          var src = ctx.createBufferSource(), g = ctx.createGain();
          src.buffer = buffer; g.gain.value = p.gain;
          src.connect(g); g.connect(ctx.destination);
          src.start(p.when, p.offset, p.dur);
          sources.push(src);
        });
        return { missing: pl.missing };
      });
    }

    if (doc && doc.addEventListener) doc.addEventListener("visibilitychange", function () { if (doc.hidden) stop(); });
    return { supported: supported, unlock: unlock, load: load, playWord: playWord, stop: stop };
  }

  return { planWord: planWord, createPlayer: createPlayer, SILENT_WAV: SILENT_WAV, BASE: BASE };
});
