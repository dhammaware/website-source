#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Đếm kho kinh DhammaPāṭha từ chính các trang đọc đã có trong kho, ghi dpt/stats.json.
Thẻ DhammaPāṭha ở trang chủ đọc tệp này để hiện số liệu (không có số liệu giả).
- Một bài "đã sửa xong" khi không còn đoạn nào mang trạng thái chờ ("Chưa rà soát", "Máy nghi ngờ…").
- Chỉ đếm bộ kinh đã có bài trong kho; bộ chưa nạp không ghi.
Chạy: python3 tools/build_dpt_stats.py  (sau mỗi lần dựng lại trang /dpt/)."""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
GROUPS = [("dn", "Trường Bộ", "Dīgha Nikāya"), ("mn", "Trung Bộ", "Majjhima Nikāya"),
          ("sn", "Tương Ưng Bộ", "Saṃyutta Nikāya"), ("an", "Tăng Chi Bộ", "Aṅguttara Nikāya"),
          ("kn", "Tiểu Bộ", "Khuddaka Nikāya")]
KN = ("kp", "dhp", "ud", "iti", "snp", "vv", "pv", "thag", "thig", "tha-ap", "thi-ap", "bv", "cp", "ja", "mnd", "cnd", "ps", "ne", "pe", "mil", "kn")
PENDING = ("Chưa rà soát", "Máy nghi ngờ")

def group_of(name):
    m = re.match(r"[a-z]+(?:-ap)?", name).group(0)
    return "kn" if m in KN else m

def main():
    cnt = {g[0]: 0 for g in GROUPS}; pending = done = paras = paras_open = 0
    for f in sorted((ROOT / "dpt").glob("*/index.html")):
        if not re.search(r"\d", f.parent.name): continue   # trang mục lục của một bộ (/dpt/sn/…), không phải bài
        h = f.read_text("utf-8")
        st = re.findall(r'class="ph">([^<]*)', h)
        if not st: continue
        g = group_of(f.parent.name)
        if g not in cnt: continue
        cnt[g] += 1; paras += len(st)
        op = sum(1 for s in st if s.startswith(PENDING)); paras_open += op
        if op: pending += 1
        else: done += 1
    total = pending + done
    # Công khai: chỉ tổng số và số theo bộ. Số "chờ sửa", "đã xong" chỉ đưa cho Worker (kho-kinh.json), trả sau khi kiểm quyền.
    out = {"total": total, "paras": paras,
           "groups": [{"key": k, "vi": vi, "en": en, "n": cnt[k]} for k, vi, en in GROUPS if cnt[k]]}
    (ROOT / "dpt" / "stats.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", "utf-8")
    kept = {"total": total, "pending": pending, "done": done, "paras_open": paras_open}
    (ROOT / "workers" / "dpt-api" / "src" / "kho-kinh.json").write_text(json.dumps(kept, ensure_ascii=False, indent=1) + "\n", "utf-8")
    print(out, kept)

main()
