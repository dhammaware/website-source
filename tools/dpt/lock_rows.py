# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
# DhammaPāṭha — khoá hàng đã xong (Sư duyệt 08/12/2026: "không cho tách đoạn lại làm xáo trộn kết quả đã có").
# Hàng đã có đính chính được chấp nhận thì ghi mã băm của chữ Pāli và chữ Việt gốc (chữ máy sửa đã trả về data-o)
# vào data/dpt/khoa-hang.json. Khi dựng lại trang, --check báo lỗi nếu hàng khoá đổi ranh giới hay đổi chữ gốc,
# để lần dựng ấy không được commit (xem dpt-nap-kinh.yml).
# Chạy: python3 tools/dpt/lock_rows.py --update <kho>   (thêm hàng mới khoá; không bao giờ gỡ khoá)
#       python3 tools/dpt/lock_rows.py --check <kho>    (thoát 1 nếu có hàng khoá bị đổi)
import hashlib, html, json, pathlib, re, sys

ROW = re.compile(r'<p class="para pali" lang="pi"><span class="n">([^<]*)</span>(.*?)</p>\s*'
                 r'<p class="para" lang="vi"><span class="n">[^<]*</span>(.*?)</p>', re.S)

def orig_text(frag):
    """Chữ của một ô, với chữ máy đã sửa trả về chữ gốc (data-o)."""
    frag = re.sub(r'<span class="fx[^"]*" data-o="([^"]*)"[^>]*>.*?</span>', lambda m: m.group(1), frag, flags=re.S)
    return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", frag))).strip()

def row_hash(pali_frag, vi_frag):
    return hashlib.sha256((orig_text(pali_frag) + "\n" + orig_text(vi_frag)).encode("utf-8")).hexdigest()[:16]

def page_rows(kho, sutta):
    p = pathlib.Path(kho) / "dpt" / sutta / "index.html"
    if not p.exists(): return None
    out = {}
    for lab, pal, vi in ROW.findall(p.read_text("utf-8")):
        out.setdefault(lab, row_hash(pal, vi))
    return out

def load(kho):
    f = pathlib.Path(kho) / "data" / "dpt" / "khoa-hang.json"
    return f, (json.loads(f.read_text("utf-8")) if f.exists() else {})

def update(kho):
    f, lock = load(kho); added = 0
    for c in sorted((pathlib.Path(kho) / "data" / "dpt" / "dinh-chinh").glob("*.json")):
        sutta = c.stem; rows = page_rows(kho, sutta)
        if rows is None: continue
        for it in json.loads(c.read_text("utf-8")):
            lab = it["row_label"]
            if lab in rows and lab not in lock.get(sutta, {}):
                lock.setdefault(sutta, {})[lab] = rows[lab]; added += 1
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(lock, ensure_ascii=False, indent=1, sort_keys=True) + "\n", "utf-8")
    print(f"Khoá thêm {added} hàng; tổng {sum(len(v) for v in lock.values())}.")
    return 0

def check(kho):
    _, lock = load(kho); bad = []
    for sutta, labs in lock.items():
        rows = page_rows(kho, sutta)
        for lab, h in labs.items():
            if rows is None or lab not in rows: bad.append(f"{sutta} {lab}: hàng khoá không còn")
            elif rows[lab] != h: bad.append(f"{sutta} {lab}: chữ gốc hoặc ranh giới của hàng khoá đã đổi")
    for b in bad[:50]: print(b)
    print(f"{len(bad)} hàng khoá bị đổi." if bad else "Mọi hàng khoá còn nguyên.")
    return 1 if bad else 0

if __name__ == "__main__":
    mode, kho = sys.argv[1], sys.argv[2]
    sys.exit(update(kho) if mode == "--update" else check(kho) if mode == "--check" else 2)
