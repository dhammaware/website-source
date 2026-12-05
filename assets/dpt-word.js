/* SPDX-FileCopyrightText: 2026 Ujudhammo
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
   DhammaPāṭha · khoá câu cột 3: quy tắc thuần dùng CHUNG cho trang tình nguyện viên và Worker (workers/dpt-api).
   Không gọi mạng, không đụng DOM, không dùng AI. */
(function (root) {
  'use strict';
  const MAX_PROPOSAL = 20000;
  const WORD = /([\p{L}\p{M}]+(?:-[\p{L}\p{M}]+)*)/u;
  const clean = (s) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim();
  // Tách câu thành [dấu, chữ, dấu, chữ, …, dấu]: vị trí lẻ là chữ. Chữ có gạch nối (A-la-hán) tính là một chữ.
  const split = (s) => clean(s).split(WORD);
  const words = (s) => split(s).filter((x, i) => i % 2 === 1);
  // Bỏ mọi dấu, đ thành d, chữ thường.
  const bare = (w) => String(w || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[đð]/g, 'd');
  // Khoá so "cách viết khác của chính chữ ấy": bỏ dấu, bỏ h, gộp chữ lặp.
  const key = (w) => bare(w).replace(/[^a-z]/g, '').replace(/h/g, '').replace(/(.)\1+/g, '$1');
  const isVariant = (a, b) => key(a) !== '' && key(a) === key(b);
  const isOneWord = (s) => { const p = split(s); return p.length === 3 && p[0] === '' && p[2] === ''; };

  // Đề xuất chỉ được khác bản máy ở từng chữ đơn, mỗi chữ là cách viết khác của chính nó; dấu câu giữ nguyên.
  function checkProposal(base, proposal) {
    if (typeof proposal !== 'string' || !clean(proposal)) return { ok: false, code: 'proposal_required' };
    if (proposal.length > MAX_PROPOSAL) return { ok: false, code: 'proposal_locked' };
    const a = split(base), b = split(proposal), changes = [];
    if (a.length !== b.length) return { ok: false, code: 'proposal_locked' };
    for (let i = 0; i < a.length; i++) {
      if (a[i] === b[i]) continue;
      if (i % 2 === 0 || !isVariant(a[i], b[i])) return { ok: false, code: 'proposal_locked' };
      changes.push({ i: (i - 1) / 2, from: a[i], to: b[i] });
    }
    if (!changes.length) return { ok: false, code: 'proposal_unchanged' };
    return { ok: true, proposal: b.join(''), changes };
  }

  // ---- Gợi ý chữ đúng từ bản Pāli của chính hàng (rút gọn từ pali_root trong tools/dpt/fix_words.py, chặt hơn) ----
  // Âm tiết tiếng Việt (đã bỏ thanh): chữ Việt thường thì không gợi ý, để không đoán.
  const TONE = /[̣̀́̃̉]/g;
  const toneless = (w) => w.toLowerCase().normalize('NFD').replace(TONE, '').normalize('NFC');
  const ONSET = '(?:ngh|ng|gh|gi|kh|nh|ph|th|tr|ch|qu|[bcdđghklmnprstvx])?';
  const RHYMES = ('a ai ao au ay ac ach am an ang anh ap at ăc ăm ăn ăng ăp ăt âc âm ân âng âp ât âu ây e eo ec em en eng ep et ê êch êm ên ênh êp êt êu ' +
    'i ia ich im in inh ip it iu iêc iêm iên iêng iêp iêt iêu o oa oac oach oai oam oan oang oanh oao oap oat oay oăc oăm oăn oăng oăt oe oen oeo oet oc oi om on ong ooc oong op ot ' +
    'ô ôc ôi ôm ôn ông ôp ôt ơ ơi ơm ơn ơp ơt u ua uân uâng uât uây uc uê uêch uênh ui um un ung uơ up ut uy uya uych uyên uyêt uynh uyt uyu uôc uôi uôm uôn uông uôt ' +
    'ư ưa ưc ưi ưng ưt ưu ươc ươi ươm ươn ương ươp ươt ươu ưm ưn y yêm yên yêng yêt yêu').split(' ').sort((a, b) => b.length - a.length);
  const SYL = new RegExp('^' + ONSET + '(?:' + RHYMES.join('|') + ')$');
  const PALI_MARK = /[āīūṁṃṅñṇṭḍḷ]/;
  function isForeign(w) {
    const low = w.toLowerCase().normalize('NFC');
    if (PALI_MARK.test(low)) return true;
    return low.split('-').some((s) => !(SYL.test(toneless(s)) || s === 'gin' || s === 'gim'));
  }
  // Đuôi biến cách (đã bỏ dấu) và nguyên âm cuối của gốc chữ: như INFL trong fix_words.py.
  const INFL = [['assa', 'a'], ['ehi', 'a'], ['ebhi', 'a'], ['esu', 'a'], ['ena', 'a'], ['ato', 'a'], ['aya', 'a'], ['asmim', 'a'], ['amhi', 'a'], ['asma', 'a'],
    ['anam', 'a'], ['am', 'a'], ['o', 'a'], ['e', 'a'], ['a', 'a'], ['ayam', 'A'], ['aya', 'A'], ['ayo', 'A'], ['ayo', 'i'], ['asu', 'A'], ['iyam', 'I'], ['iya', 'I'],
    ['inam', 'I'], ['iyo', 'I'], ['im', 'i'], ['i', 'i'], ['ino', 'i'], ['ina', 'i'], ['ism', 'i'], ['u', 'u'], ['um', 'u'], ['una', 'u'], ['uno', 'u'], ['unam', 'u']];
  const END = { a: 'a', A: 'ā', i: 'i', I: 'ī', u: 'u' };
  function stemsOf(form) {
    const sk = bare(form), out = [];
    for (let [e, cls] of INFL) {
      if (!sk.endsWith(e) || sk.length - e.length < 3) continue;
      if (e === 'i' && form.endsWith('ī')) cls = 'I';
      if (e === 'a' && form.endsWith('ā')) out.push(form.slice(0, -1) + 'ā');
      if (cls === 'a' && sk.slice(0, sk.length - e.length).endsWith('ay')) continue;
      out.push(form.slice(0, form.length - e.length) + END[cls]);
    }
    return out;
  }
  const marks = (w) => (w.toLowerCase().match(/[āīūṁṃṅñṇṭḍḷàìù]/g) || []).length;
  const same = (a, b) => a.toLowerCase().replace(/ṃ/g, 'ṁ') === b.toLowerCase().replace(/ṃ/g, 'ṁ');
  // → { word: gốc chữ, evidence: [dạng trong câu] } hoặc null khi không chắc.
  function suggest(word, pali, marked) {
    const w = clean(word), k = key(w);
    if (k.length < 4 || !(marked || isForeign(w))) return null;
    const forms = words(pali).map((f) => f.toLowerCase());
    if (forms.some((f) => same(f, w))) return null;                      // chữ đã viết đúng một dạng trong câu
    const found = new Map();
    const add = (cand, form) => {
      if (key(cand) !== k || marks(cand) < marks(w)) return;
      const c = cand.replace(/ṃ/g, 'ṁ');
      if (!found.has(c)) found.set(c, new Set());
      found.get(c).add(form);
    };
    for (const f of forms) stemsOf(f).forEach((s) => add(s, f));
    if (!found.size && k.length >= 5) {                                  // phần đầu của một chữ ghép (saṅghāṭi-patta…)
      for (const f of forms) {
        for (let n = 4; n <= f.length - 3; n++) {
          const p = f.slice(0, n);
          if (/[aāiīuū]$/.test(p) && f[n] !== 'h' && !/^[aāiīuūeo]/.test(f.slice(n))) add(p, f);
        }
      }
    }
    if (found.size !== 1) return null;                                   // không có, hoặc hơn một gốc: không đoán
    const [cand, ev] = [...found][0];
    if (same(cand, w)) return null;
    const out = /^\p{Lu}/u.test(w) ? cand[0].toUpperCase() + cand.slice(1) : cand;
    return { word: out, evidence: [...ev].slice(0, 3) };
  }

  // ---- Số câu theo bản Pāli ----
  const rangeLabel = (ids) => !ids.length ? '' : ids.length === 1 ? ids[0] : ids[0] + '–' + ids[ids.length - 1];
  // Hàng trước, hàng này, hàng sau. Hàng liền kề không có câu Việt (tiêu đề, kệ tóm tắt) thì lấy thêm một hàng nữa.
  function neighborRows(rows, at) {
    const out = [];
    if (rows[at - 1]) { if (!rows[at - 1].hasVi && rows[at - 2]) out.push({ at: at - 2, rel: -1 }); out.push({ at: at - 1, rel: -1 }); }
    out.push({ at, rel: 0 });
    if (rows[at + 1]) { out.push({ at: at + 1, rel: 1 }); if (!rows[at + 1].hasVi && rows[at + 2]) out.push({ at: at + 2, rel: 1 }); }
    return out;
  }

  root.dptWord = { MAX_PROPOSAL, clean, split, words, key, isVariant, isOneWord, checkProposal, isForeign, suggest, rangeLabel, neighborRows };
})(typeof globalThis !== 'undefined' ? globalThis : this);
