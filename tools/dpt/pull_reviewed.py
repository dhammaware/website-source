#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Kéo danh sách bài đã rà soát hoàn chỉnh từ đường công khai /api/dpt/reviewed về dpt/reviewed.json.

Không khoá bí mật, không email: máy chủ chỉ trả mã bài. Tệp ra ổn định (không ngày giờ), nên chạy lại không đổi gì thì không có commit.
Không lấy được hoặc câu trả lời sai dạng thì thoát 1 và KHÔNG ghi đè tệp cũ.
Chạy tay: python3 tools/dpt/pull_reviewed.py [gốc kho]   (đổi địa chỉ bằng biến DPT_REVIEWED_API)"""
import http.client, json, os, pathlib, re, sys, time, urllib.error, urllib.request

ROOT = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent.parent
OUT = ROOT / "dpt" / "reviewed.json"
API = os.environ.get("DPT_REVIEWED_API", "https://dhammaware.org/api/dpt/reviewed")
AGENT = "DhammaWare-reviewed"   # nhãn mặc định của urllib bị chặn 403 trước khi tới Worker
TRIES = 3
WAIT = float(os.environ.get("DPT_RETRY_WAIT", "20"))
SUTTA = re.compile(r"[a-z]+\d+(\.\d+)*(-\d+)?")

def parse(data):
    """Kiểm chặt câu trả lời; trả danh sách mã bài đã sắp xếp, không trùng."""
    if not isinstance(data, dict) or set(data) != {"ok", "suttas"} or data["ok"] is not True or not isinstance(data["suttas"], list):
        raise ValueError("câu trả lời không đúng dạng")
    for s in data["suttas"]:
        if not isinstance(s, str) or not SUTTA.fullmatch(s): raise ValueError("mã bài lạ")
    return sorted(set(data["suttas"]))

def closed_suttas():
    """Bài có hàng đóng không qua người rà (data/dpt/closed-tasks.tsv). Máy chủ thấy hàng ấy là xong,
    nhưng chữ chưa ai rà, nên không được coi là bài đã rà soát hoàn chỉnh."""
    path = ROOT / "data" / "dpt" / "closed-tasks.tsv"
    if not path.exists(): return set()
    return {ln.split("\t")[0] for ln in path.read_text("utf-8").splitlines() if ln.strip() and not ln.startswith("#")}

def fetch():
    req = urllib.request.Request(API, headers={"User-Agent": AGENT})
    for n in range(1, TRIES + 1):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except (OSError, http.client.HTTPException, ValueError) as e:
            if n == TRIES or (isinstance(e, urllib.error.HTTPError) and e.code != 429 and e.code < 500): raise
            print(f"Lần {n}: {e}; thử lại."); time.sleep(WAIT * n)

def main():
    try:
        closed = closed_suttas()
        suttas = [s for s in parse(fetch()) if s not in closed and "*" not in closed]
    except (OSError, http.client.HTTPException, ValueError) as e:
        print(f"::error::Không lấy được danh sách bài đã rà soát ({e})."); return 1
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"v": 1, "suttas": suttas}, ensure_ascii=False, indent=1) + "\n", "utf-8")
    print(f"{len(suttas)} bài đã rà soát hoàn chỉnh.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
