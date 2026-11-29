#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
"""Dựng hàng việc cho tình nguyện viên DhammaPāṭha từ chính các trang đọc /dpt/<bài>/index.html.

Mỗi hàng của trang (Pāli | Việt | trạng thái) thành một việc. Việc máy nghi ngờ lên trước:
  ghep_doan  (300) "Máy nghi ngờ ghép đoạn: cần xem"
  thieu_viet (250) "Pāli chưa có câu Việt tương ứng: cần xem"
  thieu_pali (250) "Câu Việt chưa có đoạn Pāli tương ứng: cần xem"
  ra_soat    (100) "Chưa rà soát"
Trong cùng mức: theo thứ tự bộ kinh Sư đã chốt (Trường, Trung, Tăng Chi, Tương Ưng, Tiểu Bộ), rồi số bài, rồi thứ tự hàng.

Ghi ra một tệp SQL để nạp vào D1 (chạy lại được: hàng đã có thì giữ nguyên, không ghi đè việc đang làm):
  python3 tools/dpt_tasks.py > /tmp/dpt-tasks.sql
  cd workers/dpt-api && npx wrangler d1 execute dpt --remote --file /tmp/dpt-tasks.sql
Tệp SQL chỉ chứa chữ kinh vốn đã công khai trên trang; không chứa dữ liệu người dùng.
Tuỳ chọn: --only dn1,dn2 (chỉ vài bài), --kinds ghep_doan,thieu_viet (chỉ vài loại), --groups dn,mn (chỉ vài bộ).
Mặc định chỉ nạp các bộ ghi trong data/dpt/hang-viec-bo.txt (30/11/2026: dn,mn). Lý do: cả kho có hơn 77.000 hàng,
vượt hạn mức ghi miễn phí mỗi ngày của D1 (100.000 dòng, tính cả chỉ mục); mở thêm bộ nào thì thêm vào tệp ấy,
mỗi lần một bộ, theo thứ tự Sư chốt."""
import html, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ORDER = ["dn", "mn", "an", "sn", "kn", "vinaya"]   # thứ tự bộ kinh Sư chốt 16/11/2026; Luật tạng nạp 30/11/2026, xếp sau
KINDS = {
    "Máy nghi ngờ ghép đoạn": ("ghep_doan", 300, "Máy nghi ngờ hai đoạn này ghép chưa đúng nhau."),
    "Pāli chưa có câu Việt": ("thieu_viet", 250, "Đoạn Pāli chưa có câu Việt tương ứng."),
    "Câu Việt chưa có đoạn Pāli": ("thieu_pali", 250, "Câu Việt chưa có đoạn Pāli tương ứng."),
    "Chưa rà soát": ("ra_soat", 100, "Chưa ai rà soát hàng này."),
}
ROW = re.compile(r'<p class="para pali" lang="pi">(.*?)</p>\s*<p class="para" lang="vi">(.*?)</p>\s*<p class="para"><span class="ph">([^<]*)</span></p>', re.S)

def plain(fragment):
    label = re.match(r'<span class="n">([^<]*)</span>', fragment)
    body = fragment[label.end():] if label else fragment
    low = len(re.findall(r'class="s low"', body))
    text = re.sub(r"<[^>]+>", "", body)
    text = html.unescape(re.sub(r"\s+", " ", text)).strip()
    return (label.group(1).strip() if label else "—"), text, low

def kind_of(status):
    for prefix, k in KINDS.items():
        if status.startswith(prefix): return k
    return None

KN = ("kp", "dhp", "ud", "iti", "snp", "vv", "pv", "thag", "thig", "tha-ap", "thi-ap", "bv", "cp", "ja", "mnd", "cnd", "ps", "ne", "pe", "mil")
def sort_key(name):
    if name.startswith("pli-tv"): grp = "vinaya"
    else:
        grp = re.match(r"[a-z]+(?:-ap)?", name).group(0)
        if grp in KN: grp = "kn"
    nat = tuple(int(x) if x.isdigit() else x for x in re.findall(r"\d+|[a-z\-]+", name))   # thứ tự tự nhiên: sn12.2 trước sn12.10
    return (ORDER.index(grp) if grp in ORDER else len(ORDER), nat)

def q(s):
    return "NULL" if s is None else "'" + s.replace("'", "''") + "'"

def main(argv):
    only = kinds = None
    if "--only" in argv: only = set(argv[argv.index("--only") + 1].split(","))
    if "--kinds" in argv: kinds = set(argv[argv.index("--kinds") + 1].split(","))
    gfile = ROOT / "data" / "dpt" / "hang-viec-bo.txt"
    groups = set(argv[argv.index("--groups") + 1].split(",")) if "--groups" in argv else \
             (set(re.findall(r"[a-z]+", gfile.read_text("utf-8").split("#")[0])) if gfile.exists() else None)
    pages = sorted((p.parent.name for p in (ROOT / "dpt").glob("*/index.html") if re.match(r"[a-z][a-z\-]*\d", p.parent.name)), key=sort_key)
    out, n, seq = [], 0, 0
    for name in pages:
        if only and name not in only: continue
        if groups and not only and ORDER[sort_key(name)[0]] not in groups: continue
        h = (ROOT / "dpt" / name / "index.html").read_text("utf-8")
        for row_no, m in enumerate(ROW.finditer(h), 1):
            k = kind_of(m.group(3))
            if not k or (kinds and k[0] not in kinds): continue
            kind, prio, note = k
            label, pali, lowp = plain(m.group(1))
            label_v, vi, lowv = plain(m.group(2))
            if label == "—": label = label_v
            if lowp or lowv: note += f" Có {max(lowp, lowv)} cụm máy chưa chắc ranh giới câu (gạch chấm trên trang)."
            seq += 1
            # updated_at = 0: đánh dấu hàng do máy nạp; priority cộng thêm phần thứ tự để giữ đúng thứ tự bộ kinh.
            out.append(
                "INSERT INTO tasks (sutta, row_no, row_label, kind, priority, pali, vi, machine_note, status, updated_at) VALUES "
                f"({q(name)}, {row_no}, {q(label)}, {q(kind)}, {prio * 100000 - seq}, {q(pali or '—')}, {q(vi or '—')}, {q(note)}, 'open', 0) "
                "ON CONFLICT (sutta, row_no) DO NOTHING;")
            n += 1
    sys.stdout.write("\n".join(out) + "\n")
    print(f"-- {n} việc từ {len(pages) if not only else len(only)} bài", file=sys.stderr)

if __name__ == "__main__":
    main(sys.argv[1:])
