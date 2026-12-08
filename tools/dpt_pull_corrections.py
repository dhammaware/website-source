#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
"""Kéo các đính chính DhammaPāṭha ĐÃ CHẤP NHẬN từ máy chủ về kho (data/dpt/dinh-chinh/<bài>.json).

Đường /api/dpt/corrections là đường công khai, chỉ trả những gì vốn sẽ hiện trên trang đọc (mã bài, hàng, quyết định,
chữ đề xuất, lý do, tên hiển thị người rà soát, ngày; tên người kiểm không công khai). Không có email, không cần khoá bí mật nào.
Chạy bởi .github/workflows/dpt-dinh-chinh.yml; chạy tay: python3 tools/dpt_pull_corrections.py
Máy chủ chưa chạy (404, không kết nối được) thì thoát êm, không đổi gì."""
import json, os, pathlib, re, sys, urllib.request, urllib.error

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "dpt" / "dinh-chinh"
API = os.environ.get("DPT_API", "https://dhammaware.org/api/dpt/corrections")
FIELDS = {"id": int, "sutta": str, "row_no": int, "row_label": str, "kind": str, "decision": str,
          "old_text": (str, type(None)), "new_text": (str, type(None)), "note": (str, type(None)),
          "by_name": str, "accepted_at": int}
KINDS = {"ghep_doan", "thieu_viet", "thieu_pali", "ra_soat", "chinh_ta"}

def check(item):
    if set(item) != set(FIELDS): raise ValueError(f"trường lạ: {sorted(set(item) ^ set(FIELDS))}")
    for k, t in FIELDS.items():
        if not isinstance(item[k], t): raise ValueError(f"{k} sai kiểu")
    if not re.fullmatch(r"[a-z]+\d+(\.\d+)*", item["sutta"]): raise ValueError("mã bài lạ")
    if item["kind"] not in KINDS or item["decision"] not in ("keep", "change"): raise ValueError("loại lạ")
    for k in ("new_text", "note"):
        if item[k] and len(item[k]) > 2000: raise ValueError(f"{k} quá dài")

def last_id():
    best = 0
    for f in OUT.glob("*.json"):
        for it in json.loads(f.read_text("utf-8")): best = max(best, it["id"])
    return best

def main():
    after, added = last_id(), 0
    while True:
        try:
            with urllib.request.urlopen(f"{API}?after={after}&limit=500", timeout=30) as r:
                data = json.load(r)
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as e:
            print(f"Máy chủ chưa trả lời ({e}); không đổi gì."); return 0
        items = data.get("items") or []
        if not items: break
        by = {}
        for it in items:
            check(it); by.setdefault(it["sutta"], []).append(it)
        OUT.mkdir(parents=True, exist_ok=True)
        for sutta, new in by.items():
            f = OUT / f"{sutta}.json"
            old = json.loads(f.read_text("utf-8")) if f.exists() else []
            seen = {x["id"] for x in old}
            merged = old + [x for x in new if x["id"] not in seen]
            merged.sort(key=lambda x: x["id"])
            f.write_text(json.dumps(merged, ensure_ascii=False, indent=1) + "\n", "utf-8")
            added += len(merged) - len(old)
        after = data["last"]
        if len(items) < 500: break
    print(f"Thêm {added} đính chính; mốc {after}.")
    return 0

sys.exit(main())
