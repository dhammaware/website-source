/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
   Trang nghe thử nguyên mẫu (S3b): vẽ mười từ, nối nút nghe với pali-audio-proto.js.
   Mọi chữ đưa vào trang bằng textContent. Không lưu gì, không theo dõi. */
(function () {
  "use strict";
  var WORDS = ["samatha", "vipassanā", "saṅghāṭi", "satipaṭṭhāna", "bhagavā", "kammāsadhamma", "duṭṭha", "ñāṇa", "nibbāna", "dukkha"];
  var T = {
    vi: {
      h: "Nghe thử phát âm Pāli (nguyên mẫu)", lang: "Ngôn ngữ",
      note: "Trang thử nghiệm kỹ thuật, chưa phải tính năng của DhammaSadda. Âm thanh là âm tổng hợp thử nghiệm của DhammaWare để kiểm tra cách ghép âm tiết trên trình duyệt, chưa phải giọng đọc chính thức. Mọi việc diễn ra trên máy của quý vị, không có gì được gửi đi.",
      tip: "Bấm Nghe để phát từ ấy, ghép từng âm tiết. Trang này chỉ để thử cách ghép âm tiết bằng Web Audio. Âm tiết, IPA và gợi ý đọc được tính ngay trên máy từ chữ Pāli. Gợi ý đọc tiếng Việt ở đây là bản nháp, chưa được duyệt chính thức. Nếu không nghe được tiếng, xin kiểm tra âm lượng và công tắc im lặng của máy.",
      listen: "Nghe", listenOf: "Nghe từ ", syl: "Âm tiết", ipa: "IPA", hint: "Gợi ý đọc", draft: "bản nháp",
      weight: "Nặng nhẹ", heavy: "nặng", light: "nhẹ",
      st_ready: "Bấm Nghe để bắt đầu. Lần đầu có thể mất vài giây để tải mẫu âm.", st_load: "Đang tải mẫu âm…", st_play: "Đang phát: ",
      st_err: "Trình duyệt này chưa phát được âm thanh. Quý vị có thể thử mở trang bằng Safari hoặc Chrome.",
      st_miss: "Thiếu mẫu cho: ", back: "Về DhammaSadda"
    },
    en: {
      h: "Pāli pronunciation listening test (prototype)", lang: "Language",
      note: "A technical test page, not yet a DhammaSadda feature. The sound is a synthetic test voice made by DhammaWare to check how syllables are stitched in the browser. It is not the official reading voice. Everything happens on your device; nothing is sent anywhere.",
      tip: "Press Listen to hear the word, stitched syllable by syllable. This page only tests syllable stitching with Web Audio. Syllables, IPA and the reading hint are computed on your device from the Pāli word. The Vietnamese reading hint is a draft, not yet officially approved. If you hear nothing, please check the volume and the silent switch of your device.",
      listen: "Listen", listenOf: "Listen to ", syl: "Syllables", ipa: "IPA", hint: "Reading hint (Vietnamese)", draft: "draft",
      weight: "Weight", heavy: "heavy", light: "light",
      st_ready: "Press Listen to begin. The first time may take a few seconds to load the samples.", st_load: "Loading samples…", st_play: "Playing: ",
      st_err: "This browser could not play the sound. You may try opening the page in Safari or Chrome.",
      st_miss: "Missing samples for: ", back: "Back to DhammaSadda"
    }
  };
  var lang = /^en/i.test(document.documentElement.getAttribute("data-lang") || "") ? "en" : "vi";
  var P = window.dwPaliPhonetics, A = window.dwPaliAudioProto;
  var player = A.createPlayer();
  var $ = function (id) { return document.getElementById(id); };
  var status = $("ap-status");

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function render() {
    var s = T[lang];
    document.documentElement.lang = lang;
    document.title = s.h + " · DhammaSadda";
    $("ap-h").textContent = s.h;
    $("ap-note").textContent = s.note;
    $("ap-tip").textContent = s.tip;
    $("ap-lang-l").textContent = s.lang;
    $("ap-back").textContent = s.back;
    $("ap-vi").setAttribute("aria-pressed", String(lang === "vi"));
    $("ap-en").setAttribute("aria-pressed", String(lang === "en"));
    status.textContent = s.st_ready;
    var list = $("ap-list");
    while (list.firstChild) list.removeChild(list.firstChild);
    WORDS.forEach(function (w) {
      var a = P.analyze(w, { stress: true });
      var li = el("li", "ap-row");
      var word = el("span", "ap-word", w); word.setAttribute("lang", "pi");
      var btn = el("button", "ap-btn", s.listen);
      btn.type = "button"; btn.setAttribute("aria-label", s.listenOf + w);
      btn.addEventListener("click", function () { play(a, w); });
      var dl = el("dl", "ap-meta");
      var syl = el("dd", "ap-syl");
      a.syllables.forEach(function (x, i) {
        if (i) syl.appendChild(document.createTextNode("·"));
        var n = el(x.stressed ? "b" : "span", null, x.text); syl.appendChild(n);
      });
      var rows = [[s.syl, syl], [s.ipa, el("dd", null, a.ipa)],
        [s.weight, el("dd", null, a.syllables.map(function (x) { return x.heavy ? s.heavy : s.light; }).join(" · "))]];
      var hint = el("dd", "ap-hint", a.hintDraft + " "); hint.appendChild(el("small", null, "(" + s.draft + ")"));
      rows.push([s.hint, hint]);
      rows.forEach(function (r) { dl.appendChild(el("dt", null, r[0])); dl.appendChild(r[1]); });
      li.appendChild(word); li.appendChild(btn); li.appendChild(dl);
      list.appendChild(li);
    });
  }

  function play(a, w) {
    var s = T[lang];
    status.textContent = s.st_load;
    // unlock() chạy đồng bộ trong thao tác chạm; phần còn lại nối sau
    player.playWord(a).then(function (r) {
      status.textContent = r.missing.length ? s.st_miss + r.missing.join(", ") : s.st_play + w;
    }, function () { status.textContent = s.st_err; });
  }

  document.documentElement.className += " js";
  $("ap-vi").addEventListener("click", function () { lang = "vi"; render(); });
  $("ap-en").addEventListener("click", function () { lang = "en"; render(); });
  render();
})();
