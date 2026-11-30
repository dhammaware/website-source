#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
"""DhammaPāṭha — rà chữ (lớp đính chính L3, không dùng AI).

Đọc từng trang /dpt/<bài>/index.html, tìm trong cột Việt:
  1. Lỗi mã Ð/ð (U+00D0/U+00F0) → Đ/đ.                                       [sửa]
  2. Chữ Pāli viết bằng dấu tiếng Việt (Nalandà, Pùrana) hoặc thiếu dấu (Nalanda):
     chữ không phải âm tiết tiếng Việt, bỏ dấu ra thì trùng một chữ Pāli có trong
     bản Pāli của CHÍNH bài ấy (cho phép đuôi biến cách) → đưa về dạng Pāli.      [sửa]
     Khớp nhiều dạng khác nhau, hoặc chỉ khớp ở bài khác                          [đánh dấu]
Không đụng tới chữ tiếng Việt thật, cách dịch, gạch nối của người dịch.

Chữ gốc luôn giữ trong data-o; rê chuột thấy chữ gốc và bằng chứng. Chạy lại được:
mọi chỗ đã sửa ở lần trước được trả về chữ gốc rồi xét lại từ đầu.

  python3 tools/dpt/fix_words.py <kho website> [--ver <số ?v=>] [--report tệp.tsv] [--dry]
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
        """Chữ Pāli gần nhất (sai một chữ cái), để gợi ý khi không khớp được: chỉ đánh dấu, không sửa."""
        if not hasattr(self, "_buck"):
            self._buck = collections.defaultdict(list)
            for k2, forms in self.by.items():
                if len(k2) >= 5: self._buck[k2[:2]].append(k2)
        import difflib
        pool = self._buck.get(sk[:2], [])
        hits = difflib.get_close_matches(sk, pool, n=12, cutoff=0.88)
        out = []
        for h in hits:
            f = self.by[h].most_common(1)[0][0]
            f = f[0].upper() + f[1:]
            if f not in out: out.append(f)
        return out[:k]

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

def decide(tok, lex, glex):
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

# ---------- trang ----------
VI = re.compile(r'(<p class="para" lang="vi">)(.*?)(</p>)', re.S)
PI = re.compile(r'<p class="para pali" lang="pi">(.*?)</p>', re.S)
OLD = re.compile(r'<span class="(?:fx|fq|fx ma)" data-o="([^"]*)"[^>]*>.*?</span>')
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
           "gan": "chữ Pāli gần giống trong kho"}.get(scope, "")
    if kind == "sua":
        tip = f"Chữ gốc: {tok} · Sửa theo {src}: {', '.join(ev)}"
        return f'<span class="fx" data-o="{esc(tok)}" title="{esc(tip)}">{esc(new)}</span>'
    if new:
        tip = f"Máy nghi chữ Pāli viết sai. Có thể là: {new} (theo {src}: {', '.join(ev)}). Chưa sửa."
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
            parts = WORD.sub(word, s).split("\0")
            return t.group(1) + "".join(p if i % 2 else html.escape(p, quote=False) for i, p in enumerate(parts)) + t.group(3)
        return m.group(1) + head + TEXT.sub(text, rest) + m.group(3)

    out = NOTE_RE.sub("", VI.sub(para, page))
    if sum(stats.values()):
        i = out.find('<p class="note-nigg">')
        j = out.find("</p>", i) + 4 if i >= 0 else -1
        if j > 3: out = out[:j] + "\n" + NOTE + out[j:]
    if VER:
        out = re.sub(r'/assets/dpt\.(css|js)\?v=\w+', lambda m: f'/assets/dpt.{m.group(1)}?v={VER}', out)
    return out, stats

VER = None

def main(argv):
    global VER
    repo = argv[1]
    VER = argv[argv.index("--ver") + 1] if "--ver" in argv else None
    report = argv[argv.index("--report") + 1] if "--report" in argv else None
    dry = "--dry" in argv
    pages = sorted(p for p in glob.glob(os.path.join(repo, "dpt", "*", "index.html"))
                   if 'class="para pali"' in open(p, encoding="utf-8").read())
    allw = []
    for p in pages:
        allw += pali_words(OLD.sub(lambda m: m.group(1), open(p, encoding="utf-8").read()))
    glex = Lex(allw)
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
