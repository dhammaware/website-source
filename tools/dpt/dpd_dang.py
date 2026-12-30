# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
# DhammaPāṭha — dựng bảng "dạng biến cách → từ gốc (lemma)" từ Digital Pāḷi Dictionary (DPD, Bodhirasa Bhikkhu, CC BY-NC-SA 4.0).
# Bảng chỉ dùng trong lúc máy ghép đoạn chạy, giữ NGOÀI kho (giấy phép SA không trộn được với PolyForm/CC BY-ND của kho);
# kho chỉ chứa mã này và kết quả ghép. Ghi công DPD ở trang nguồn. Không dùng AI.
# Chạy: python3 dpd_dang.py <thư mục dpd-db> <tệp ra .json>
#   <thư mục dpd-db> cần có db/backup_tsv/dpd_headwords_part_*.tsv và db/inflections/templates/*.tsv
#   (git clone --depth 1 --filter=blob:none --sparse https://github.com/digitalpalidictionary/dpd-db rồi sparse-checkout set db/backup_tsv db/inflections/templates)
import csv, glob, json, os, re, sys, collections

csv.field_size_limit(10 ** 9)
BAD_POS = {"letter", "prefix", "suffix", "abbrev", "cs", "idiom", "root", "sandhi", "var"}   # mục từ dễ trùng chữ ngắn: xếp sau

def main(src, out):
    D = os.path.join(src, "db")
    tpl = {}
    for f in glob.glob(os.path.join(D, "inflections", "templates", "*.tsv")):
        ends = set()
        rows = [l.rstrip("\n").split("\t") for l in open(f, encoding="utf-8")]
        for r in rows[1:]:
            for c in range(1, len(r), 2):
                for e in r[c].split(", "):
                    ends.add(e.strip())
        tpl[os.path.basename(f)[:-4]] = ends
    cand = collections.defaultdict(dict)        # dạng -> {lemma sạch: độ ưu tiên}
    n = 0
    for p in sorted(glob.glob(os.path.join(D, "backup_tsv", "dpd_headwords_part_*.tsv"))):
        rd = csv.reader(open(p, encoding="utf-8", newline=""), delimiter="\t", quotechar='"')
        hdr = None
        for r in rd:
            if hdr is None:
                hdr = r; ix = {h: i for i, h in enumerate(hdr)}; continue
            if len(r) != len(hdr): continue
            l1 = r[ix["lemma_1"]]; lem = re.sub(r"\s*\d+(\.\d+)?$", "", l1)
            stem, pat, pos = r[ix["stem"]], r[ix["pattern"]], r[ix["pos"]]
            pri = 1 if pos in BAD_POS else 0
            n += 1
            if "!" in stem or not pat:
                forms = [lem]
            elif stem == "-" or pat not in tpl:
                continue
            else:
                s = re.sub(r"[!*]", "", stem); forms = [s + e for e in tpl[pat]]
            for f in forms:
                f = f.replace("ṁ", "ṃ")
                d = cand[f]; d[lem] = min(d.get(lem, 9), pri)
    table = {}
    for f, d in cand.items():
        # chọn lemma: không thuộc loại dễ trùng, rồi dài nhất (phân tích cụ thể hơn: nibbāna chứ không phải nibba), rồi theo chữ cái (ổn định, tái lập được)
        table[f] = sorted(d, key=lambda l: (d[l], -len(l), l))[0]
    json.dump(table, open(out, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(n, "mục từ,", len(table), "dạng ->", out)

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
