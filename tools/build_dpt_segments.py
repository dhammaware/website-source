#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Ghi dpt/segments.json: danh sách mã câu Pāli (span.sg[data-id]) của từng bài trong kho kinh.
Đọc từ chính các trang /dpt/<bài>/index.html đã dựng (cùng cách với build_dpt_stats.py), không đọc nguồn ngoài.
Dùng để kiểm liên kết từ mục từ DhammaSadda sang câu kinh mà không phải quét lại cả kho (xem tools/sadda_link_report.py).
Dạng tệp: {"version": 1, "suttas": {"<bài>": {"ids": ["0.1", ...], "dup": true?}}}
- ids: mã câu theo thứ tự trong trang, đã bỏ trùng.
- dup: có khi bài là trang gộp nhiều kinh (ví dụ an1.11-20), mã câu lặp lại ở mỗi kinh nên '#<mã câu>' trỏ vào lần đầu tiên.
Chạy: python3 tools/build_dpt_segments.py  (sau mỗi lần dựng lại trang /dpt/; đã có trong dpt-nap-kinh.yml)."""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SG = re.compile(r'<span class="sg" data-id="([^"]+)"')


def collect(root):
    """{bài: {"ids": [...], "dup": True?}} cho mọi trang bài (tên thư mục có chữ số) có câu Pāli."""
    out = {}
    for f in sorted((pathlib.Path(root) / "dpt").glob("*/index.html")):
        if not re.search(r"\d", f.parent.name):
            continue  # trang mục lục của một bộ (/dpt/sn/…), không phải bài
        ids = SG.findall(f.read_text("utf-8"))
        if not ids:
            continue
        uniq = list(dict.fromkeys(ids))
        item = {"ids": uniq}
        if len(uniq) != len(ids):
            item["dup"] = True
        out[f.parent.name] = item
    return out


def main():
    root = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT
    suttas = collect(root)
    data = {"version": 1, "suttas": suttas}
    (root / "dpt" / "segments.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", "utf-8")
    dup = sum(1 for v in suttas.values() if v.get("dup"))
    print(f"dpt/segments.json: {len(suttas)} bài, {sum(len(v['ids']) for v in suttas.values())} mã câu, {dup} bài gộp có mã lặp")


if __name__ == "__main__":
    main()
