#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""DhammaPāṭha — gộp các mục từ điển người góp sức góp, ĐÃ DUYỆT, vào data/dpt/ten-rieng.tsv (không dùng AI).

Đọc đường công khai /api/dpt/tu-dien/da-nhan (không tên người, không email), chỉ lấy mục có số lớn hơn số đã gộp
lần trước (data/dpt/tu-dien-gop.json), rồi:
  - dòng đã có: đổi trang_thai, pali, loai theo mục đã nhận; dòng mới: thêm. nguon = gop, ghi_chu = "góp <ngày>, đề xuất số <n>".
  - dòng Sư đã quyết (duyet, di-ban, giu, hoặc nguon = su) chỉ đổi khi mục do Quản trị duyệt (admin = true); không thì bỏ qua và báo.
  - không bao giờ xoá dòng.
Ghi bản tóm tắt Markdown (--tom-tat) để workflow dpt-tu-dien.yml đưa vào mô tả PR. Không có mục mới thì không đổi tệp nào.

  python3 tools/dpt/tu_dien_nhap.py <kho website> [--url URL | --tep items.json] [--tom-tat tom-tat.md]
"""
import datetime, json, os, sys, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fix_words as F
import ten_rieng as R

URL = "https://dhammaware.org/api/dpt/tu-dien/da-nhan"
TRANG_THAI = ("duyet", "di-ban", "giu")
LOAI = ("nguoi", "noi", "khac")
VN = datetime.timezone(datetime.timedelta(hours=7))

def fetch(url, after):
    items = []
    while True:
        req = urllib.request.Request(f"{url}?after={after}", headers={"User-Agent": "DhammaWare-tu-dien"})
        with urllib.request.urlopen(req, timeout=30) as r:
            page = json.load(r).get("items", [])
        if not page: return items
        items += page
        after = page[-1]["id"]
        if len(page) < 500: return items

def valid(it):
    """Kiểm lại từng mục như máy chủ (phòng dữ liệu lạ): chữ Pāli chỉ chữ cái Pāli, trạng thái và loại đúng danh sách."""
    if not isinstance(it.get("id"), int) or it.get("trang_thai") not in TRANG_THAI: return False
    v = str(it.get("viet") or "")
    if not (2 <= len(v) <= 60) or any(c in v for c in "\t\n<>{}"): return False
    p = str(it.get("pali") or "")
    if it["trang_thai"] != "giu" and not p: return False
    if p and (len(p) > 60 or not all(c.isalpha() or c == " " for c in p) or any(c in p for c in "\t\n")): return False
    return it.get("loai") in LOAI + (None, "")

def apply(rows, items):
    """Trả (đã gộp, bỏ qua). rows: khoá → dòng (sửa tại chỗ)."""
    done, skipped = [], []
    for it in items:
        if not valid(it):
            skipped.append((it, "dữ liệu không hợp lệ")); continue
        key = F.td_key(it["viet"])
        old = rows.get(key)
        if old and (old.get("trang_thai") in R.KEEP or old.get("nguon") == "su") and not it.get("admin"):
            skipped.append((it, f"dòng Sư đã quyết ({old.get('trang_thai')}), mục không do Quản trị duyệt")); continue
        day = datetime.datetime.fromtimestamp(int(it.get("reviewed_at") or 0) / 1000, VN).strftime("%d/%m/%Y")
        new = dict(old) if old else {c: "" for c in R.COLS}
        if not old:
            new.update(viet=it["viet"], so_lan="", bai=it.get("sutta") or "")
        new.update(pali=(it.get("pali") or new.get("pali") or ""), loai=(it.get("loai") or new.get("loai") or ""),
                   trang_thai=it["trang_thai"], nguon="gop", ghi_chu=f"góp {day}, đề xuất số {it['id']}")
        rows[key] = new
        done.append((it, old))
    return done, skipped

def summary(done, skipped):
    L = ["Các mục từ điển tên riêng do người góp sức góp, đã được duyệt trên trang Việc cần làm (không ghi tên người góp).", "",
         "| Số | Chữ Việt | Pāli | Trạng thái | Người duyệt |", "|---|---|---|---|---|"]
    for it, old in done:
        st = f"{old.get('trang_thai')} → {it['trang_thai']}" if old else f"mới · {it['trang_thai']}"
        L.append(f"| {it['id']} | {it['viet']} | {it.get('pali') or '—'} | {st} | {'Quản trị' if it.get('admin') else 'người được giao'} |")
    if skipped:
        L += ["", "Bỏ qua:"] + [f"- {it.get('id')} {it.get('viet')}: {why}" for it, why in skipped]
    return "\n".join(L) + "\n"

def main(argv):
    repo = argv[1]
    tsv = os.path.join(repo, "data", "dpt", "ten-rieng.tsv")
    state_p = os.path.join(repo, "data", "dpt", "tu-dien-gop.json")
    state = json.load(open(state_p, encoding="utf-8")) if os.path.exists(state_p) else {"last": 0}
    if "--tep" in argv: items = [i for i in json.load(open(argv[argv.index("--tep") + 1], encoding="utf-8")) if i["id"] > state["last"]]
    else: items = fetch(argv[argv.index("--url") + 1] if "--url" in argv else URL, state["last"])
    if not items:
        print(json.dumps({"moi": 0}, ensure_ascii=False)); return 0
    F.load_td(tsv)
    rows = {k: {c: r.get(c, "") for c in R.COLS} for k, r in F.TD.items()}
    done, skipped = apply(rows, sorted(items, key=lambda i: i["id"]))
    if done: R.write(tsv, rows)
    state["last"] = max(i["id"] for i in items)
    with open(state_p, "w", encoding="utf-8") as f: json.dump(state, f); f.write("\n")
    if "--tom-tat" in argv:
        with open(argv[argv.index("--tom-tat") + 1], "w", encoding="utf-8") as f: f.write(summary(done, skipped))
    print(json.dumps({"moi": len(items), "gop": len(done), "bo_qua": len(skipped)}, ensure_ascii=False))
    return 0

if __name__ == "__main__":
    sys.exit(main(sys.argv))
