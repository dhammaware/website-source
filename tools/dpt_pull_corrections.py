#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Kéo các đính chính DhammaPāṭha ĐÃ CHẤP NHẬN từ máy chủ về kho (data/dpt/dinh-chinh/<bài>.json).

Đường /api/dpt/corrections là đường công khai, chỉ trả những gì vốn sẽ hiện trên trang đọc (mã bài, hàng, quyết định,
chữ đề xuất, lý do, tên hiển thị người rà soát, ngày; tên người kiểm không công khai). Không có email, không cần khoá bí mật nào.
Chạy bởi .github/workflows/dpt-dinh-chinh.yml; chạy tay: python3 tools/dpt_pull_corrections.py
Không có đính chính mới thì thoát 0. Không lấy được hoặc câu trả lời sai dạng thì thoát 1, để lần chạy hiện là thất bại."""
import http.client, json, os, pathlib, re, sys, time, urllib.request, urllib.error

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "dpt" / "dinh-chinh"
API = os.environ.get("DPT_API", "https://dhammaware.org/api/dpt/corrections")
# Phải tự xưng tên: nhãn mặc định "Python-urllib/x.y" bị chặn 403 trước khi tới Worker (xem tools/dpt/tu_dien_nhap.py).
AGENT = "DhammaWare-dinh-chinh"
TRIES = 3
WAIT = float(os.environ.get("DPT_RETRY_WAIT", "20"))   # giây, nhân theo số lần đã thử
MAX_LEN = {"new_text": 20000, "note": 2000}            # new_text: bằng MAX_PROPOSAL trong assets/dpt-word.js
FIELDS = {"id": int, "sutta": str, "row_no": int, "row_label": str, "kind": str, "decision": str,
          "old_text": (str, type(None)), "new_text": (str, type(None)), "note": (str, type(None)),
          "by_name": str, "accepted_at": int}
KINDS = {"ghep_doan", "thieu_viet", "thieu_pali", "ra_soat", "chinh_ta"}

def check(item):
    if set(item) != set(FIELDS): raise ValueError(f"trường lạ: {sorted(set(item) ^ set(FIELDS))}")
    for k, t in FIELDS.items():
        if not isinstance(item[k], t): raise ValueError(f"{k} sai kiểu")
    # Có cả mã gộp nhiều bài, ví dụ an1.1-10.
    if not re.fullmatch(r"[a-z]+\d+(\.\d+)*(-\d+)?", item["sutta"]): raise ValueError("mã bài lạ")
    if item["kind"] not in KINDS or item["decision"] not in ("keep", "change"): raise ValueError("loại lạ")
    for k, n in MAX_LEN.items():
        if item[k] and len(item[k]) > n: raise ValueError(f"{k} quá dài")

def last_id():
    best = 0
    for f in OUT.glob("*.json"):
        for it in json.loads(f.read_text("utf-8")): best = max(best, it["id"])
    return best

def fetch(after):
    """Một trang đính chính. Lỗi tạm (mạng, 429, 5xx) thì thử lại; lỗi khác hoặc hết lượt thử thì ném ra."""
    req = urllib.request.Request(f"{API}?after={after}&limit=500", headers={"User-Agent": AGENT})
    for n in range(1, TRIES + 1):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                data = json.load(r)
            break
        except (OSError, http.client.HTTPException, ValueError) as e:   # URLError, HTTPError, timeout, JSON hỏng
            if n == TRIES or (isinstance(e, urllib.error.HTTPError) and e.code != 429 and e.code < 500): raise
            print(f"Lần {n}: {e}; thử lại."); time.sleep(WAIT * n)
    if not isinstance(data, dict) or data.get("ok") is not True or not isinstance(data.get("items"), list):
        raise ValueError("câu trả lời không đúng dạng")
    return data

def main():
    after, added = last_id(), 0
    while True:
        try:
            data = fetch(after)
        except (OSError, http.client.HTTPException, ValueError) as e:
            print(f"::error::Không lấy được đính chính từ máy chủ ({e})."); return 1
        items = data["items"]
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
