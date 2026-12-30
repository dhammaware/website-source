/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
   DhammaSadda Đợt 3 (S3a): bộ chuyển âm Pāli xác định (không AI, không mạng).
   Từ chữ Pāli La-tinh có dấu, tách âm tiết, đánh dấu nặng/nhẹ (garu/lahu), vị trí nhấn, IPA và
   bản nháp gợi ý đọc tiếng Việt. Cùng một chữ luôn cho cùng một kết quả.
   Quy ước đọc chính: truyền thống Tích Lan (Sư chọn). Cấu trúc ba truyền thống có sẵn nhưng chỉ
   truyền thống chính hiện ra; hai truyền thống kia để trống và ẩn cho tới khi đủ điều kiện hội tụ.
   Gợi ý đọc tiếng Việt (hint) chỉ là bản nháp để đối chiếu, KHÔNG dùng để công bố: cách đọc gợi ý
   của DhammaSadda do Tổng Biên tập quyết. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.dwPaliPhonetics = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* Phụ âm: ký hiệu La-tinh -> IPA. Chữ ghép (bật hơi) khai báo riêng để nhận cả cụm. */
  var CONSONANTS = {
    k: "k", kh: "kʰ", g: "g", gh: "gʰ", "ṅ": "ŋ",
    c: "t͡ʃ", ch: "t͡ʃʰ", j: "d͡ʒ", jh: "d͡ʒʰ", "ñ": "ɲ",
    "ṭ": "ʈ", "ṭh": "ʈʰ", "ḍ": "ɖ", "ḍh": "ɖʰ", "ṇ": "ɳ",
    t: "t̪", th: "t̪ʰ", d: "d̪", dh: "d̪ʰ", n: "n̪",
    p: "p", ph: "pʰ", b: "b", bh: "bʰ", m: "m",
    y: "j", r: "ɾ", l: "l", "ḷ": "ɭ", v: "ʋ", s: "s̪", h: "ɦ"
  };
  var DIGRAPH_SECOND = "h"; // chữ thứ hai của mọi chữ ghép bật hơi
  var ASPIRABLE = "kgcjṭḍtdpb";

  /* Nguyên âm: [IPA, dài?]. e và o dài khi âm tiết mở, ngắn khi đóng (xem ipaVowel). */
  var VOWELS = {
    a: ["ə", false], "ā": ["ɑː", true], i: ["ɪ", false], "ī": ["iː", true],
    u: ["u", false], "ū": ["uː", true], e: ["e", null], o: ["o", null]
  };
  var NASAL_MARK = "̃"; // ṃ: mũi hoá nguyên âm đứng trước

  /* Ba truyền thống đọc. Chỉ "sinhala" có bảng; hai truyền thống còn lại để trống và ẩn. */
  var TRADITIONS = {
    sinhala: { visible: true, label: { vi: "Tích Lan", en: "Sri Lanka" }, consonants: CONSONANTS, vowels: VOWELS },
    myanmar: { visible: false, label: { vi: "Miến Điện", en: "Myanmar" }, consonants: null, vowels: null },
    thai: { visible: false, label: { vi: "Thái Lan", en: "Thailand" }, consonants: null, vowels: null }
  };

  /* Chuẩn hoá chữ vào: NFC, chữ thường, bỏ dấu tách âm tiết, ṁ về ṃ. */
  function normalize(word) {
    return String(word == null ? "" : word).normalize("NFC").toLowerCase()
      .replace(/[·.\-'’\s]/g, "").replace(/ṁ/g, "ṃ");
  }

  /* Tách chữ thành các đơn vị: {t:"V"|"C"|"M", s:<ký hiệu>}. Trả null nếu có ký tự lạ. */
  function tokenize(word) {
    var w = normalize(word), out = [], i = 0;
    while (i < w.length) {
      var ch = w[i], nx = w[i + 1];
      if (VOWELS[ch]) { out.push({ t: "V", s: ch }); i += 1; continue; }
      if (ch === "ṃ") { out.push({ t: "M", s: ch }); i += 1; continue; }
      if (nx === DIGRAPH_SECOND && ASPIRABLE.indexOf(ch) >= 0 && CONSONANTS[ch + nx]) {
        out.push({ t: "C", s: ch + nx }); i += 2; continue;
      }
      if (CONSONANTS[ch]) { out.push({ t: "C", s: ch }); i += 1; continue; }
      return null;
    }
    return out;
  }

  /* Tách âm tiết: giữa hai nguyên âm, một phụ âm thuộc về âm tiết sau; từ hai phụ âm trở lên thì
     phụ âm đầu khép âm tiết trước, phần còn lại mở âm tiết sau. ṃ khép âm tiết của nguyên âm đứng trước. */
  function syllabify(word) {
    var tk = tokenize(word);
    if (!tk || !tk.length) return null;
    var nuclei = [];
    tk.forEach(function (x, idx) { if (x.t === "V") nuclei.push(idx); });
    if (!nuclei.length) return null;
    var sylls = [];
    var start = 0;
    for (var n = 0; n < nuclei.length; n++) {
      var v = nuclei[n];
      var nextV = n + 1 < nuclei.length ? nuclei[n + 1] : tk.length;
      var syl = { onset: [], vowel: tk[v].s, nasal: false, coda: [] };
      for (var k = start; k < v; k++) syl.onset.push(tk[k].s);
      var j = v + 1;
      if (j < nextV && tk[j].t === "M") { syl.nasal = true; j += 1; }
      var run = [];
      for (; j < nextV; j++) run.push(tk[j].s);
      if (n + 1 === nuclei.length) { syl.coda = run; start = tk.length; }
      else if (run.length <= 1) { start = nextV - run.length; }
      else { syl.coda = [run[0]]; start = nextV - (run.length - 1); }
      sylls.push(syl);
    }
    return sylls;
  }

  function isLong(syl) { return syl.vowel === "ā" || syl.vowel === "ī" || syl.vowel === "ū"; }
  /* Âm tiết nặng (garu): nguyên âm dài, hoặc đã khép bằng phụ âm hay ṃ. Còn lại là nhẹ (lahu). */
  function isHeavy(syl) {
    return isLong(syl) || syl.vowel === "e" || syl.vowel === "o" ? true : (syl.coda.length > 0 || syl.nasal);
  }
  function isClosed(syl) { return syl.coda.length > 0 || syl.nasal; }

  /* Nhấn: âm tiết áp chót nếu nặng, không thì âm tiết kế trước nó; từ hai âm tiết nhấn âm đầu. */
  function stressIndex(sylls) {
    var n = sylls.length;
    if (n < 2) return 0;
    if (n === 2) return 0;
    return isHeavy(sylls[n - 2]) ? n - 2 : n - 3;
  }

  function ipaVowel(syl, table) {
    var v = table.vowels[syl.vowel];
    var base = v[0];
    if (v[1] === null) base = isClosed(syl) ? base : base + "ː"; // e, o: dài khi mở
    return base + (syl.nasal ? NASAL_MARK : "");
  }
  function ipaSyllable(syl, table) {
    var c = table.consonants;
    return syl.onset.map(function (x) { return c[x]; }).join("") + ipaVowel(syl, table) +
      syl.coda.map(function (x) { return c[x]; }).join("");
  }

  /* ---- Gợi ý đọc tiếng Việt: BẢN NHÁP. Một mẫu duy nhất hiện có là samatha = "xá má thá"
     (chữ thường, có dấu thanh, cách nhau bằng dấu cách). Quy tắc dấu thanh để ở TONE_RULE, đổi một chỗ. ---- */
  var VI_ONSET = {
    k: "c", kh: "kh", g: "g", gh: "gh", "ṅ": "ng", c: "ch", ch: "ch", j: "gi", jh: "gi", "ñ": "nh",
    "ṭ": "t", "ṭh": "th", "ḍ": "đ", "ḍh": "đ", "ṇ": "n", t: "t", th: "th", d: "đ", dh: "đ", n: "n",
    p: "p", ph: "ph", b: "b", bh: "b", m: "m", y: "d", r: "r", l: "l", "ḷ": "l", v: "v", s: "x", h: "h"
  };
  var VI_CODA = { k: "c", g: "c", kh: "c", gh: "c", "ṅ": "ng", c: "t", ch: "t", j: "t", jh: "t", "ñ": "nh",
    "ṭ": "t", "ṭh": "t", "ḍ": "t", "ḍh": "t", "ṇ": "n", t: "t", th: "t", d: "t", dh: "t", n: "n",
    p: "p", ph: "p", b: "p", bh: "p", m: "m" };
  var VI_VOWEL = { a: "a", "ā": "a", i: "i", "ī": "i", u: "u", "ū": "u", e: "ê", o: "ô" };
  var TONE_RULE = "acute-all"; // mẫu samatha: mọi âm tiết có dấu sắc
  var ACUTE = { a: "á", "ê": "ế", "ô": "ố", i: "í", u: "ú" };

  function viSyllable(syl, first) {
    var on = syl.onset.length ? syl.onset[syl.onset.length - 1] : "";
    var v = VI_VOWEL[syl.vowel];
    var onset = on ? VI_ONSET[on] : "";
    // c đổi thành k trước i, ê; g đổi thành gh trước i, ê (chính tả tiếng Việt)
    if ((v === "i" || v === "ê") && onset === "c") onset = "k";
    if ((v === "i" || v === "ê") && onset === "g") onset = "gh";
    var tone = TONE_RULE === "acute-all" ? ACUTE[v] : v;
    var coda = syl.coda.length ? (VI_CODA[syl.coda[syl.coda.length - 1]] || "") : "";
    if (syl.nasal) coda = "m";
    return onset + tone + coda;
  }

  /* Kết quả đầy đủ. opts.tradition (mặc định "sinhala"); opts.stress: có đặt dấu nhấn trong IPA không. */
  function analyze(word, opts) {
    opts = opts || {};
    var name = opts.tradition || "sinhala";
    var table = TRADITIONS[name];
    if (!table || !table.consonants) return null; // truyền thống chưa có bảng
    var sylls = syllabify(word);
    if (!sylls) return null;
    var stress = stressIndex(sylls);
    var parts = sylls.map(function (s, i) {
      var text = s.onset.concat([s.vowel + (s.nasal ? "ṃ" : "")], s.coda).join("");
      return {
        text: text, heavy: isHeavy(s), stressed: i === stress,
        ipa: ipaSyllable(s, table), vi: viSyllable(s, i === 0)
      };
    });
    var ipaDots = parts.map(function (p, i) { return (opts.stress && i === stress && parts.length > 1 ? "ˈ" : "") + p.ipa; }).join(opts.stress ? "." : "");
    return {
      word: normalize(word), tradition: name, syllables: parts,
      syllableText: parts.map(function (p) { return p.text; }).join("·"),
      weights: parts.map(function (p) { return p.heavy ? "garu" : "lahu"; }),
      stressIndex: stress,
      ipa: "/" + ipaDots + "/",
      hintDraft: parts.map(function (p) { return p.vi; }).join(" ")
    };
  }

  function visibleTraditions() {
    return Object.keys(TRADITIONS).filter(function (k) { return TRADITIONS[k].visible; });
  }

  /* So IPA đã lưu với IPA sinh ra: bỏ dấu gạch chéo, dấu chấm và dấu nhấn rồi so chuỗi NFC. */
  function foldIpa(s) { return String(s || "").normalize("NFC").replace(/[\/.ˈ]/g, ""); }
  function compareIpa(stored, generated) {
    if (!stored) return "missing";
    return foldIpa(stored) === foldIpa(generated) ? "match" : "differ";
  }

  return {
    normalize: normalize, tokenize: tokenize, syllabify: syllabify, analyze: analyze,
    visibleTraditions: visibleTraditions, compareIpa: compareIpa, foldIpa: foldIpa,
    TRADITIONS: TRADITIONS
  };
});
