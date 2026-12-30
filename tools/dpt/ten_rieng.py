#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""DhammaPāṭha — dựng từ điển tên riêng, địa danh cho bộ rà chữ (không dùng AI).

Chạy bộ rà chữ (fix_words.py) trên mọi trang /dpt/ với từ điển RỖNG, gom các tên máy tìm được rồi ghi
data/dpt/ten-rieng.tsv:
  may    máy có bằng chứng chắc: chữ ghép trong bản Pāli (Màhàpàjapati Gotamì ↔ mahāpajāpatigotamī), lỗi gõ
         (Siivaka), hoặc tên viết hoa đã sửa theo bản Pāli ở ít nhất 2 bài và cả kho chỉ một cách viết.
         Bộ rà chữ dùng dòng "may" để sửa cả ở bài mà bản Pāli không có tên ấy.
  cho    máy chỉ thấy một tên Pāli gần giống (Vāsaṭṭha ~ vāseṭṭha, Kimbila ~ kimila): chờ Sư duyệt.
         Bộ rà chữ chỉ đánh dấu (gạch sóng) kèm gợi ý.
Sư sửa cột trang_thai: duyet (sửa ở mọi bài), theo-bai (sửa theo gốc chữ Pāli của chính từng bài), di-ban (dị bản của
ấn bản khác: chỉ đánh dấu), giu (không đụng),
có thể sửa cột pali, loai, ghi_chu. Chạy lại công cụ: dòng duyet, theo-bai, di-ban, giu và mọi dòng nguon=su hoặc gop giữ nguyên;
chỉ dòng may, cho được làm mới.

  python3 tools/dpt/ten_rieng.py <kho website>
"""
import collections, glob, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fix_words as F

COLS = ["viet", "pali", "loai", "trang_thai", "so_lan", "bai", "nguon", "ghi_chu"]
KEEP = ("duyet", "di-ban", "giu", "theo-bai")
KEEP_SRC = ("su", "gop")   # su: Sư sửa tay; gop: tình nguyện viên góp, đã duyệt (tools/dpt/tu_dien_nhap.py)
NOI = ("vana", "vane", "nagara", "gāma", "gama", "pabbata", "kūṭa", "kuta", "pura", "nadī", "nadi", "ārāma",
       "arama", "pokkharaṇī", "guhā", "dīpa", "nigama", "kaṭṭha", "tittha", "sālā", "vatī", "vatthī", "vatthi",
       "rājagaha", "kosala", "magadha", "kāsi", "vajjī", "malla", "aṅga", "kuru", "avanti", "ceti", "gandhāra")
HEAD = ("# Từ điển tên riêng, địa danh cho bộ rà chữ DhammaPāṭha (tools/dpt/fix_words.py). Máy dựng bằng tools/dpt/ten_rieng.py.\n"
        "# trang_thai: duyet = Sư duyệt, sửa ở mọi bài | may = máy có bằng chứng chắc, sửa ở mọi bài | "
        "theo-bai = sửa theo gốc chữ Pāli của chính từng bài | cho = gợi ý, chỉ đánh dấu | di-ban = dị bản của ấn bản khác, chỉ đánh dấu | giu = không đụng\n"
        "# loai: nguoi | noi | khac (máy chỉ đoán noi theo đuôi chữ; Sư sửa được). nguon: may | su | gop (tình nguyện viên góp, đã duyệt).\n")

def guess_loai(p):
    p = p.lower()
    return "noi" if any(p.endswith(e) or p.startswith(e) for e in NOI) else ""

def pick(tok, sugg):
    """Gợi ý đã chia biến cách (Bākulo, Udakena): bỏ đuôi, ghép nguyên âm cuối như người dịch viết (Bākula, Udaka)."""
    sk = F.skel(tok)
    fin = tok[-1].lower()
    fin = F.LEGACY.get(fin, fin if fin in "āīū" else F.skel(fin)) if F.skel(fin) in "aiu" else ""
    cands = []
    for rank, s in enumerate(sugg):
        cands.append((s, rank))
        for e in F.STEM_END:
            if fin and F.skel(s).endswith(e) and len(s) - len(e) >= 3:
                cands.append((s[:len(s) - len(e)] + fin, rank))
    if not cands: return ""
    return min(cands, key=lambda c: (F.lev(sk, F.skel(c[0]), 9), c[1], F.skel(c[0])[-1:] != sk[-1:]))[0]

def collect(repo):
    pages = sorted(p for p in glob.glob(os.path.join(repo, "dpt", "*", "index.html"))
                   if 'class="para pali"' in open(p, encoding="utf-8").read())
    srcs = {p: open(p, encoding="utf-8").read() for p in pages}
    allw = []
    for s in srcs.values(): allw += F.pali_words(F.OLD.sub(lambda m: m.group(1), s))
    glex = F.Lex(allw)
    F.TD.clear()
    F.main_common(pages)
    log = []
    for p in pages:
        F.process(srcs[p], glex, log, os.path.basename(os.path.dirname(p)))
    return log

def build(log):
    rows = {}
    fixes = collections.defaultdict(lambda: collections.defaultdict(set))   # khoá → dạng mới → bài
    counts = collections.Counter()
    for bai, kind, scope, tok, new, ev in log:
        if scope == "ma" or not tok[:1].isupper() or len(tok) < 5: continue
        key = F.td_key(tok)
        counts[key] += 1
        if kind == "sua" and scope in ("ghep", "go", "bai"):
            fixes[key][(tok, new, scope)].add(bai)
        elif kind == "nghi" and scope == "gan" and new:
            fixes[key][(tok, pick(tok, new.split(" / ")), "gan")].add(bai)
    for key, opts in fixes.items():
        news = {n for (_, n, sc) in opts if sc != "gan"}
        bais = sorted({b for v in opts.values() for b in v})
        if news:
            if len(news) != 1: continue                        # nhiều cách sửa khác nhau: không đưa vào
            (tok, new, scope), = [(t, n, sc) for (t, n, sc) in opts if sc != "gan"][:1]
            if scope == "bai" and len(bais) < 2: continue      # sửa theo bài ở một bài: bộ rà chữ đã tự lo
            st, note = "may", {"ghep": "chữ ghép trong bản Pāli", "go": "lỗi gõ", "bai": "sửa theo bản Pāli ở nhiều bài"}[scope]
        else:
            (tok, new, scope), = list(opts)[:1]
            if not new: continue
            st, note = "cho", "gần giống chữ Pāli, chờ Sư duyệt (có thể là dị bản)"
        new = new[0].upper() + new[1:]
        rows[key] = {"viet": tok, "pali": new, "loai": guess_loai(new), "trang_thai": st, "so_lan": str(counts[key]),
                     "bai": ",".join(bais[:5]) + ("…" if len(bais) > 5 else ""), "nguon": "may", "ghi_chu": note}
    return rows

def merge(path, rows):
    old = {}
    if os.path.exists(path):
        F.load_td(path)
        old = dict(F.TD)
    out = {}
    for key, r in old.items():
        if r.get("trang_thai") in KEEP or r.get("nguon") in KEEP_SRC:
            out[key] = {c: r.get(c, "") for c in COLS}
    for key, r in rows.items():
        if key not in out: out[key] = r
    return out

def write(path, rows):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    order = {"duyet": 0, "may": 1, "theo-bai": 2, "di-ban": 3, "cho": 4, "giu": 5}
    with open(path, "w", encoding="utf-8") as f:
        f.write(HEAD + "\t".join(COLS) + "\n")
        for key in sorted(rows, key=lambda k: (order.get(rows[k]["trang_thai"], 9), F.skel(rows[k]["pali"] or rows[k]["viet"]))):
            f.write("\t".join(rows[key].get(c, "") for c in COLS) + "\n")

def main(argv):
    repo = argv[1]
    path = os.path.join(repo, "data", "dpt", "ten-rieng.tsv")
    rows = merge(path, build(collect(repo)))
    write(path, rows)
    st = collections.Counter(r["trang_thai"] for r in rows.values())
    print({"tong": len(rows), **st})

if __name__ == "__main__":
    main(sys.argv)
