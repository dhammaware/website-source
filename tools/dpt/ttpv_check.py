# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
# DhammaPāṭha — đối chiếu bản Luật tạng của Tỳ khưu Indacanda mà máy lấy từ SuttaCentral với 9 tập PDF gốc của
# Tam Tạng Song Ngữ Pāli–Việt (tamtangpaliviet.net). Chỉ ĐỐI CHIẾU và lập danh sách, không sửa chữ nào trên trang.
# Câu nào của bản SuttaCentral không tìm thấy nguyên văn trong PDF thì ghi ra, kèm đoạn gần giống nhất trong PDF,
# để người rà soát xem (khác do lỗi số hoá, do bản in đã sửa, hay chỉ do máy tách chữ PDF).
# Chạy (trên GitHub; máy làm việc của Claude không vào được tamtangpaliviet.net):
#   DPT_SRC=<dữ liệu> python3 ttpv_check.py <thư mục tải PDF> <tệp kết quả .md>
import difflib, json, os, re, subprocess, sys, unicodedata, urllib.request
from load import index, vi_units, translator

VOLS = {  # tập PDF → các phần Luật tạng trên SuttaCentral (theo trang Lược Đồ của tamtangpaliviet.net)
    "ttpv_01_Pr.pdf": ["pli-tv-bu-vb-pj", "pli-tv-bu-vb-ss", "pli-tv-bu-vb-ay"],   # Pārājikapāḷi gồm Pj, Ss, Ay
    "ttpv_02_Pc_I.pdf": ["pli-tv-bu-vb-np", "pli-tv-bu-vb-pc", "pli-tv-bu-vb-pd", "pli-tv-bu-vb-sk", "pli-tv-bu-vb-as"],
    "ttpv_03_Pc_II.pdf": ["pli-tv-bi-vb"],
    "ttpv_04_Mv_I.pdf": ["pli-tv-kd1", "pli-tv-kd2", "pli-tv-kd3", "pli-tv-kd4"],
    "ttpv_05_Mv_II.pdf": ["pli-tv-kd5", "pli-tv-kd6", "pli-tv-kd7", "pli-tv-kd8", "pli-tv-kd9", "pli-tv-kd10"],
    "ttpv_06_Cv_I.pdf": ["pli-tv-kd11", "pli-tv-kd12", "pli-tv-kd13", "pli-tv-kd14", "pli-tv-kd15"],
    "ttpv_07_Cv_II.pdf": ["pli-tv-kd16", "pli-tv-kd17", "pli-tv-kd18", "pli-tv-kd19", "pli-tv-kd20", "pli-tv-kd21", "pli-tv-kd22"],
    "ttpv_08_Par_I.pdf": ["pli-tv-pvr1", "pli-tv-pvr2", "pli-tv-pvr3", "pli-tv-pvr4", "pli-tv-pvr5", "pli-tv-pvr6", "pli-tv-pvr7", "pli-tv-pvr8", "pli-tv-pvr9", "pli-tv-pvr10", "pli-tv-pvr11", "pli-tv-pvr12"],
    "ttpv_09_Par_II.pdf": ["pli-tv-pvr13", "pli-tv-pvr14", "pli-tv-pvr15", "pli-tv-pvr16", "pli-tv-pvr17", "pli-tv-pvr18", "pli-tv-pvr19", "pli-tv-pvr20", "pli-tv-pvr21"],
}
BASE = "https://tamtangpaliviet.net/TTPV/"

def norm(s):
    s = unicodedata.normalize("NFC", s).replace("Ð", "Đ").replace("ð", "đ")
    s = s.replace("ṁ", "ṃ").replace("Ṁ", "Ṃ")   # SuttaCentral viết niggahīta "ṁ", bản in tamtangpaliviet.net viết "ṃ": cùng một chữ
    s = re.sub(r"[“”\"‘’'«»]", "", s)
    s = re.sub(r"-\s*\n\s*", "", s)            # chữ bị ngắt dòng có gạch nối
    return re.sub(r"\s+", " ", s).strip().lower()

def bare(s):
    """Chỉ giữ chữ cái (bỏ dấu câu, khoảng trắng, số): để ngắt dòng, đầu trang, số chú thích của PDF không làm lệch."""
    return re.sub(r"[\W\d_]+", "", s)

def owner(uid):
    """Các tập PDF có thể chứa bài này (Tập Yếu chia hai tập: tìm cả hai)."""
    if uid.startswith("pli-tv-pvr"): return ["ttpv_08_Par_I.pdf", "ttpv_09_Par_II.pdf"]
    for f, pre in VOLS.items():
        for p in pre:
            if p[-1].isdigit():
                if uid == p or uid.startswith(p + "."): return [f]
            elif uid.startswith(p) and len(uid) > len(p) and (uid[len(p)] == "-" or uid[len(p)].isdigit()):
                return [f]
    return []

def main():
    dl, out = sys.argv[1], sys.argv[2]; os.makedirs(dl, exist_ok=True)
    texts = {}; bares = {}
    for f in VOLS:
        p = os.path.join(dl, f)
        if not os.path.exists(p):
            try:
                urllib.request.urlretrieve(BASE + f, p)
            except Exception as e:
                print("không tải được", f, e); continue
        subprocess.run(["pdftotext", "-enc", "UTF-8", p, p + ".txt"], check=True)
        texts[f] = norm(open(p + ".txt", encoding="utf-8", errors="replace").read())
        bares[f] = bare(texts[f])
        print(f, len(texts[f]), "ký tự", flush=True)
    rep, tot, miss = [], 0, 0
    for uid in sorted(u for u in index() if u.startswith("pli-tv") and translator(u) == "Bhikkhu Indacanda"):
        fs = [x for x in owner(uid) if x in texts]
        if not fs: continue
        f = ", ".join(fs); T = " ".join(texts[x] for x in fs); TB = " ".join(bares[x] for x in fs); bad = []
        for u in vi_units(uid):
            for sent in re.split(r"(?<=[.?!:;])\s+", u["text"]):
                n = norm(sent)
                if len(n) < 25: continue
                tot += 1
                if n in T: continue
                if bare(n) in TB: continue   # chỉ khác dấu câu, khoảng trắng, ngắt dòng, số chú thích: coi như khớp
                # thử bỏ chú thích số và dấu câu cuối trước khi coi là khác
                n2 = re.sub(r"\(\d+\)|\[\d+\]", "", n).strip(" .,:;")
                if n2 and n2 in T: continue
                miss += 1
                head = n2[:30]; k = T.find(head[:18]) if head else -1
                near = T[max(0, k - 20): k + len(n2) + 40] if k >= 0 else ""
                bad.append((sent, near))
        if bad:
            rep.append(f"## {uid} ({f}) — {len(bad)} câu chưa tìm thấy nguyên văn\n")
            for s, near in bad[:60]:
                rep.append(f"- SuttaCentral: {s}\n  - PDF gần nhất: {near or '(không thấy)'}\n")
    with open(out, "w", encoding="utf-8") as fo:
        fo.write("# Đối chiếu Luật tạng: bản SuttaCentral ↔ PDF tamtangpaliviet.net (chỉ đối chiếu, chưa sửa gì)\n\n")
        fo.write(f"Số câu đã so: {tot}. Chưa tìm thấy nguyên văn trong PDF: {miss} ({100 * miss / max(tot, 1):.1f}%).\n"
                 "Câu khác nhau có thể do lỗi số hoá, do bản in đã sửa, hoặc do máy tách chữ PDF (ngắt dòng, chú thích). Người rà soát xem từng câu.\n\n")
        fo.write("".join(rep))
    print("đã so", tot, "câu; chưa thấy", miss)
    for line in "".join(rep).splitlines()[:40]: print(line)   # vài mẫu để xem ngay trong nhật ký chạy

if __name__ == "__main__":
    main()
