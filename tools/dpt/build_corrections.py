#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Dựng dpt/corrections/<bài>.json và dpt/corrections/index.json từ các đính chính đã chấp nhận.

Đọc data/dpt/dinh-chinh/<bài>.json (do tools/dpt_pull_corrections.py kéo về mỗi đêm). Mỗi hàng của một bài lấy quyết định
MỚI NHẤT (id lớn nhất): "change" thì ghi chữ cột 3 đã chấp nhận; "keep" thì hàng giữ chữ máy, không ghi gì.
Đầu ra chỉ có mã bài, số hàng, nhãn đoạn và chữ đã chấp nhận: không tên người, không lý do, không email (dpt.js áp lên cột 3 lúc đọc và lúc in).
Chạy tay: python3 tools/dpt/build_corrections.py [gốc kho]. Chạy lại cho kết quả giống hệt; bài hết đính chính thì tệp bị xoá."""
import json, pathlib, re, sys

ROOT = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent.parent
SRC = ROOT / "data" / "dpt" / "dinh-chinh"
OUT = ROOT / "dpt" / "corrections"
SUTTA = re.compile(r"[a-z]+\d+(\.\d+)*(-\d+)?")

def build(items):
    """Từ danh sách đính chính của một bài: {số hàng: {"label", "text"}} theo quyết định mới nhất của từng hàng."""
    latest = {}
    for it in sorted(items, key=lambda x: x["id"]):
        latest[it["row_no"]] = it
    rows = {}
    for row_no in sorted(latest):
        it = latest[row_no]
        if it["decision"] == "change" and it.get("new_text"):
            rows[str(row_no)] = {"label": it["row_label"], "text": it["new_text"]}
    return rows

def write(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=1, sort_keys=True) + "\n", "utf-8")

def main():
    suttas = []
    wanted = set()
    for f in sorted(SRC.glob("*.json")) if SRC.exists() else []:
        sutta = f.stem
        if not SUTTA.fullmatch(sutta): continue
        rows = build(json.loads(f.read_text("utf-8")))
        if not rows: continue
        OUT.mkdir(parents=True, exist_ok=True)
        write(OUT / f"{sutta}.json", {"v": 1, "sutta": sutta, "rows": rows})
        suttas.append(sutta); wanted.add(f"{sutta}.json")
    if OUT.exists():
        for f in OUT.glob("*.json"):
            if f.name != "index.json" and f.name not in wanted: f.unlink()
    if suttas:
        write(OUT / "index.json", {"v": 1, "suttas": suttas})
    elif (OUT / "index.json").exists():
        (OUT / "index.json").unlink()
    print(f"{len(suttas)} bài có đính chính.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
