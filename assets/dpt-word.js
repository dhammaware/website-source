/* SPDX-FileCopyrightText: 2026 Devamanussānaṃ
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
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

  // Đề xuất chỉ được khác bản máy ở từng chữ đơn; dấu câu giữ nguyên.
  // Có `pali` (câu Pāli của hàng): chữ gốc phải là chữ nước ngoài, chữ mới phải có trong Pāli của hàng, gần chữ gốc, giữ hoa/thường (wordChange).
  // Không có `pali`: chỉ kiểm cấu trúc và "cách viết khác của chính chữ ấy" (dùng để hiện bản đề xuất khi kiểm lượt hai).
  function checkProposal(base, proposal, pali) {
    if (typeof proposal !== 'string' || !clean(proposal)) return { ok: false, code: 'proposal_required' };
    if (proposal.length > MAX_PROPOSAL) return { ok: false, code: 'proposal_locked' };
    const a = split(base), b = split(proposal), changes = [];
    if (a.length !== b.length) return { ok: false, code: 'proposal_locked' };
    for (let i = 0; i < a.length; i++) {
      if (a[i] === b[i]) continue;
      if (i % 2 === 0) return { ok: false, code: 'proposal_locked' };
      if (pali == null) { if (!isVariant(a[i], b[i])) return { ok: false, code: 'proposal_locked' }; }
      else { const bad = wordChange(a[i], b[i], pali); if (bad) return { ok: false, code: bad, word: a[i] }; }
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
    ['inam', 'I'], ['iyo', 'I'], ['iya', 'i'], ['iyam', 'i'], ['iyo', 'i'], ['inam', 'i'], ['im', 'i'], ['i', 'i'], ['ino', 'i'], ['ina', 'i'], ['ism', 'i'], ['u', 'u'], ['um', 'u'], ['una', 'u'], ['uno', 'u'], ['unam', 'u'],
    // PHỤ (thêm 08/12/2026; chỉ dùng khi các đuôi chính ở trên không cho gốc nào từ dạng ấy; biến cách làm cột 1 khác chữ ở cột 3): -i, -ī, -ā, -u, -ū đủ cách; đuôi -aṃ của giống cái; -ant.
    ['issa', 'i'], ['ussa', 'u'], ['ihi', 'i'], ['ibhi', 'i'], ['isu', 'i'], ['ini', 'i'],
    ['uhi', 'u'], ['usu', 'u'], ['unam', 'u'], ['am', 'A'], ['anam', 'A'], ['ahi', 'A'], ['abhi', 'A'], ['ayam', 'A'], ['aya', 'A'], ['ayo', 'A'],
    ['anto', 'A'], ['antam', 'A'], ['antassa', 'A'], ['antanam', 'A'], ['antena', 'A']];
  const PRIMARY = INFL.findIndex((x) => x[0] === 'issa');   // từ đây là đuôi phụ
  const END = { a: 'a', A: 'ā', i: 'i', I: 'ī', u: 'u' };
  function stemsOf(form, sec, wide) {
    const sk = bare(form), out = [];
    INFL.forEach(([e, cls0], idx) => {
      let cls = cls0;
      if ((idx >= PRIMARY) !== !!sec) return;
      if (!sk.endsWith(e) || sk.length - e.length < 3) return;
      if (e === 'i' && form.endsWith('ī')) cls = 'I';
      if (e === 'a' && form.endsWith('ā')) out.push(form.slice(0, -1) + 'ā');
      // "-āyo", "-āyaṁ" thường là đuôi giống cái (kaññāyo ← kaññā), nên không gợi ý gốc "-āya"; "-ayo", "-ayaṁ" (a ngắn) thì gốc là "-aya"
      // (sañcayo ← sañcaya). Người rà tự gõ (wide) thì nhận cả gốc "-āya"; chữ quá ngắn để là đuôi giống cái (ñāyo ← ñāya) cũng vậy.
      const rest = sk.length - e.length;
      if (cls === 'a' && !wide && rest >= 5 && /āy$/.test(form.slice(0, rest))) return;
      out.push(form.slice(0, form.length - e.length) + END[cls]);
    });
    return out;
  }
  // Gốc chữ của một dạng: đuôi chính trước; chỉ khi không ra gốc nào thì mới xét đuôi phụ.
  const stemsAll = (form, wide) => { const a = stemsOf(form, false, wide); return wide ? a.concat(stemsOf(form, true)) : a.some((x) => x !== form) ? a : a.concat(stemsOf(form, true)); };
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

  // ---- Chữ ứng viên theo chính câu Pāli của hàng (Sư duyệt mẫu 08/12/2026: chọn bừa) ----
  // Mọi so sánh không phân biệt ṃ/ṁ. Hoa/thường của chữ gốc được giữ: Pāli viết thường, tên riêng trong bản dịch viết hoa.
  const nn = (w) => String(w == null ? '' : w).normalize('NFC').replace(/ṃ/g, 'ṁ').replace(/Ṃ/g, 'Ṁ');
  const letters = (w) => bare(w).replace(/[^a-z]/g, '');                // bỏ dấu, gạch nối
  function lev(a, b) {
    const m = a.length, n = b.length; let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  // Kiểu hoa/thường của một đoạn chữ: A = toàn hoa, C = hoa chữ đầu, l = thường.
  const segCase = (s) => (s.length > 1 && s === s.toUpperCase() && s !== s.toLowerCase()) ? 'A' : /^\p{Lu}/u.test(s) ? 'C' : 'l';
  // Đưa chữ Pāli (thường) về đúng kiểu hoa/thường của chữ gốc trong bản dịch.
  function applyCase(base, cand) {
    const bs = String(base).split('-'), cs = String(cand).split('-');
    const one = (b, c) => { const k = segCase(b); return k === 'A' ? c.toUpperCase() : k === 'C' ? c.charAt(0).toUpperCase() + c.slice(1) : c; };
    return bs.length === cs.length ? cs.map((c, i) => one(bs[i], c)).join('-') : one(bs[0], cs.join(''));
  }
  // Mọi chữ gốc có thể có từ câu Pāli: chính dạng trong câu, gốc sau khi bỏ đuôi biến cách, từng phần chữ ghép. → Map(chữ thường → Set(dạng trong câu))
  function poolOf(pali, wide) {
    const pool = new Map(), forms = [...new Set(words(pali).map((f) => nn(f.toLowerCase())))];
    const add = (c, f) => { if (!pool.has(c)) pool.set(c, new Set()); pool.get(c).add(f); };
    const bases = [];
    for (const f of forms) {
      bases.push(f);
      // "iti" dính vào chữ trước: kammāsadhammanti → kammāsadhammaṁ; bhagavāti → bhagavā.
      if (f.length >= 6 && /nti$/.test(f)) bases.push(f.slice(0, -3) + 'ṁ');
      else if (f.length >= 6 && /[āīū]ti$/.test(f)) bases.push(f.slice(0, -2));
    }
    for (const f of new Set(bases)) {
      add(f, f); stemsAll(f, wide).forEach((x) => add(nn(x), f));
      const parts = f.split('-');
      if (parts.length > 1) { add(parts.join(''), f); for (const q of parts) { add(q, f); stemsAll(q, wide).forEach((x) => add(nn(x), f)); } }
      for (let n = 4; n <= f.length - 3; n++) {                            // phần đầu của chữ ghép (saṅghāṭi-patta…)
        const q = f.slice(0, n);
        if (/[aāiīuū]$/.test(q) && f[n] !== 'h' && !/^[aāiīuūeo]/.test(f.slice(n))) add(q, f);
      }
    }
    pool.forms = new Set(forms.concat(bases));
    return pool;
  }
  const maxDist = (bw) => bw.length <= 5 ? 1 : 2;
  // Chữ đúng máy đề nghị cho một chữ trong bản dịch: [{ word (đã đúng hoa/thường), evidence }] gần nhất trước, tối đa 4.
  // Rỗng khi không phải chữ nước ngoài, chữ đã đúng một dạng Pāli của hàng, hoặc không có chữ nào đủ gần. Không đoán thay người rà.
  function candidates(word, pali, marked) {
    const w = clean(word), bw = letters(w);
    if (bw.length < 4 || !(marked || isForeign(w))) return [];
    const pool = poolOf(pali), lw = nn(w.toLowerCase());
    if (pool.has(lw)) return [];                                            // đã viết đúng một dạng trong câu
    const out = [];
    for (const [c, ev] of pool) {
      if (marks(c) < marks(w)) continue;                                    // không bỏ bớt dấu đang có
      if (Math.abs(letters(c).length - bw.length) > 1) continue;           // không cắt cụt hay kéo dài quá một chữ
      const d = lev(bw, letters(c));
      if (d > 1 && /aya$/.test(c) && !pool.forms.has(c)) continue;        // "samayaṁ", "samaye" có ở khắp nơi: không gợi "Samaya" cho "Sanjaya"
      if (d <= maxDist(bw) || key(c) === key(w)) out.push({ word: applyCase(w, c), evidence: [...ev].slice(0, 3), d, n: ev.size });
    }
    // Dạng đã chia đuôi (kimbilo) bị bỏ khi đã có gốc (kimbila) từ cùng dạng ấy: bản dịch viết tên ở gốc.
    const lower = (x) => nn(x.word.toLowerCase());
    for (let i = out.length - 1; i >= 0; i--) {
      const c = lower(out[i]);
      const inflected = /(?:o|[aiu]ṁ)$/.test(c);   // chủ cách, đối cách không bao giờ là gốc: bỏ cả khi gốc cũng có sẵn trong câu
      if (pool.forms.has(c) && out.some((o, j) => j !== i && (inflected ? stemsAll(c, true).some((x) => nn(x) === lower(o)) : !pool.forms.has(lower(o)) && pool.get(lower(o)).has(c)))) out.splice(i, 1);
    }
    out.sort((x, y) => x.d - y.d || y.n - x.n || (x.word < y.word ? -1 : 1));
    return out.slice(0, 4).map(({ word: x, evidence }) => ({ word: x, evidence }));
  }
  // Kiểm một chữ đổi: trả null nếu được, ngược lại mã lỗi.
  //   word_locked: chữ gốc là chữ Việt thường; word_case: sai hoa/thường; word_no_evidence: chữ mới không có trong Pāli của hàng hay quá xa chữ gốc.
  function wordChange(baseWord, to, pali) {
    const b = clean(baseWord), t = nn(clean(to));
    if (!isForeign(b) || letters(b).length < 4) return 'word_locked';
    if (!isOneWord(t)) return 'word_no_evidence';
    const lt = t.toLowerCase(), pool = poolOf(pali, true);
    if (!pool.has(lt)) return 'word_no_evidence';
    if (lev(letters(b), letters(lt)) > 3 && key(b) !== key(lt)) return 'word_no_evidence';
    if (nn(applyCase(b, lt)) !== t) return 'word_case';
    return null;
  }
  // Chữ người rà gõ: đưa về hoa/thường của chữ gốc rồi kiểm. → { word, code } (code rỗng là được)
  function checkTyped(baseWord, typed, pali) {
    const t = nn(clean(typed));
    if (!isOneWord(t)) return { word: t, code: 'word_one' };
    const w = applyCase(baseWord, t.toLowerCase()), code = wordChange(baseWord, w, pali);
    return { word: w, code: code === 'word_case' ? null : code };
  }
  // Chữ nước ngoài chưa được máy nghi mà cột 1 khác (máy bắt sót) hoặc máy sửa chưa trọn: có đề nghị thì true.
  // Dạng trong câu Pāli mà chữ `to` lấy từ đó (cho người kiểm lượt hai).
  function evidenceFor(to, pali) { const ev = poolOf(pali, true).get(nn(to).toLowerCase()); return ev ? [...ev].slice(0, 3) : []; }
  const looksOff = (word, pali, marked) => candidates(word, pali, marked).length > 0;


  // ---- Tô sáng chéo cột 1 (B3, Sư chốt 17/12/2026) ----
  // Những chỗ trong câu Pāli `pali` mà chữ `to` (chữ người rà chọn hoặc gõ) có thể là gốc của: chính dạng đó, dạng chia cách
  // (kimbilo → Kimbila), từng phần của chữ ghép (saṅghāṭi-patta) hoặc phần đầu chữ ghép (saṅghāṭipattacīvara…). Dùng đúng bộ so khớp
  // của gợi ý (`poolOf`), nên chữ nào máy dám gợi ý thì mới được tô; không chắc thì trả mảng rỗng, không tô.
  // Thuần túy, không đụng DOM: trả [{ index (số thứ tự chữ trong words(pali)), form (chữ như trong câu), start, end (vị trí trong chữ) }].
  function matchesIn(to, pali) {
    const t = nn(clean(to));
    if (!isOneWord(t) || letters(t).length < 4) return [];
    const lt = t.toLowerCase(), ev = poolOf(pali, true).get(lt);
    if (!ev) return [];
    const out = [];
    words(pali).forEach((f, index) => {
      const lf = nn(f.toLowerCase());
      if (!ev.has(lf)) return;
      let start = 0, end = f.length;
      if (lf !== lt && !stemsAll(lf, true).some((x) => nn(x) === lt)) {
        // chữ ghép: tô đúng phần khớp (một phần giữa gạch nối, hoặc phần đầu), không thì cả chữ
        const parts = f.split('-');
        let at = 0, hit = null;
        for (const q of parts) {
          const lq = nn(q.toLowerCase());
          if (lq === lt || stemsAll(lq, true).some((x) => nn(x) === lt)) { hit = [at, at + q.length]; break; }
          at += q.length + 1;
        }
        if (hit) [start, end] = hit;
        else if (lf.startsWith(lt) && lt.length < lf.length) end = lt.length;
      }
      out.push({ index, form: f, start, end });
    });
    return out;
  }

  // Đoạn trích câu Pāli ngắn quanh chỗ khớp, cho màn hẹp (320px): giữ trọn chữ khớp, cắt ở ranh giới chữ, thêm … hai đầu khi cắt.
  // Trả { text, matches: [{ start, end }] theo vị trí trong `text` }. Không có chỗ khớp thì lấy phần đầu câu.
  function excerpt(pali, matches, max) {
    const raw = clean(pali), limit = Math.max(20, max || 80);
    // vị trí (trong raw) của từng chữ
    const pos = []; { const re = new RegExp(WORD.source, 'gu'); let m; while ((m = re.exec(raw))) pos.push([m.index, m.index + m[0].length]); }
    const spans = (matches || []).filter((x) => pos[x.index]).map((x) => [pos[x.index][0] + x.start, pos[x.index][0] + x.end]);
    if (raw.length <= limit) return { text: raw, matches: spans.map(([a, b]) => ({ start: a, end: b })) };
    const center = spans.length ? Math.floor((spans[0][0] + spans[0][1]) / 2) : 0;
    let a = Math.max(0, center - Math.floor(limit / 2)), b = Math.min(raw.length, a + limit);
    a = Math.max(0, b - limit);
    // lùi về ranh giới chữ (khoảng trắng); không cắt vào chữ khớp
    if (a > 0) { const sp = raw.indexOf(' ', a); if (sp !== -1 && sp < b) a = sp + 1; }
    if (b < raw.length) { const sp = raw.lastIndexOf(' ', b); if (sp > a) b = sp; }
    // Giữ trọn chữ chứa chỗ khớp đầu tiên (kể cả chữ ghép dài hơn giới hạn): ranh giới khoảng trắng ở trên không được làm rơi nó.
    const first = matches && matches[0] && pos[matches[0].index];
    if (first) { a = Math.min(a, first[0]); b = Math.max(b, first[1]); }
    for (const [x, y] of spans) { if (x < a && y > a) a = x; if (x < b && y > b) b = y; }
    const lead = a > 0 ? '… ' : '', tail = b < raw.length ? ' …' : '';
    return { text: lead + raw.slice(a, b) + tail, matches: spans.filter(([x, y]) => x >= a && y <= b).map(([x, y]) => ({ start: x - a + lead.length, end: y - a + lead.length })) };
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

  root.dptWord = { WORD, MAX_PROPOSAL, clean, split, words, key, isVariant, isOneWord, checkProposal, isForeign, suggest, candidates, wordChange, checkTyped, applyCase, looksOff, evidenceFor, matchesIn, excerpt, rangeLabel, neighborRows };
})(typeof globalThis !== 'undefined' ? globalThis : this);
