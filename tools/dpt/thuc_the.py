#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Dựng bảng THỰC THỂ (nhân danh, địa danh, bộ tộc, thiên giới) từ chính các trang kinh DhammaPāṭha.

  python3 tools/dpt/thuc_the.py <kho website> [--md <tệp .md để Sư duyệt>]

Không dùng AI. Lấy chữ nước ngoài viết hoa trong bản Việt (sau khi `fix_words.py` đã rà), kiểm xem bản Pāli của
chính bài có chữ ấy không, gom các cách viết cùng một gốc thành một thực thể, đoán loại bằng dấu hiệu rõ ràng trong
câu Việt đi trước tên (thành, nước, vườn, Tôn giả, vua, chư Thiên…) hoặc theo danh sách trọng yếu Sư đưa (SEEDS).
Không chắc thì ghi "chưa phân loại". Kết quả: data/dpt/thuc-the.tsv. Chạy lại cho kết quả giống hệt.

Dòng Sư đã sửa (nguon=su, trang_thai duyet/giu) và cột han_viet giữ nguyên, chỉ làm mới số đếm.
Nguồn chữ Pāli: bản Pāli SuttaCentral (CC0) và bản Việt HT Thích Minh Châu trên SuttaCentral, chính hai nguồn của kho.
DPPN chỉ để Sư đối chiếu, không chép vào kho.
"""
import collections, glob, html, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fix_words as F

COLS = ["id", "pali_chuan", "loai", "phan_loai", "cach_viet", "han_viet", "so_bai", "so_lan", "bai_pali", "bai_mau",
        "nhom", "trang_thai", "nguon", "ghi_chu"]
HEAD = ("# Từ điển chuẩn: thực thể (nhân danh, địa danh, bộ tộc, thiên giới) trong kinh DhammaPāṭha. Máy dựng bằng tools/dpt/thuc_the.py.\n"
        "# loai: nguoi | noi | bo-toc | thien-gioi | chua-phan-loai (máy chỉ phân loại khi dấu hiệu trong câu Việt rõ ràng; Sư sửa được).\n"
        "# trang_thai: may = chữ Pāli có trong bản Pāli của từ 2 bài | cho = chỉ thấy ở 1 bài hoặc chưa thấy trong bản Pāli | duyet = Sư duyệt | giu = không đụng.\n"
        "# cach_viet = các cách người dịch viết đã gặp (ngăn bằng |); bai_pali = số bài có chữ Pāli ấy; nhom: trong-yeu = danh sách Sư đưa 04/12/2026.\n"
        "# han_viet: Sư điền tay (chỉ nhóm trong-yeu); máy không đụng.\n")

# Danh sách trọng yếu Sư đưa (De_xuat_CSDL_5_Nikaya.md, 04/12/2026): (chữ Pāli, loại, phân loại, ghi chú)
SEEDS = [
    ("Gotama", "nguoi", "Phật", ""), ("Siddhattha", "nguoi", "Phật", ""),
    ("Ānanda", "nguoi", "đại đệ tử", ""), ("Sāriputta", "nguoi", "đại đệ tử", ""),
    ("Mahāmoggallāna", "nguoi", "đại đệ tử", ""), ("Moggallāna", "nguoi", "đại đệ tử", "thường viết ngắn của Mahāmoggallāna"),
    ("Mahākassapa", "nguoi", "đại đệ tử", ""), ("Kassapa", "nguoi", "đại đệ tử", "nhiều người tên Kassapa (kể cả Đức Phật Kassapa); chưa tách"),
    ("Mahākaccāna", "nguoi", "đại đệ tử", ""), ("Kaccāna", "nguoi", "đại đệ tử", "thường viết ngắn của Mahākaccāna"),
    ("Anuruddha", "nguoi", "đại đệ tử", ""), ("Upāli", "nguoi", "đại đệ tử", ""),
    ("Puṇṇa", "nguoi", "đại đệ tử", "Puṇṇa Mantāṇiputta"), ("Subhūti", "nguoi", "đại đệ tử", ""),
    ("Rāhula", "nguoi", "đại đệ tử", ""),
    ("Bimbisāra", "nguoi", "vua", ""), ("Ajātasattu", "nguoi", "vua", ""), ("Pasenadi", "nguoi", "vua", ""),
    ("Viḍūḍabha", "nguoi", "vua", ""), ("Mahākosala", "nguoi", "vua", ""), ("Udena", "nguoi", "vua", ""),
    ("Rājagaha", "noi", "thành", ""), ("Sāvatthī", "noi", "thành", ""), ("Vesālī", "noi", "thành", ""),
    ("Kosambī", "noi", "thành", ""), ("Campā", "noi", "thành", ""), ("Kapilavatthu", "noi", "thành", ""),
    ("Kusinārā", "noi", "thành", ""), ("Pāvā", "noi", "thành", ""), ("Nālandā", "noi", "thành", ""),
    ("Sāketa", "noi", "thành", ""), ("Bārāṇasī", "noi", "thành", ""), ("Devadaha", "noi", "thành", ""),
    ("Mithilā", "noi", "thành", ""), ("Ukkaṭṭhā", "noi", "thành", ""), ("Āḷavī", "noi", "thành", ""),
    ("Jetavana", "noi", "tịnh xá", ""), ("Veḷuvana", "noi", "tịnh xá", ""), ("Pubbārāma", "noi", "tịnh xá", ""),
    ("Ghositārāma", "noi", "tịnh xá", ""), ("Nigrodhārāma", "noi", "tịnh xá", ""), ("Kūṭāgārasālā", "noi", "tịnh xá", ""),
    ("Aṅga", "noi", "đại quốc", ""), ("Magadha", "noi", "đại quốc", ""), ("Kāsi", "noi", "đại quốc", ""),
    ("Kosala", "noi", "đại quốc", ""), ("Vajji", "bo-toc", "bộ tộc", "cũng là một đại quốc"),
    ("Malla", "bo-toc", "bộ tộc", "cũng là một đại quốc"), ("Ceti", "noi", "đại quốc", ""), ("Vaṃsa", "noi", "đại quốc", "Sư ghi Vatsa (Sanskrit)"),
    ("Kuru", "noi", "đại quốc", ""), ("Pañcāla", "noi", "đại quốc", ""), ("Maccha", "noi", "đại quốc", ""),
    ("Sūrasena", "noi", "đại quốc", ""), ("Assaka", "noi", "đại quốc", ""), ("Avanti", "noi", "đại quốc", ""),
    ("Gandhāra", "noi", "đại quốc", ""), ("Kamboja", "noi", "đại quốc", ""),
    ("Sākya", "bo-toc", "bộ tộc", ""), ("Sakya", "bo-toc", "bộ tộc", ""), ("Koliya", "bo-toc", "bộ tộc", ""),
    ("Licchavi", "bo-toc", "bộ tộc", ""), ("Moriya", "bo-toc", "bộ tộc", ""),
    ("Tāvatiṃsa", "thien-gioi", "cõi trời", ""), ("Tusita", "thien-gioi", "cõi trời", ""), ("Yāma", "thien-gioi", "cõi trời", ""),
    ("Brahmaloka", "thien-gioi", "cõi trời", ""), ("Asurakāya", "thien-gioi", "cõi trời", ""),
]

# Dấu hiệu trong câu Việt: các chữ đứng ngay trước tên (tối đa 3 chữ). Chỉ lấy dấu hiệu mạnh.
CUE_NOI = set("thành nước xứ làng vườn núi sông rừng hồ chùa tháp hang động đồi đèo ao bến thôn vùng quốc".split())
CUE_NGUOI = set("tôn giả vua tỷ-kheo tỷ-kheo-ni bà-la-môn du sĩ cư thanh niên đạo ông bà ngài hoàng thái tử đại-vương "
                "trưởng sa-môn ẩn chàng nàng cô cậu thiện-nam thiện-nữ hiền".split())
CUE_THIEN = set("chư thiên-tử thiên-nữ phạm-thiên dạ-xoa trời đại-phạm a-tu-la càn-thát-bà".split())
SUF_NOI = ("vana", "nagara", "gāma", "gama", "pabbata", "kūṭa", "ārāma", "arama", "nadī", "pura", "vatthu", "gaha", "vatī")
SUF_NGUOI = ("putta", "datta", "mitta", "gutta", "sena")
TOKEN = re.compile(r"[^\W\d_]+(?:-[^\W\d_]+)*", re.U)
SPAN = re.compile(r'<span class="(fx(?: ma)?|fq)" data-o="([^"]*)"[^>]*>(.*?)</span>', re.S)
VOW = "aiuāīū"
# Chữ Pāli viết hoa nhưng không phải tên riêng (tiền tố, tên tập, thuật ngữ): không đưa vào bảng thực thể.
STOP = set(F.skel(w) for w in ("Mahā", "Pātimokkha", "Dhamma", "Tathāgata", "Sutta", "Vinaya", "Nikāya", "Abhidhamma", "Bhikkhu",
                               "Sīla", "Samādhi", "Paññā", "Nibbāna", "Arahant", "Brahmā", "Bodhisatta", "Pāli",
                               "Uposatha", "Dukkha", "Anatta", "Anicca", "Kamma", "Jhāna", "Veda", "Vedā", "Saṅghāṭi", "Pārāyana"))

def nfc(s): return unicodedata.normalize("NFC", s)

def rd(p):
    with open(p, encoding="utf-8") as f: return f.read()

def vi_text(page):
    """Các đoạn Việt của trang: [(chữ đã rà, {chữ mới: {chữ gốc người dịch}})]."""
    out = []
    for m in F.VI.finditer(page):
        inner = re.sub(r'<span class="n">[^<]*</span>', "", m.group(2))
        alias = collections.defaultdict(set)
        def sub(mm):
            kind, orig, new = mm.group(1), html.unescape(mm.group(2)), html.unescape(re.sub(r"<[^>]+>", "", mm.group(3)))
            if kind.startswith("fx") and orig != new: alias[nfc(new)].add(nfc(orig))
            return "\u0001" + new + "\u0002" if kind.startswith("fx") else new
        inner = SPAN.sub(sub, inner)
        text = html.unescape(re.sub(r"<[^>]+>", "", inner.replace("\u0001", "").replace("\u0002", "")))
        out.append((text, alias))
    return out

def _base(w):
    w = nfc(w.lower())
    return w[:-1] if w[-1:] in VOW else w

def confirmed(spell, lex):
    """Chữ viết khớp một dạng Pāli của bài: đúng nguyên chữ, hoặc đúng sau khi bỏ đuôi biến cách và nguyên âm cuối."""
    s = nfc(spell.lower())
    for form, end in F.Lex.candidates(lex, F.skel(s)):
        if end == "+": continue
        stem = form[:len(form) - len(end)] if end else form
        if form == s or _base(stem) == _base(s): return True
    return False

def cue(tokens, i):
    """Phiếu bầu loại cho tên ở vị trí i: Counter(noi|nguoi|thien-gioi)."""
    v = collections.Counter()
    for w in tokens[max(0, i - 3):i]:
        w = nfc(w.lower())
        if w in CUE_NOI: v["noi"] += 1
        if w in CUE_NGUOI: v["nguoi"] += 1
        if w in CUE_THIEN: v["thien-gioi"] += 1
    return v

def guess_loai(sp, votes):
    low = F.skel(sp)
    if low.endswith(SUF_NOI): votes["noi"] += 3
    if low.endswith(SUF_NGUOI): votes["nguoi"] += 3
    tot = sum(votes.values())
    if tot < 2: return "chua-phan-loai"
    top, n = votes.most_common(1)[0]
    return top if n / tot >= 0.7 else "chua-phan-loai"

def collect(repo):
    pages = sorted(p for p in glob.glob(os.path.join(repo, "dpt", "*", "index.html"))
                   if 'class="para pali"' in rd(p))
    C = collections.defaultdict(lambda: {"sp": collections.Counter(), "conf": collections.Counter(), "bai": set(), "pali": set(),
                                         "al": set(), "votes": collections.Counter(), "n": 0})
    for p in pages:
        name = os.path.basename(os.path.dirname(p))
        page = rd(p)
        lex = F.Lex(F.pali_words(F.OLD.sub(lambda m: html.escape(html.unescape(m.group(1)), quote=False), page)))
        for text, alias in vi_text(page):
            toks = TOKEN.findall(text)
            for i, w in enumerate(toks):
                if "-" in w or len(w) < 3 or not w[0].isupper() or F.ROMAN.match(w) or not F.is_foreign(w): continue
                w = nfc(w); k = F.skel(w)
                c = C[k]
                c["sp"][w] += 1; c["n"] += 1; c["bai"].add(name)
                c["al"] |= alias.get(w, set())
                ok = confirmed(w, lex)
                if ok: c["conf"][w] += 1; c["pali"].add(name)
                c["votes"].update(cue(toks, i))
    return C

def merge_typos(C):
    """Chữ chưa thấy trong bản Pāli của bài nào, ít gặp, gần giống đúng MỘT thực thể đã có bằng chứng: gộp làm cách viết của nó."""
    att = sorted((k for k, c in C.items() if c["pali"] and k not in STOP), key=lambda k: (-C[k]["n"], k))
    by1 = collections.defaultdict(list)
    for k in att: by1[k[0]].append(k)
    for k in sorted(C):
        c = C[k]
        if c["pali"] or k in STOP or c["n"] > 12 or len(k) < 5: continue
        best = None; tie = False
        for a in by1.get(k[0], []):
            if abs(len(a) - len(k)) > 2: continue
            d = F.lev(k, a, 2)
            if d > 2 or not F.near_ok(k, a, d): continue
            key = (d, -C[a]["n"])
            if best is None or key < best[0]: best, tie = (key, a), False
            elif key[0] == best[0][0] and key != best[0]: pass
        if best:
            a = best[1]; t = C[a]
            t["sp"].update(c["sp"]); t["al"] |= c["al"]; t["n"] += c["n"]; t["bai"] |= c["bai"]; t["votes"].update(c["votes"])
            del C[k]

def read_old(path):
    rows = {}
    if os.path.exists(path):
        head = None
        for line in rd(path).splitlines():
            if not line.strip() or line.startswith("#"): continue
            cols = line.split("\t")
            if head is None: head = cols; continue
            r = dict(zip(head, cols + [""] * (len(head) - len(cols))))
            rows[F.skel(r["pali_chuan"])] = r
    return rows

def build(repo):
    C = collect(repo)
    seeds = {F.skel(s[0]): s for s in SEEDS}
    # chữ viết trong từ điển tên riêng (người dịch viết sai → Pāli đúng) cũng là cách viết của thực thể
    td_alias = collections.defaultdict(set)
    tdp = os.path.join(repo, "data", "dpt", "ten-rieng.tsv")
    if os.path.exists(tdp):
        head = None
        for line in rd(tdp).splitlines():
            if not line.strip() or line.startswith("#"): continue
            cols = line.split("\t")
            if head is None: head = cols; continue
            r = dict(zip(head, cols + [""] * (len(head) - len(cols))))
            if r.get("pali") and r.get("viet"): td_alias[F.skel(r["pali"])].add(nfc(r["viet"]))
    old = read_old(os.path.join(repo, "data", "dpt", "thuc-the.tsv"))
    rows = []
    merge_typos(C)
    for k, c in C.items():
        if k in STOP: continue
        confd = c["conf"] if c["conf"] else c["sp"]
        canon = sorted(confd.items(), key=lambda kv: (-kv[1], kv[0]))[0][0]
        seed = seeds.get(k)
        al = set(c["sp"]) | c["al"] | td_alias.get(k, set())
        al.discard(canon)
        loai = seed[1] if seed else guess_loai(canon, collections.Counter(c["votes"]))
        if seed: canon = seed[0]                      # danh sách Sư đưa: giữ đúng chữ Sư viết
        r = {"id": "", "pali_chuan": canon, "loai": loai, "phan_loai": seed[2] if seed else "",
             "cach_viet": "|".join(sorted(al)), "han_viet": "", "so_bai": len(c["bai"]), "so_lan": c["n"],
             "bai_pali": len(c["pali"]), "bai_mau": " ".join(sorted(c["bai"])[:3]),
             "nhom": "trong-yeu" if seed else "", "trang_thai": "may" if len(c["pali"]) >= 2 else "cho", "nguon": "may",
             "ghi_chu": seed[3] if seed else ("" if c["pali"] else "chưa thấy chữ Pāli tương ứng trong bản Pāli của các bài này")}
        o = old.get(k)
        if o:
            r["id"] = o["id"]; r["han_viet"] = o.get("han_viet", "")
            if o.get("nguon") == "su" or o.get("trang_thai") in ("duyet", "giu"):
                for f in ("pali_chuan", "loai", "phan_loai", "trang_thai", "nguon", "ghi_chu"): r[f] = o[f]
        rows.append(r)
    rows.sort(key=lambda r: (-r["so_bai"], -r["so_lan"], F.skel(r["pali_chuan"])))
    used = {r["id"] for r in rows if r["id"]}
    nxt = {}
    pre = {"nguoi": "P", "noi": "L", "bo-toc": "G", "thien-gioi": "C"}
    for r in rows:
        if r["id"]: continue
        p = pre.get(r["loai"], "X")
        n = nxt.get(p, 1)
        while "%s%05d" % (p, n) in used: n += 1
        r["id"] = "%s%05d" % (p, n); used.add(r["id"]); nxt[p] = n + 1
    return rows

def write(repo, rows):
    path = os.path.join(repo, "data", "dpt", "thuc-the.tsv")
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(HEAD); f.write("\t".join(COLS) + "\n")
        for r in rows: f.write("\t".join(str(r[c]).replace("\t", " ") for c in COLS) + "\n")
    return path

def main(argv):
    repo = argv[1]
    rows = build(repo)
    print(write(repo, rows))
    st = collections.Counter(r["loai"] for r in rows)
    print({"thuc_the": len(rows), "loai": dict(st), "may": sum(r["trang_thai"] == "may" for r in rows),
           "trong_yeu": sum(r["nhom"] == "trong-yeu" for r in rows)})

if __name__ == "__main__":
    main(sys.argv)
