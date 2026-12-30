#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Báo trạng thái liên kết từ câu kinh của mục từ DhammaSadda sang bài kinh DhammaPāṭha, ba trạng thái:
  khớp      bài có trong kho, tìm được đúng một câu (mã câu có trong dpt/segments.json) và liên kết "Đọc câu này trong bài kinh" sẽ hiện.
  không rõ  bài có trong kho nhưng chưa nối được tới một câu (không khớp chữ, trang gộp nhiều kinh có mã câu lặp, bộ kinh trình dựng chưa nhận).
  không thấy mã bài (DN/MN/SN/AN) ghi ở ref_vi KHÔNG có trong kho: đây mới là lỗi, thoát mã 1.
Chỉ xét câu tầng "canon". Câu chú giải không liên kết sang DhammaPāṭha nên bỏ qua. Chỉ đọc, không sửa mục nào.
Dùng:  python3 tools/sadda_link_report.py [thư mục dữ liệu] [--quiet]   (cần dpt/segments.json: python3 tools/build_dpt_segments.py)"""
import json, pathlib, re, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_sadda as B

ROOT = pathlib.Path(__file__).resolve().parent.parent
CODE = re.compile(r"\b(DN|MN|SN|AN)\s?\d+(?:\.\d+)?")
OTHER = re.compile(r"\b(Dhp|Ud|Iti|Snp|Kp|Thag|Thig|Vv|Pv|Ja|Cp|Bv)\s?\d+(?:\.\d+)?")


def slug_of(code, suttas):
    """Mã SuttaCentral -> tên bài trong segments.json (cùng cách B.dpt_slug, kể cả trang gộp như an1.11-20); None nếu không có."""
    m = re.fullmatch(r"(DN|MN|SN|AN)\s?(\d+)(?:\.(\d+))?", code.strip())
    if not m:
        return None
    nk, a, b = m.group(1).lower(), m.group(2), m.group(3)
    slug = nk + a + ("." + b if b else "")
    if slug in suttas:
        return slug
    if b:
        for name in suttas:
            r = re.fullmatch(rf"{nk}{a}\.(\d+)-(\d+)", name)
            if r and int(r.group(1)) <= int(b) <= int(r.group(2)):
                return name
    return None


def classify(ex, suttas):
    """(trạng thái, lý do, bài) cho một câu kinh tầng canon."""
    ref = ex.get("ref_vi", "")
    m = CODE.search(ref)
    if not m:
        o = OTHER.search(ref)
        if not o:
            return "không rõ", "ref_vi không có mã bài đọc được", None
        slug = o.group(0).lower().replace(" ", "")
        have = "có" if slug in suttas else "không có"
        return "không rõ", f"bộ kinh {o.group(1)} trình dựng chưa nhận (chỉ DN, MN, SN, AN); bài {slug} {have} trong kho", None
    slug = slug_of(m.group(0), suttas)
    if not slug:
        return "không thấy", f"bài {m.group(0)} không có trong dpt/segments.json", None
    anchor = B.dpt_anchor(ex)
    if not anchor:
        return "không rõ", "chưa khớp được một câu trong bài", slug
    sid = anchor.split("#", 1)[1]
    if sid not in suttas[slug]["ids"]:
        return "không rõ", f"mã câu {sid} không có trong segments.json (cần dựng lại segments.json)", slug
    if suttas[slug].get("dup"):
        return "không rõ", f"{slug} là trang gộp nhiều kinh, mã câu {sid} lặp lại nên liên kết dẫn tới kinh đầu", slug
    return "khớp", "", slug


def report(src, seg_path):
    suttas = json.loads(pathlib.Path(seg_path).read_text("utf-8"))["suttas"]
    rows = []
    for f in sorted(pathlib.Path(src).glob("*.json")):
        e = json.loads(f.read_text("utf-8"))
        for i, ex in enumerate(e.get("examples", []), 1):
            if ex.get("tier") != "canon":
                continue
            st, why, slug = classify(ex, suttas)
            rows.append((e.get("id", f.stem), i, ex.get("ref_vi", "").split(" (")[0][:48], st, why))
    return rows


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    src = args[0] if args else str(ROOT / "data" / "sadda")
    seg = ROOT / "dpt" / "segments.json"
    if not seg.exists():
        print("LỖI: chưa có dpt/segments.json (chạy python3 tools/build_dpt_segments.py)")
        sys.exit(2)
    rows = report(src, seg)
    count = {k: sum(1 for r in rows if r[3] == k) for k in ("khớp", "không rõ", "không thấy")}
    if "--quiet" not in sys.argv:
        for id_, i, ref, st, why in rows:
            if st != "khớp":
                print(f"{st.upper():<10} {id_} (câu {i}, {ref}): {why}")
    print(f"Liên kết kinh: {count['khớp']} khớp, {count['không rõ']} không rõ, {count['không thấy']} không thấy (trên {len(rows)} câu canon).")
    sys.exit(1 if count["không thấy"] else 0)


if __name__ == "__main__":
    main()
