#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Dựng hàng việc cho tình nguyện viên DhammaPāṭha từ chính các trang đọc /dpt/<bài>/index.html.

Sư dặn 07/12/2026: tình nguyện viên LUÔN nhận hàng có chữ nghi sai chính tả, KHÔNG nhận hàng yêu cầu kiểm tách đoạn.
Nên mặc định chỉ dựng một loại việc:
  chinh_ta   (400) hàng có chữ máy nghi (gạch sóng .fq ở cột 3), không bị máy nghi ghép đoạn
  chinh_ta   (350) hàng có chữ máy đã sửa (tô xanh .fx, không kể lỗi mã .fx.ma, chỗ đã duyệt .fx.hd) để người xác nhận (cuốn chiếu, Sư dặn 07/12/2026)
Các loại ghep_doan, thieu_viet, thieu_pali, ra_soat không còn dựng cho tình nguyện viên (--all-kinds để dựng đủ như trước,
dành cho việc của Quản trị hay thử). Hàng đã có trong D1 mà đủ điều kiện chinh_ta thì đổi loại (chỉ khi còn ở trạng thái open).
Trong cùng mức: theo thứ tự bộ kinh Sư đã chốt (Trường, Trung, Tăng Chi, Tương Ưng, Tiểu Bộ), rồi số bài, rồi thứ tự hàng.

Tiết kiệm lượt ghi D1 (13/12/2026; gói miễn phí 100.000 dòng mỗi ngày, tính cả chỉ mục; mỗi lần đẩy main là một lần nạp):
  - hàng đã có chỉ được UPDATE khi kind, priority, ease hoặc machine_note thật sự khác (nạp lại y nguyên: ghi 0 dòng);
  - priority tính từ vị trí bài và số hàng, KHÔNG từ số đếm chạy qua mọi bài: một bài đổi thì bài khác không bị đánh số lại.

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
ORDER = ["dn", "mn", "an", "sn", "kn"]          # thứ tự bộ kinh Sư chốt 16/11/2026 (chỉ Kinh tạng)
KINDS = {
    "Máy nghi ngờ ghép đoạn": ("ghep_doan", 300, "Máy nghi ngờ hai đoạn này ghép chưa đúng nhau."),
    "Pāli chưa có câu Việt": ("thieu_viet", 250, "Đoạn Pāli chưa có câu Việt tương ứng."),
    "Câu Việt chưa có đoạn Pāli": ("thieu_pali", 250, "Câu Việt chưa có đoạn Pāli tương ứng."),
    "Chưa rà soát": ("ra_soat", 100, "Chưa ai rà soát hàng này."),
}
SPELL = ("chinh_ta", 400, "Máy nghi có chữ viết chưa đúng ở hàng này (chữ gạch sóng ở cột 3).")
SPELL_FIXED = ("chinh_ta", 350, "Máy đã sửa chữ ở hàng này (chữ tô xanh ở cột 3); xin xác nhận máy sửa đúng.")
ROW = re.compile(r'<p class="para pali" lang="pi">(.*?)</p>\s*<p class="para" lang="vi">(.*?)</p>\s*<p class="para"><span class="ph">([^<]*)</span></p>', re.S)

# Cột máy được phép sửa ở hàng còn open. Chỉ sửa khi có cột khác thật (IS NOT so được cả NULL).
# vi: trang kinh đổi chữ (đính chính đã duyệt, máy rà lại) thì hàng chưa ai nhận phải theo chữ mới; không thì máy chủ
# vẫn so đề xuất với chữ cũ.
REFRESH = ("kind", "priority", "ease", "vi", "machine_note")
UPDATE_IF_CHANGED = ("UPDATE SET " + ", ".join(f"{c} = excluded.{c}" for c in REFRESH) + " WHERE tasks.status = 'open' AND ("
                     + " OR ".join(f"tasks.{c} IS NOT excluded.{c}" for c in REFRESH) + ");")

def closed_rows():
    """Hàng đã đóng theo lời Sư (data/dpt/closed-tasks.tsv): không phát cho tình nguyện viên nữa.
    row_no là "*" thì đóng cả bài; dòng "*", "*" đóng mọi bài."""
    f = ROOT / "data" / "dpt" / "closed-tasks.tsv"
    if not f.exists(): return set()
    cells = (l.split("\t") for l in f.read_text("utf-8").splitlines() if l and not l.startswith("#"))
    return {(c[0], c[1] if c[1] == "*" else int(c[1])) for c in cells}

def plain(fragment):
    label = re.match(r'<span class="n">([^<]*)</span>', fragment)
    body = fragment[label.end():] if label else fragment
    low = len(re.findall(r'class="s low"', body))
    text = re.sub(r"<[^>]+>", "", body)
    text = html.unescape(re.sub(r"\s+", " ", text)).strip()
    return (label.group(1).strip() if label else "—"), text, low

def ease_of(vi_html, pali, vi):
    """Độ dễ của hàng chính tả (Sư duyệt 08/12/2026, cuốn chiếu): càng cao càng dễ, phát trước.
    Ít chữ nghi, hàng ngắn, chữ nghi có chứng cứ (chữ máy đã sửa) thì dễ; nhiều chữ nghi, hàng dài thì khó."""
    fq = len(re.findall(r'class="fq"', vi_html)); fx = len(re.findall(r'class="fx(?! ma| hd)', vi_html))
    n = len(vi.split()) + len(pali.split())
    score = 1000 - 120 * max(0, fq - 1) - 40 * max(0, fx - 1) - min(n, 400) - (200 if fq and not fx else 0)
    return max(score, 0)

def kind_of(status):
    for prefix, k in KINDS.items():
        if status.startswith(prefix): return k
    return None

KN = ("kp", "dhp", "ud", "iti", "snp", "vv", "pv", "thag", "thig", "tha-ap", "thi-ap", "bv", "cp", "ja", "mnd", "cnd", "ps", "ne", "pe", "mil")
def sort_key(name):
    grp = re.match(r"[a-z]+(?:-ap)?", name).group(0)
    if grp in KN: grp = "kn"
    nat = tuple(int(x) if x.isdigit() else x for x in re.findall(r"\d+|[a-z\-]+", name))   # thứ tự tự nhiên: sn12.2 trước sn12.10
    return (ORDER.index(grp) if grp in ORDER else len(ORDER), nat)

def q(s):
    return "NULL" if s is None else "'" + s.replace("'", "''") + "'"

def main(argv):
    only = kinds = None
    all_kinds = "--all-kinds" in argv
    if "--only" in argv: only = set(argv[argv.index("--only") + 1].split(","))
    if "--kinds" in argv: kinds = set(argv[argv.index("--kinds") + 1].split(","))
    gfile = ROOT / "data" / "dpt" / "hang-viec-bo.txt"
    groups = set(argv[argv.index("--groups") + 1].split(",")) if "--groups" in argv else \
             (set(re.findall(r"[a-z]+", gfile.read_text("utf-8").split("#")[0])) if gfile.exists() else None)
    pages = sorted((p.parent.name for p in (ROOT / "dpt").glob("*/index.html") if re.match(r"[a-z][a-z\-]*\d", p.parent.name)), key=sort_key)
    out, n = [], 0
    closed = set() if all_kinds else closed_rows()   # --all-kinds chỉ để thử: dựng đủ
    close_all = ("*", "*") in closed
    if close_all:
        out.append("UPDATE tasks SET status = 'done', claimed_by = NULL, claim_expires = NULL "
                   "WHERE kind = 'chinh_ta' AND status IN ('open', 'claimed');")
        closed = set()
    for name, row_no in sorted(closed, key=str):
        if only and name not in only: continue
        if row_no != "*" and (name, "*") in closed: continue   # đã đóng cả bài
        out.append("UPDATE tasks SET status = 'done', claimed_by = NULL, claim_expires = NULL "
                   f"WHERE sutta = {q(name)} AND " + ("kind = 'chinh_ta'" if row_no == "*" else f"row_no = {row_no}")
                   + " AND status IN ('open', 'claimed');")
    # pos đếm trên MỌI bài (trước khi lọc --only/--groups) để mở thêm bộ không làm đổi số của bài đã nạp.
    for pos, name in enumerate(pages):
        if only and name not in only: continue
        if groups and not only and ORDER[sort_key(name)[0]] not in groups: continue
        h = (ROOT / "dpt" / name / "index.html").read_text("utf-8")
        for row_no, m in enumerate(ROW.finditer(h), 1):
            if close_all or (name, row_no) in closed or (name, "*") in closed: continue
            k = kind_of(m.group(3))
            vi_html = m.group(2)
            if k and k[0] == "ra_soat" and 'class="fq"' in vi_html: k = SPELL            # chữ máy nghi: ưu tiên hơn
            elif k and k[0] == "ra_soat" and re.search(r'class="fx(?! ma| hd)', vi_html): k = SPELL_FIXED   # chữ máy đã sửa: người xác nhận
            elif not all_kinds: k = None   # hàng bị máy nghi ghép đoạn hay không có chữ nghi: không đưa cho tình nguyện viên
            if not k or (kinds and k[0] not in kinds): continue
            kind, prio, note = k
            label, pali, lowp = plain(m.group(1))
            label_v, vi, lowv = plain(m.group(2))
            if label == "—": label = label_v
            if lowp or lowv: note += f" Có {max(lowp, lowv)} cụm máy chưa chắc ranh giới câu (gạch chấm trên trang)."
            # updated_at = 0: đánh dấu hàng do máy nạp; priority trừ đi phần thứ tự (vị trí bài, số hàng) để giữ đúng
            # thứ tự bộ kinh. Một bài có dưới 10.000 hàng.
            priority = prio * 10**8 - (pos * 10**4 + row_no)
            ease = ease_of(m.group(2), pali or "", vi or "") if kind == "chinh_ta" else 0
            out.append(
                "INSERT INTO tasks (sutta, row_no, row_label, kind, priority, ease, pali, vi, machine_note, status, updated_at) VALUES "
                f"({q(name)}, {row_no}, {q(label)}, {q(kind)}, {priority}, {ease}, {q(pali or '—')}, {q(vi or '—')}, {q(note)}, 'open', 0) "
                "ON CONFLICT (sutta, row_no) DO "
                + (UPDATE_IF_CHANGED if kind == "chinh_ta" else "NOTHING;"))
            n += 1
    sys.stdout.write("\n".join(out) + "\n")
    print(f"-- {n} việc từ {len(pages) if not only else len(only)} bài", file=sys.stderr)

if __name__ == "__main__":
    main(sys.argv[1:])
