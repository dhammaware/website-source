#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""DhammaPāṭha — rà chữ (lớp đính chính L3, không dùng AI).

Đọc từng trang /dpt/<bài>/index.html, tìm trong cột Việt:
  1. Lỗi mã Ð/ð (U+00D0/U+00F0) → Đ/đ.                                       [sửa]
  2. Chữ Pāli viết bằng dấu tiếng Việt (Nalandà, Pùrana) hoặc thiếu dấu (Nalanda):
     chữ không phải âm tiết tiếng Việt, bỏ dấu ra thì trùng một chữ Pāli có trong
     bản Pāli của CHÍNH bài ấy (cho phép đuôi biến cách) → đưa về dạng Pāli.      [sửa]
     Khớp nhiều dạng khác nhau, hoặc chỉ khớp ở bài khác                          [đánh dấu]
  3. Chữ ghép (04/12/2026): hai chữ Việt liền nhau (Màhàpàjapati Gotamì, Maha Cunda) ứng với MỘT chữ ghép
     trong bản Pāli của chính bài (mahāpajāpatigotamī, mahācundo) → cắt chữ ghép đúng chỗ, sửa từng chữ.  [sửa]
     Tên tách theo âm tiết bằng gạch nối (Nan-da-na, ni-rab-bu-da) → trả về một chữ Pāli (Nandana).      [sửa]
  4. Lỗi gõ (04/12/2026): nguyên âm dài viết đôi (Siivaka), ḥ thay h, ba phụ âm liền (Sariputtta):
     sửa lỗi gõ rồi khớp bản Pāli như mục 2.                                                            [sửa]
  5. Từ điển tên riêng, địa danh data/dpt/ten-rieng.tsv (04/12/2026): dòng "duyet" (Sư duyệt) hoặc "may"
     (máy có bằng chứng chữ ghép) → sửa ở mọi bài; "cho", "di-ban" → đánh dấu kèm gợi ý; "giu" → không đụng;
     "theo-bai" (Sư dặn 04/12/2026: sửa đúng theo chữ gốc Pāli ngay trong chính bài, xét ngữ pháp) → tìm tên
     ấy trong bản Pāli của bài đang xét, bỏ đuôi biến cách lấy gốc chữ (kimilo, kimilassa → Kimila; sāvatthiyaṁ
     → Sāvatthī), sửa theo gốc ấy; bài không có chữ gần giống, hoặc có hai gốc ngang nhau → chỉ đánh dấu.
     Tên nước ngoài không khớp chữ Pāli nào mà gần giống một chữ Pāli thì đánh dấu, không để lọt im lặng. [đánh dấu]
Không đụng tới chữ tiếng Việt thật, cách dịch, gạch nối của người dịch.

Chữ gốc luôn giữ trong data-o; rê chuột thấy chữ gốc và bằng chứng. Chạy lại được:
mọi chỗ đã sửa ở lần trước được trả về chữ gốc rồi xét lại từ đầu.

  python3 tools/dpt/fix_words.py <kho website> [--ver <số ?v=>] [--report tệp.tsv] [--dry] [--tu-dien tệp.tsv]
"""
import collections, glob, html, json, os, re, sys, unicodedata

# ---------- âm tiết tiếng Việt ----------
TONES = str.maketrans({c: b for b, cs in {
    "a": "áàảãạ", "ă": "ắằẳẵặ", "â": "ấầẩẫậ", "e": "éèẻẽẹ", "ê": "ếềểễệ", "i": "íìỉĩị",
    "o": "óòỏõọ", "ô": "ốồổỗộ", "ơ": "ớờởỡợ", "u": "úùủũụ", "ư": "ứừửữự", "y": "ýỳỷỹỵ"}.items() for c in cs})
ONSET = r"(?:ngh|ng|gh|gi|kh|nh|ph|th|tr|ch|qu|[bcdđghklmnprstvx])?"
RHYMES = """a ai ao au ay ac ach am an ang anh ap at ăc ăm ăn ăng ăp ăt âc âm ân âng âp ât âu ây
e eo ec em en eng ep et ê êch êm ên ênh êp êt êu i ia ich im in inh ip it iu iêc iêm iên iêng iêp iêt iêu
o oa oac oach oai oam oan oang oanh oao oap oat oay oăc oăm oăn oăng oăt oe oen oeo oet oc oi om on ong ooc oong op ot
ô ôc ôi ôm ôn ông ôp ôt ơ ơi ơm ơn ơp ơt u ua uân uâng uât uây uc uê uêch uênh ui um un ung uơ up ut uy uya uych
uyên uyêt uynh uyt uyu uôc uôi uôm uôn uông uôt ư ưa ưc ưi ưng ưt ưu ươc ươi ươm ươn ương ươp ươt ươu ưm ưn
y yêm yên yêng yêt yêu""".split()
SYL = re.compile(r"^" + ONSET + "(?:" + "|".join(sorted(RHYMES, key=len, reverse=True)) + r")$")

def viet_syllable(w):
    w = w.lower().translate(TONES)
    return bool(SYL.match(w)) or w in ("gi", "gin", "gim")

# ---------- bỏ dấu (dmw-du-lieu-chung 4.3) ----------
SKEL = str.maketrans({"ā": "a", "ī": "i", "ū": "u", "ṁ": "m", "ṃ": "m", "ṅ": "n", "ñ": "n", "ṇ": "n",
                      "ṭ": "t", "ḍ": "d", "ḷ": "l", "đ": "d"})
def skel(w):
    w = unicodedata.normalize("NFC", w.lower()).translate(SKEL).translate(TONES)
    return w.translate(str.maketrans("ăâêôơư", "aaeoou"))

LEGACY = {"à": "ā", "ì": "ī", "ù": "ū"}          # dấu huyền của phông cũ thay gạch ngang
PALI_MARK = set("āīūṁṃṅñṇṭḍḷ")
VN_ONLY = set("ăâêôơưđáảãạắằẳẵặấầẩẫậéẻẽẹếềểễệíỉĩịóỏõọốồổỗộớờởỡợúủũụứừửữựýỳỷỹỵè")
# đuôi biến cách (đã bỏ dấu) được phép giữa chữ Việt và chữ Pāli trong bài
ENDINGS = sorted(["", "m", "a", "am", "o", "e", "ena", "aya", "ya", "ssa", "asa", "ehi", "esu", "su", "nam", "anam",
                  "smim", "mhi", "sma", "ato", "ni", "yo", "ayo", "aye", "ayam", "ika", "iya", "inam", "ino", "ina",
                  "ina", "u", "um", "una", "uno", "unam", "i", "im", "iyam", "inam", "aro", "aram", "ara", "uni",
                  "ani", "ati", "anti", "ti", "ca", "va", "pi", "eva", "nti", "yam", "ye", "yo", "yanam", "yaham",
                  "ka", "ko", "kam", "kassa", "ke", "kanam"], key=len)

WORD = re.compile(r"[A-Za-zÀ-ɏḀ-ỿ]+")
ROMAN = re.compile(r"^(?=[ivxlc]+$)c{0,3}(xc|xl|l?x{0,3})(ix|iv|v?i{0,3})$", re.I)

def fix_d(w):
    return w.replace("Ð", "Đ").replace("ð", "đ")

def is_foreign(w):
    if any(c in VN_ONLY for c in w.lower()): return False
    if any(c in PALI_MARK for c in w.lower()): return True
    return not viet_syllable(w)

class Lex:
    """Chữ Pāli của một bài: bản bỏ dấu → các dạng có dấu."""
    def __init__(self, words):
        self.by = collections.defaultdict(collections.Counter)
        for w in words:
            w = unicodedata.normalize("NFC", w.lower())
            if len(w) >= 3: self.by[skel(w)][w] += 1

    def candidates(self, sk):
        """Dạng Pāli khớp chữ Việt đã bỏ dấu: cả chữ + đuôi biến cách, hoặc thay nguyên âm cuối
        bằng đuôi biến cách (Sāriputta ↔ sāriputto, Magadha ↔ magadhesu)."""
        out = collections.Counter()
        if len(sk) < 3: return out
        bases = [(sk, ENDINGS)]
        if sk[-1] in "aiu":
            bases.append((sk[:-1], [e for e in ENDINGS if e and e[0] in "aeiou"]))
        for base, ends in bases:
            for e in ends:
                for form, n in self.by.get(base + e, {}).items():
                    if len(form) >= len(sk) - 1: out[(form, e)] += n
        if not out and len(sk) >= 7:                 # tên là phần đầu của một chữ ghép Pāli (Bhesakaḷā-vane)
            if not hasattr(self, "_pre"):
                self._pre = collections.defaultdict(list)
                for k in self.by:
                    if len(k) >= 7: self._pre[k[:7]].append(k)
            for k in self._pre.get(sk[:7], []):
                if k.startswith(sk) and len(k) >= len(sk) + 3:
                    for form, n in self.by[k].items(): out[(form, "+")] += n
        return out

    def near(self, sk, k=3):
        """Chữ Pāli gần nhất (khác 1 chữ cái; chữ dài từ 8 chữ cái: khác tối đa 2), để gợi ý khi không khớp được:
        chỉ đánh dấu, không sửa. So cả gốc chữ (bỏ đuôi biến cách) để Vāsaṭṭha gặp vāseṭṭho."""
        if not hasattr(self, "_buck"):
            self._buck = collections.defaultdict(list)
            for k2 in self.by:
                if len(k2) >= 5: self._buck[k2[:1]].append(k2)
        maxd = 1 if len(sk) < 8 else 2
        base = sk[:-1] if sk[-1:] in "aiu" else sk
        hits = []
        for h in self._buck.get(sk[:1], []):
            if abs(len(h) - len(sk)) > maxd + 3: continue
            d = lev(sk, h, maxd)
            for e in STEM_END:
                if d > 0 and h.endswith(e) and len(h) - len(e) >= 4:
                    d = min(d, lev(base, h[:len(h) - len(e)], maxd))
            if d <= maxd: hits.append((d, -sum(self.by[h].values()), h))
        out = []
        for _, _, h in sorted(hits):
            f = self.by[h].most_common(1)[0][0]
            f = f[0].upper() + f[1:]
            if f not in out: out.append(f)
        return out[:k]

STEM_END = ("o", "a", "am", "assa", "ena", "e", "aya", "ani", "i", "im", "ino", "ina", "u", "um", "una")

def lev(a, b, maxd):
    """Khoảng cách sửa chữ (Levenshtein), dừng sớm khi vượt maxd."""
    if abs(len(a) - len(b)) > maxd: return maxd + 1
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i] + [0] * len(b)
        for j, cb in enumerate(b, 1):
            cur[j] = min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb))
        if min(cur) > maxd: return maxd + 1
        prev = cur
    return prev[-1]

def build_form(tok, form, ending=""):
    """Chữ đúng = chữ của dạng Pāli ở cùng vị trí. Nguyên âm CUỐI chữ luôn theo người dịch (à → ā),
    vì trong Pāli nó đổi theo biến cách (Ānanda / Ānandā / Ānando)."""
    low = tok.lower()
    out = []
    for i, t in enumerate(low):
        p = form[i] if i < len(form) else t
        if i == len(low) - 1 and skel(t) in "aiu":
            out.append(LEGACY.get(t, t if t in "āīū" else skel(t)))
        elif i == len(low) - 1 and skel(p) != skel(t):
            out.append(t)
        else:
            out.append(p)
    s = "".join(out)
    return s[0].upper() + s[1:] if tok[0].isupper() else s

def agrees(tok, new):
    """Chỗ nào người dịch đã ghi dấu (gạch ngang, dấu chấm, hoặc dấu huyền của phông cũ) thì dạng mới cũng phải có dấu."""
    for t, n in zip(tok.lower(), new.lower()):
        if (t in PALI_MARK or t in LEGACY) and n not in PALI_MARK: return False
    return True

# ---------- lỗi gõ (04/12/2026) ----------
TYPO = [(re.compile("ii"), "ī"), (re.compile("uu"), "ū"), (re.compile("aa(?=.)"), "ā"),   # "aa" cuối chữ: không chắc, để đánh dấu
        (re.compile("ḥ"), "h"), (re.compile(r"([bcdghjklmnprstvy])\1\1"), r"\1\1")]

def untypo(tok):
    """Sửa lỗi gõ chắc chắn không phải dị bản: Siivaka → Sīvaka, Raṭṭḥapāla → Raṭṭhapāla, Sariputtta → Sariputta."""
    out = tok
    for rx, rep in TYPO:
        out = rx.sub(rep, out)
    if out[:1] == "ī" and tok[:1] == "I": out = "Ī" + out[1:]
    if out[:1] == "ū" and tok[:1] == "U": out = "Ū" + out[1:]
    if out[:1] == "ā" and tok[:1] == "A": out = "Ā" + out[1:]
    return out

# ---------- gốc chữ Pāli theo bài (04/12/2026) ----------
# đuôi biến cách (bỏ dấu) → nguyên âm cuối của gốc chữ. Dài trước, ngắn sau.
INFL = [("assa", "a"), ("ehi", "a"), ("ebhi", "a"), ("esu", "a"), ("ena", "a"), ("ato", "a"), ("aya", "a"),
        ("asmim", "a"), ("amhi", "a"), ("asma", "a"), ("anam", "a"), ("am", "a"), ("o", "a"), ("e", "a"), ("a", "a"),
        ("ayam", "A"), ("aya", "A"), ("ayo", "A"), ("ayo", "i"), ("asu", "A"),
        ("iyam", "I"), ("iya", "I"), ("inam", "I"), ("iyo", "I"), ("im", "i"), ("i", "i"),
        ("ino", "i"), ("ina", "i"), ("ism", "i"), ("u", "u"), ("um", "u"), ("una", "u"), ("uno", "u"), ("unam", "u")]
INFL.sort(key=lambda x: -len(x[0]))

def stems_of(form):
    """Các gốc chữ có thể của một dạng Pāli (có dấu): [(gốc không nguyên âm cuối, loại nguyên âm cuối)]."""
    sk = skel(form)
    out = []
    for e, cls in INFL:
        if sk.endswith(e) and len(sk) - len(e) >= 3:
            if e == "i" and form.endswith("ī"): cls = "I"
            if e == "a" and form.endswith("ā"):                    # -ā: giống cái số ít hay giống đực số nhiều
                out.append((form[:len(form) - 1], "A"))
            if cls == "a" and sk[:len(sk) - len(e)].endswith("ay"): continue   # -ayo, -aye là số nhiều gốc i (thapatayo)
            out.append((form[:len(form) - len(e)], cls))
    return out

SAME = [set("aeiou"), set("bv"), set("kg"), set("td"), set("pb"), set("cj"), set("mn")]

def near_ok(a, b, d):
    """Tên người dịch (a) và gốc chữ Pāli (b), đã bỏ dấu, cách nhau d chữ cái. Nhận khi:
    - khác 1 chữ cái: đổi nguyên âm, đổi phụ âm cùng nhóm (b/v, k/g, t/d, p/b, c/j, m/n), thêm/bớt một chữ cái;
    - khác 2 chữ cái: chỉ khi mỗi chỗ khác là "mềm": đổi nguyên âm, phụ âm cùng nhóm, thêm/bớt h bật hơi,
      thêm/bớt phụ âm đôi (kk/k), hoặc lặp một âm tiết (Sàvavatthì → sāvatthī).
    Không nhận đổi phụ âm khác hẳn (Upamanna → upapanna)."""
    import difflib
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == "equal": continue
        x, y = a[i1:i2], b[j1:j2]
        if tag == "replace":
            if len(x) == len(y) and all(c1 == c2 or any({c1, c2} <= g for g in SAME) for c1, c2 in zip(x, y)): continue
            if x.replace("h", "") == y.replace("h", ""): continue
            return False
        z, ctx = (x, a) if tag == "delete" else (y, b)
        i0 = i1 if tag == "delete" else j1
        if d <= 1 and len(z) == 1: continue
        if z == "h": continue
        if len(z) == 1 and (ctx[i0 - 1:i0] == z or ctx[i0 + 1:i0 + 2] == z): continue      # phụ âm đôi
        if len(z) >= 2 and (ctx[i0 - len(z):i0] == z or ctx[i0 + len(z):i0 + 2 * len(z)] == z): continue  # lặp âm tiết
        return False
    return True

LOOSE = [set("tkl"), set("pbmv"), set("lr"), set("ndt"), set("ckg")]

def loose_ok(a, b):
    """Khác đúng một phụ âm, hai phụ âm gần nhau (t/k/l, p/b/m/v, l/r): lỗi gõ hay khác ấn bản."""
    if len(a) != len(b): return False
    diff = [(i, x, y) for i, (x, y) in enumerate(zip(a, b)) if x != y]
    if len(diff) != 1: return False
    i, x, y = diff[0]
    if {x, y} & {"h"} and i and a[i - 1] == (y if x == "h" else x): return True   # bh/bb, ṇh/ṇṇ
    return any({x, y} <= g for g in LOOSE)

VERB_END = ("eyya", "eyyam", "eyyum", "ati", "anti", "eti", "enti", "tva", "ssati", "ssanti", "tum", "ami", "ama", "atha", "etha", "esi", "imsu", "asi", "kato", "kata", "gato", "gata")

PDF = collections.Counter()   # chữ Pāli (bỏ dấu) → số bài có chữ ấy; chữ thường gặp (upapanno, pasāritaṁ) không phải tên riêng
PDF_MAX = 12
_PRE = {}
def pdf_pre():
    if _PRE.get("n") != len(PDF):
        _PRE.clear(); _PRE["n"] = len(PDF); _PRE["s"] = {k[:5] for k in PDF if len(k) >= 7}
    return _PRE["s"]

def pieces(form, base, tv):
    """Gốc chữ của một dạng Pāli, kèm phần của chữ ghép (pen = 0.5):
    phần sau (assaji-punabbasuke → punabbasuk) và phần trước (samaṇamuṇḍikā-putto → samaṇamuṇḍik)."""
    out = [(st, cls, 0) for st, cls in stems_of(form)]
    if len(base) < 7: return out
    for st, cls in list(stems_of(form)):
        for i in range(3, len(st) - 6):
            out.append((st[i:], cls, 0.5))
    for j in range(len(base) - 1, len(base) + 2):
        if 7 <= j and len(form) - j >= 4:
            p, rest = form[:j], skel(form[j:])
            if rest[:1] == "h" or skel(form[j - 1:j + 1]) in ("kk", "tt", "dd", "pp", "bb", "gg", "cc", "jj", "nn", "mm", "ll", "ss"):
                continue                                           # không cắt giữa phụ âm đôi hay phụ âm bật hơi
            rs = [rest] + ([rest[1:]] if rest[:1] in "aeiou" else [])
            if not any(len(r) >= 4 and (r in PDF or (len(r) >= 5 and r[:5] in pdf_pre())) for r in rs):
                continue                                           # phần sau phải là chữ Pāli có thật (putto, dvārāya)
            if skel(p)[-1:] in tuple("aiu"): p = p[:-1]
            out.append((p, None, 0.5))
    return out

def long_vowels(w):
    """Dài/ngắn của từng nguyên âm: 'L' (ā ī ū, à ì ù của phông cũ) hay 'S'."""
    w = unicodedata.normalize("NFC", w.lower())
    return "".join("L" if c in "āīūàìù" else "S" for c in w if skel(c) in tuple("aiu"))

def pali_root(tok, lex):
    """Tên người dịch viết → gốc chữ Pāli của chính bài. → (dạng mới, [dạng làm bằng chứng]) | ("mo", [...]) | None."""
    sv = skel(tok)
    if len(sv) < 6 or sv[-1] not in "aiuoe": return None                                  # chữ ngắn (Nitha, Ninka) dễ trùng chữ thường
    base = sv[:-1] if sv[-1] in "aiu" else sv
    tv = sv[-1] if sv[-1] in "aiu" else ""
    maxd = 2
    score = collections.defaultdict(lambda: [9, 0, collections.Counter(), collections.Counter()])
    for k, forms in lex.by.items():
        inner = len(base) >= 7 and base[:5] in k[3:]                  # tên nằm ở phần sau chữ ghép (assaji-punabbasuke)
        if not inner and (k[:1] != sv[:1] or abs(len(k) - len(sv)) > maxd + 5): continue
        for form, n in forms.items():
            if skel(form).endswith(VERB_END): continue             # dạng động từ (pasāreyya, bhujati): không phải tên
            for st, cls, pen in pieces(form, base, tv):
                d = lev(base, skel(st), maxd)
                if d > maxd or (pen and d > 1): continue
                if "sutt" in skel(st) and "sutt" not in base: continue     # tên bài kinh (nigaṇṭhasutta)
                soft = near_ok(base, skel(st), d)
                known = skel(st) in td_names()                     # gốc đã là tên riêng trong từ điển (Jetavana, Anāthapiṇḍika)
                if not soft and not (d == 1 and len(base) >= 7 and (known or loose_ok(base, skel(st)))):
                    continue                                       # tên dài khác một phụ âm gần (Koṭṭhita/koṭṭhika): theo bản Pāli
                if (pen or not soft) and not known and PDF.get(skel(form), 0) > PDF_MAX: continue
                rec = score[skel(st)]
                if d + pen < rec[0]: rec[0] = d + pen
                rec[1] += n; rec[2][(st, cls)] += n; rec[3][form] += n
    if not score: return None
    best = min(score.values(), key=lambda r: (r[0], -r[1]))
    ties = [r for r in score.values() if r[0] == best[0] and r is not best and r[1] >= 0.5 * best[1]]
    ev = [f for f, _ in best[3].most_common(3)]
    if ties: return ("mo", ev + [f for r in ties for f, _ in r[3].most_common(1)])
    # loại gốc chữ: theo dạng xuất hiện nhiều nhất; nguyên âm dài khi có đuôi giống cái (ā, ī)
    cls_n = collections.Counter()
    for (st, cls), n in best[2].items():
        if cls: cls_n[cls] += n
    if not cls_n: cls_n[{"": "a"}.get(tv, tv)] = 1                  # chỉ có phần trước chữ ghép: theo nguyên âm người dịch
    stem = max(best[2].items(), key=lambda kv: (kv[0][1] is not None, kv[1]))[0][0]
    top = cls_n.most_common(2)
    if len(top) > 1 and top[1][1] == top[0][1]:
        pair = {top[0][0], top[1][0]}
        if pair == {"a", "A"}:                                     # theo người dịch: Setavyà → ā, Kosala → a
            cls_n["A" if tok[-1].lower() in "àā" else "a"] += 1
        else:
            return ("mo", ev)                                      # hai loại gốc ngang nhau (thapatayo: -ā hay -i)
    cls = cls_n.most_common(1)[0][0]
    if cls == "a" and tv == "a" and tok[-1].lower() in "àā" and any(skel(f).endswith(("a", "aya", "ayam")) and f.endswith(("ā", "āya", "āyaṁ")) for f in best[3]):
        cls = "A"                                                  # người dịch ghi dài và bản Pāli có dạng ā: giống cái
    end = {"a": "a", "A": "ā", "i": "i", "I": "ī", "u": "u"}[cls]
    if tv and skel(end) != tv:                                    # nguyên âm cuối khác hẳn người dịch: không chắc
        return ("mo", ev)
    new = unicodedata.normalize("NFC", stem.lower() + end)
    if best[0] % 1 and long_vowels(new)[:1] != long_vowels(tok)[:1]:
        return ("mo", ev)                                          # chỉ khớp phần chữ ghép mà nguyên âm đầu khác dài ngắn (kāpilavatthavānaṁ)
    new = new[0].upper() + new[1:] if tok[0].isupper() else new
    return (new, ev)

# ---------- từ điển tên riêng, địa danh (04/12/2026) ----------
TD = {}            # khoá (chữ Việt đúng như người dịch viết, chữ thường, bỏ gạch nối) → dict(pali, trang_thai, loai, bai, ghi_chu)
TD_FIX = ("duyet", "may")

_NAMES = {}
def td_names():
    """Gốc chữ (bỏ dấu, bỏ nguyên âm cuối) của các tên Pāli đã chắc trong từ điển."""
    if _NAMES.get("n") != len(TD):
        out = set()
        for r in TD.values():
            if r.get("trang_thai") in TD_FIX and r.get("pali"):
                k = skel(r["pali"].replace("-", ""))
                out.add(k[:-1] if k[-1:] in "aiu" else k)
        _NAMES.clear(); _NAMES["n"] = len(TD); _NAMES["s"] = out
    return _NAMES["s"]

def td_key(s):
    """Khoá = đúng cách người dịch viết (chữ thường, bỏ gạch nối): Kosalà và Kosala là hai dòng khác nhau."""
    return re.sub(r"[\s\-–]+", "", unicodedata.normalize("NFC", s.lower()))

def load_td(path):
    TD.clear()
    if not path or not os.path.exists(path): return
    with open(path, encoding="utf-8") as f:
        head = None
        for line in f:
            if not line.strip() or line.startswith("#"): continue
            cols = line.rstrip("\n").split("\t")
            if head is None: head = cols; continue
            row = dict(zip(head, cols + [""] * (len(head) - len(cols))))
            if row.get("viet") and row.get("trang_thai"):
                TD[td_key(row["viet"])] = row

def load_entities(path):
    """Bảng thực thể chuẩn (thuc-the.tsv): mỗi cách viết sai của một thực thể đã chắc (may, duyet) thành một dòng tạm
    của từ điển, chỉ thêm khi từ điển tên riêng chưa có chữ ấy. Sửa chỉ khi bản Pāli của chính bài có chữ đó (xem td_decide)."""
    if not path or not os.path.exists(path): return
    head = None
    with open(path, encoding="utf-8") as f:
        for line in f:
            if not line.strip() or line.startswith("#"): continue
            cols = line.rstrip("\n").split("\t")
            if head is None: head = cols; continue
            r = dict(zip(head, cols + [""] * (len(head) - len(cols))))
            if r.get("trang_thai") not in TD_FIX or not r.get("pali_chuan"): continue
            for v in filter(None, r.get("cach_viet", "").split("|")):
                k = td_key(v)
                if k in TD or k == td_key(r["pali_chuan"]): continue
                TD[k] = {"viet": v, "pali": r["pali_chuan"], "trang_thai": "may", "nguon": "thuc-the", "bai": r.get("bai_mau", "").split(" ")[0]}

def _in_sutta(pali, lex):
    s = unicodedata.normalize("NFC", pali.lower())
    for form, end in lex.candidates(skel(s)):
        if end == "+": continue
        stem = form[:len(form) - len(end)] if end else form
        if form == s or skel(stem) == skel(s) or skel(stem) == skel(s)[:-1]: return True
    return False

def td_form(tok, pali):
    """Dạng trong từ điển, giữ chữ hoa đầu như người dịch viết."""
    pali = unicodedata.normalize("NFC", pali)
    return pali[0].upper() + pali[1:] if tok[:1].isupper() else pali[0].lower() + pali[1:]

def td_decide(tok, lex=None):
    row = TD.get(td_key(tok))
    if not row: return None
    st, new = row["trang_thai"], td_form(tok, row.get("pali", "")) if row.get("pali") else ""
    if st == "giu": return ("giu",)
    if st == "theo-bai" and lex is not None:
        r = pali_root(tok, lex)
        if r is None:
            return ("nghi", "", "theobai0", [])
        if r[0] == "mo":
            return ("nghi", " / ".join(r[1][:4]), "theobai?", r[1][:4])
        return None if r[0] == tok else ("sua", r[0], "theobai", r[1])
    if row.get("nguon") == "thuc-the" and new and new != tok:
        # đổi đuôi (Visākha/Visākhā, Udāya/Udāyi, Sumana/Sumanā) có thể là hai người khác nhau: chỉ đánh dấu
        if lex is not None and _in_sutta(row["pali"], lex) and new[-1:].lower() == tok[-1:].lower():
            return ("sua", new, "thucthe", [row.get("bai", "")] if row.get("bai") else [])
        return ("nghi", new, "thucthe", [row.get("bai", "")] if row.get("bai") else [])
    if st in TD_FIX and new and new != tok:
        return ("sua", new, "tudien", [row.get("bai", "")] if row.get("bai") else [])
    if st in ("cho", "di-ban") and new and new != tok:
        return ("nghi", new, "diban" if st == "di-ban" else "tudien", [row.get("bai", "")] if row.get("bai") else [])
    return None

def decide0(tok, lex, glex):
    """→ (loại, chữ đúng, phạm vi, bằng chứng) hoặc None.
    Sửa khi: có ít nhất một dạng trong bản Pāli của chính bài, và trong cả kho chỉ có MỘT cách viết
    (hoặc cách viết ấy chiếm ≥ 95% số lần). Ngược lại chỉ đánh dấu."""
    if len(tok) < 3 or ROMAN.match(tok) or not is_foreign(tok): return None
    sk = skel(tok)
    legacy = any(ch in LEGACY for ch in tok.lower())
    def forms_of(L):
        f = collections.defaultdict(lambda: [0, collections.Counter()])
        for (form, e), n in L.candidates(sk).items():
            new = build_form(tok, form, e)
            if skel(new) != sk or not agrees(tok, new): continue
            f[new][0] += n; f[new][1][form] += n
        return f
    here, every = forms_of(lex), forms_of(glex)
    if not every:
        if legacy:                                 # có dấu phông cũ mà không khớp: đánh dấu (cả chữ thường)
            near = glex.near(sk)
            return ("nghi", " / ".join(near), "gan", near) if near else ("nghi", "", "khong", [])
        return None
    total = sum(v[0] for v in every.values())
    every = {k: v for k, v in every.items() if v[0] >= 0.10 * total}   # bỏ dạng hiếm (< 10%)
    if tok in every:
        return None                                # người dịch đã viết đúng một dạng có trong Pāli
    total = sum(v[0] for v in every.values())
    best, (n, ev) = max(every.items(), key=lambda kv: kv[1][0])
    evid = [f for f, _ in ev.most_common(3)]
    if best == tok: return None
    # chữ thường ngắn, không dấu (nana, kaya) dễ trùng chữ khác: chỉ đánh dấu
    # chữ ngắn (≤ 4 chữ cái) dễ trùng chữ khác (nana / nānā / ñāṇa): chữ thường thì chỉ đánh dấu;
    # chữ hoa có dấu phông cũ (Mahà) sửa khi một cách viết chiếm ≥ 95% cả kho
    short = len(tok) <= 4
    if n >= 0.95 * total and not (short and tok.islower()):
        if best in here and (legacy or tok[0].isupper() or len(every) == 1):
            return ("sua", best, "bai", evid)
        if legacy and (not short or tok[0].isupper()):   # dấu huyền của phông cũ: chắc chắn là chữ Pāli viết sai
            return ("sua", best, "kho", evid)
    alts = sorted(every, key=lambda k: -every[k][0])
    alts = [a for a in alts if a != tok][:4]
    if not alts: return None
    return ("nghi", " / ".join(alts), "bai" if best in here else "kho", evid)

def decide(tok, lex, glex):
    """decide0 + lỗi gõ + từ điển + không để tên lạ lọt im lặng (04/12/2026)."""
    if len(tok) < 3 or ROMAN.match(tok): return None
    td = td_decide(tok, lex)
    if td and td[0] == "giu": return None
    row = TD.get(td_key(tok), {})
    if td and row.get("nguon") == "su" and row.get("trang_thai") == "duyet": return td   # Sư đã chốt từng chữ: đứng trên bằng chứng máy tìm
    res = decide0(tok, lex, glex)
    if res and res[0] == "sua": return res               # bằng chứng ngay trong bản Pāli: giữ như cũ
    if td: return td                                     # từ điển: sửa (duyet/may) hoặc gợi ý (cho/di-ban)
    fixed = untypo(tok)
    if fixed != tok and is_foreign(tok):
        sk = skel(fixed)
        if lex.candidates(sk) or glex.candidates(sk):
            r2 = decide0(fixed, lex, glex)
            if r2 and r2[0] == "sua":
                return ("sua", r2[1], "go", r2[3])
            if r2 is None:                               # sau khi sửa lỗi gõ, chữ đã đúng một dạng trong Pāli
                return ("sua", fixed, "go", [fixed.lower()])
    if res: return res
    # tên lạ (chữ hoa, không phải âm tiết Việt) không khớp chữ Pāli nào: đánh dấu nếu gần giống một chữ Pāli
    if (tok[0].isupper() and len(tok) >= 5 and is_foreign(tok)
            and not glex.candidates(skel(tok)) and not glex.candidates(skel(fixed))):
        near = lex.near(skel(tok)) or glex.near(skel(tok))
        if near:
            return ("nghi", " / ".join(near), "gan", near)
    return None

# ---------- chữ ghép và tên tách gạch nối (04/12/2026) ----------
COMMON = set()       # chuỗi gạch nối có mặt ở nhiều bài (A-la-hán, Tỳ-kheo): chữ Việt thông dụng, không đụng
COMMON_MIN_BAI = 20
LONG = {"à": "ā", "ì": "ī", "ù": "ū", "ā": "ā", "ī": "ī", "ū": "ū"}

def piece_form(w, seg, last, rest):
    """Chữ thứ k của chữ ghép: lấy chữ cái Pāli cùng vị trí. Chữ cuối: nguyên âm cuối theo người dịch (đuôi biến cách).
    Chữ đứng trước: nguyên âm cuối theo chữ ghép, trừ khi người dịch đã ghi dài (Bhaddà Kaccana → Bhaddā)."""
    if last: return build_form(w, rest)
    out = list(seg)
    if w[-1].lower() in LONG and out[-1] in "aiu": out[-1] = LONG[w[-1].lower()]
    s = "".join(out)
    return s[0].upper() + s[1:] if w[0].isupper() else s

def keeps_marks(w, new):
    """Dấu Pāli thật người dịch đã ghi (ā ṭ ṇ…, không kể dấu huyền phông cũ) phải còn ở dạng mới."""
    return all(n in PALI_MARK for t, n in zip(w.lower(), new.lower()) if t in PALI_MARK)

def chain_forms(ws, f):
    if any(len(skel(w)) != len(w) for w in ws): return None
    out, pos = [], 0
    for k, w in enumerate(ws):
        n = len(w); last = k == len(ws) - 1
        new = piece_form(w, f[pos:pos + n], last, f[pos:])
        if skel(new) != skel(w) or not keeps_marks(w, new): return None
        out.append(new); pos += n
    return out

def chain_at(s, toks, i, lex):
    """Chuỗi 2–5 chữ bắt đầu ở toks[i] ứng với MỘT chữ Pāli trong bài → (số chữ, dạng mới từng chữ, chữ Pāli, nối liền?)."""
    tries = []
    for n in range(5, 1, -1):
        if i + n > len(toks): continue
        seps = [s[toks[k].end():toks[k + 1].start()] for k in range(i, i + n - 1)]
        if all(x == "-" for x in seps): tries.append((n, "-"))
    if i + 1 < len(toks) and s[toks[i].end():toks[i + 1].start()] == " ": tries.append((2, " "))
    for n, sep in tries:
        ws = [t.group(0) for t in toks[i:i + n]]
        syll = sep == "-" and any(len(w) <= 3 for w in ws)          # tách theo âm tiết: Nan-da-na
        vn = any(c in VN_ONLY for w in ws for c in w.lower())
        if sep == " " or not syll:                                   # hai chữ ghép: cả hai phải là chữ nước ngoài
            if not all(len(w) >= 3 and is_foreign(w) for w in ws): continue
        else:
            if "-".join(ws).lower() in COMMON: continue
            if vn and not ws[0][0].isupper(): continue
        if TD.get(td_key("".join(ws)), {}).get("trang_thai") == "giu": continue
        sk = "".join(skel(w) for w in ws)
        if len(sk) < (5 if syll else 7): continue
        cands = collections.Counter({k: v for k, v in lex.candidates(sk).items() if k[1] != "+"})
        for (f, e), _ in cands.most_common():
            forms = chain_forms(ws, f)
            if forms: return n, forms, f, syll
    return None

# ---------- trang ----------
VI = re.compile(r'(<p class="para" lang="vi">)(.*?)(</p>)', re.S)
PI = re.compile(r'<p class="para pali" lang="pi">(.*?)</p>', re.S)
OLD = re.compile(r'<span class="(?:fx|fq|fx ma|fx hd)" data-o="([^"]*)"[^>]*>.*?</span>')
TEXT = re.compile(r"(>)([^<]+)(<)")

def esc(s): return html.escape(s, quote=True)

def pali_words(page):
    out = []
    for m in PI.finditer(page):
        out += WORD.findall(html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r'<span class="n">[^<]*</span>', "", m.group(1)))))
    return out

def mark(tok, res):
    kind, new, scope, ev = res
    src = {"bai": "bản Pāli của chính bài này", "kho": "bản Pāli ở bài khác trong kho",
           "gan": "chữ Pāli gần giống trong kho", "ghep": "chữ ghép trong bản Pāli của chính bài này",
           "tudien": "từ điển tên riêng, địa danh", "diban": "từ điển tên riêng (dị bản: người dịch theo ấn bản khác)",
           "go": "bản Pāli, sau khi sửa lỗi gõ", "theobai": "gốc chữ Pāli trong bản Pāli của chính bài này",
           "theobai?": "bản Pāli của chính bài này (có hơn một gốc chữ gần giống)"}.get(scope, "")
    if kind == "sua":
        tip = f"Chữ gốc: {tok} · Sửa theo {src}: {', '.join(ev)}"
        return f'<span class="fx" data-o="{esc(tok)}" title="{esc(tip)}">{esc(new)}</span>'
    if new:
        tip = f"Máy nghi chữ Pāli viết sai. Có thể là: {new} (theo {src}: {', '.join(ev)}). Chưa sửa."
    elif scope == "theobai0":
        tip = "Tên riêng máy nghi viết sai nhưng không thấy chữ gần giống trong bản Pāli của bài này. Chưa sửa."
    else:
        tip = "Máy nghi chữ Pāli viết sai (dấu huyền thay gạch ngang) nhưng chưa tìm thấy trong bản Pāli. Chưa sửa."
    return f'<span class="fq" data-o="{esc(tok)}" title="{esc(tip)}">{esc(tok)}</span>'

NOTE = ('<p class="note-fx"><strong>Chữ đã rà.</strong> Chữ <span class="fx">gạch chân xanh</span> là chữ máy đã sửa: '
        'chữ Pāli đưa về đúng dấu theo bản Pāli. Lỗi mã (Ð thay cho Đ) cũng đã sửa nhưng không gạch, để trang đỡ rối. Chữ <span class="fq">gạch sóng đỏ</span> là chỗ máy nghi sai '
        'nhưng chưa đủ bằng chứng để sửa. Rê chuột hoặc chạm vào chữ để xem chữ gốc và bằng chứng.</p>')
NOTE_RE = re.compile(r'<p class="note-fx">.*?</p>\n?', re.S)

def process(page, glex, log, name):
    page = OLD.sub(lambda m: html.escape(html.unescape(m.group(1)), quote=False), page)
    lex = Lex(pali_words(page))
    stats = collections.Counter()

    def para(m):
        body = m.group(2)
        lab = re.match(r'<span class="n">[^<]*</span>', body)
        head, rest = (body[:lab.end()], body[lab.end():]) if lab else ("", body)

        def text(t):
            s = html.unescape(t.group(2))
            def word(w):
                tok = w.group(0)
                if "Ð" in tok or "ð" in tok:
                    new = fix_d(tok)
                    stats["ma"] += 1; log.append((name, "sua", "ma", tok, new, ""))
                    tip = f"Chữ gốc: {tok} · Lỗi mã: Ð (U+00D0) không phải chữ Việt, đúng là Đ"
                    return "\0" + f'<span class="fx ma" data-o="{esc(tok)}" title="{esc(tip)}">{esc(new)}</span>' + "\0"
                res = decide(tok, lex, glex)
                if not res: return tok
                stats[res[0]] += 1; log.append((name, res[0], res[2], tok, res[1], ", ".join(res[3])))
                return "\0" + mark(tok, res) + "\0"
            toks = list(WORD.finditer(s))
            buf, at, i = [], 0, 0
            while i < len(toks):
                ch = chain_at(s, toks, i, lex)
                if not ch:
                    i += 1; continue
                n, forms, f, syll = ch
                a, b = toks[i].start(), toks[i + n - 1].end()
                buf.append(WORD.sub(word, s[at:a]))
                orig = s[a:b]
                if syll:                                       # Nan-da-na → Nandana (một chữ Pāli)
                    joined = "".join(forms)
                    if joined != orig:
                        stats["sua"] += 1; log.append((name, "sua", "ghep", orig, joined, f))
                        buf.append("\0" + mark(orig, ("sua", joined, "ghep", [f])) + "\0")
                    else: buf.append(orig)
                else:
                    for k in range(n):
                        w, nw = toks[i + k].group(0), forms[k]
                        if nw != w:
                            stats["sua"] += 1; log.append((name, "sua", "ghep", w, nw, f))
                            buf.append("\0" + mark(w, ("sua", nw, "ghep", [f])) + "\0")
                        else: buf.append(w)
                        if k < n - 1: buf.append(s[toks[i + k].end():toks[i + k + 1].start()])
                at, i = b, i + n
            buf.append(WORD.sub(word, s[at:]))
            parts = "".join(buf).split("\0")
            return t.group(1) + "".join(p if i % 2 else html.escape(p, quote=False) for i, p in enumerate(parts)) + t.group(3)
        return m.group(1) + head + TEXT.sub(text, rest) + m.group(3)

    out = NOTE_RE.sub("", VI.sub(para, page))
    if sum(stats.values()):
        i = out.find('<p class="note-nigg">')
        j = out.find("</p>", i) + 4 if i >= 0 else -1
        if j > 3: out = out[:j] + "\n" + NOTE + out[j:]
        else:
            # Trang hiện nay gom ghi chú niggahīta vào khung "Bản đọc thử" (không còn .note-nigg): chèn ghi chú ngay trước tiêu đề bài.
            k = out.find('<h1 class="title"')
            if k > 0: out = out[:k].rstrip("\n") + "\n\n" + NOTE + "\n\n" + out[k:]
    if VER:
        out = re.sub(r'(/assets/dpt\.(?:css|js))\?v=\w+', r'\1', out)   # không gắn ?v= (xem _headers)
    return out, stats

VER = None

def main_common(pages):
    """Chuỗi gạch nối có mặt ở từ COMMON_MIN_BAI bài trở lên là chữ Việt thông dụng (A-la-hán): không đụng."""
    seen = collections.defaultdict(set)
    for p in pages:
        src = OLD.sub(lambda m: html.unescape(m.group(1)), open(p, encoding="utf-8").read())
        for m in VI.finditer(src):
            for c in re.findall(r"[A-Za-zÀ-ɏḀ-ỿ]+(?:-[A-Za-zÀ-ɏḀ-ỿ]+)+", html.unescape(re.sub(r"<[^>]+>", "", m.group(2)))):
                seen[c.lower()].add(p)
    COMMON.clear(); COMMON.update(c for c, ps in seen.items() if len(ps) >= COMMON_MIN_BAI)

def main(argv):
    global VER
    repo = argv[1]
    VER = argv[argv.index("--ver") + 1] if "--ver" in argv else None
    report = argv[argv.index("--report") + 1] if "--report" in argv else None
    dry = "--dry" in argv
    pages = sorted(p for p in glob.glob(os.path.join(repo, "dpt", "*", "index.html"))
                   if 'class="para pali"' in open(p, encoding="utf-8").read())
    allw = []
    PDF.clear()
    for p in pages:
        w = pali_words(OLD.sub(lambda m: m.group(1), open(p, encoding="utf-8").read()))
        allw += w
        PDF.update({skel(x) for x in w})
    glex = Lex(allw)
    load_td(argv[argv.index("--tu-dien") + 1] if "--tu-dien" in argv else os.path.join(repo, "data", "dpt", "ten-rieng.tsv"))
    if "--khong-thuc-the" not in argv:
        load_entities(os.path.join(repo, "data", "dpt", "thuc-the.tsv"))
    main_common(pages)
    log, tot = [], collections.Counter()
    for p in pages:
        src = open(p, encoding="utf-8").read()
        out, st = process(src, glex, log, os.path.basename(os.path.dirname(p)))
        tot.update(st)
        if not dry and out != src:
            open(p, "w", encoding="utf-8").write(out)
    print(json.dumps({"trang": len(pages), "sua_loi_ma": tot["ma"], "sua_pali": tot["sua"], "danh_dau": tot["nghi"]}, ensure_ascii=False))
    if report:
        with open(report, "w", encoding="utf-8") as f:
            f.write("bai\tloai\tpham_vi\tchu_goc\tchu_moi\tbang_chung\n")
            for r in log: f.write("\t".join(r) + "\n")

if __name__ == "__main__":
    main(sys.argv)
