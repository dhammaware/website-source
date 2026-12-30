#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""DhammaPāṭha — dựng số liệu cho Trang Báo cáo /dpt/report/ (Sư giao 30/12/2026).

Không gõ tay con số nào:
  - "Đã duyệt": đọc data/dpt/text-corrections/*.jsonl (nguồn duy nhất của chỗ Sư đã duyệt).
  - "Máy sửa": đếm dấu .fx (chữ Pāli) và .fx.ma (lỗi bảng mã Ð) trên chính các trang kinh.
Ghi: hai bảng số trong dpt/report/index.html (giữa hai mốc report:begin, report:end) và dpt/report/<bộ>.json (danh sách,
trang chỉ tải khi người đọc mở bộ ấy). Kiểm chéo: số dòng dữ liệu = số chỗ mang dấu trên trang kinh = số dòng báo cáo.
Chạy SAU apply_text_corrections.py.

  python3 tools/dpt/build_correction_report.py <kho website>
  python3 tools/dpt/build_correction_report.py --check <kho website>   (thoát 1 nếu ba con số lệch hoặc tệp chưa mới)
"""
import collections, html, json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from apply_text_corrections import GROUPS, ROW, TYPES, LedgerError, flatten, group_of, load_ledger

GROUP_NAMES = {"dn": ("Trường Bộ", "Long Discourses"), "mn": ("Trung Bộ", "Middle-length Discourses"), "sn": ("Tương Ưng Bộ", "Connected Discourses"),
               "an": ("Tăng Chi Bộ", "Numerical Discourses"), "kn": ("Tiểu Bộ", "Minor Collection")}
# Hai loại đầu do máy sửa, sáu loại sau là chỗ đã duyệt
TYPE_NAMES = {"encoding": ("Bảng mã (Ð thay cho Đ)", "Encoding (Ð in place of Đ)"), "diacritics": ("Dấu chữ Pāli", "Pāli diacritics"),
              "typo": ("Gõ nhầm, chính tả", "Typing and spelling"), "punctuation": ("Viết hoa, dấu câu", "Capitals and punctuation"),
              "omission": ("Sót, thừa chữ", "Missing or extra words"), "name": ("Tên riêng", "Proper names"),
              "meaning": ("Nghĩa lệch bản Pāli", "Meaning differs from the Pāli"), "consistency": ("Chưa nhất quán", "Inconsistent wording")}
MACHINE = re.compile(r'<span class="fx( ma)?" data-o="([^"]*)"[^>]*>([^<]*)</span>')
HL_MAX = 60

def bi(tag, vi, en, cls=""):
    c = f' class="{cls}"' if cls else ""
    return f'<{tag}{c}><span lang="vi">{vi}</span><span lang="en">{en}</span></{tag}>'

def num(n):
    if not n: return "–"
    en = f"{n:,}"
    return en if n < 1000 else f'<span lang="vi">{en.replace(",", ".")}</span><span lang="en">{en}</span>'

def highlight(e):
    """Chữ để tô khi mở liên kết ?hl=: chữ đã duyệt, cắt gọn ở ranh giới chữ (trang đã hết chữ cũ)."""
    s = e["right"]
    if len(s) <= HL_MAX: return s
    k = next(i for i, (a, b) in enumerate(zip(e["wrong"] + "\0", s)) if a != b)   # chỗ bắt đầu khác
    start = s.rfind(" ", 0, max(0, k - 12)) + 1
    return s[start:start + HL_MAX].rsplit(" ", 1)[0]

def scan(repo):
    """Quét trang kinh: dấu đã duyệt, chữ hiện ở hàng có dấu ấy, và chỗ máy sửa theo bộ."""
    marked, rows_text = collections.Counter(), {}
    encoding = collections.Counter(); pairs = {g: {} for g in GROUPS}
    for p in sorted((repo / "dpt").glob("*/index.html")):
        s = p.parent.name
        if not re.search(r"\d", s): continue
        t = p.read_text("utf-8")
        if 'class="fx' not in t: continue
        g = group_of(s)
        for m in ROW.finditer(t):
            vi = m.group(4)
            if 'class="fx' not in vi: continue
            ids = set(re.findall(r'class="fx hd" data-o="[^"]*" data-c="([^"]+)"', vi))
            for i in ids: marked[i] += 1; rows_text[i] = flatten(vi)[0]
            seg = (re.search(r'data-id="([^"]+)"', m.group(2)) or [None, ""])[1]
            for ma, old, new in MACHINE.findall(vi):
                if ma: encoding[g] += 1; continue
                k = (html.unescape(old), html.unescape(new))
                if k in pairs[g]: pairs[g][k][0] += 1
                else: pairs[g][k] = [1, s, seg]
    return marked, rows_text, encoding, pairs

def build(repo):
    ledger = load_ledger(repo)
    marked, rows_text, encoding, pairs = scan(repo)
    ids = {e["id"] for e in ledger}
    errors = [f"{i}: có trong dữ liệu, không thấy trên trang kinh" for i in sorted(ids - set(marked))]
    errors += [f"{i}: có trên trang kinh, không có trong dữ liệu" for i in sorted(set(marked) - ids)]
    errors += [f"{i}: nằm ở {n} hàng" for i, n in marked.items() if n != 1]
    errors += [f"{e['id']}: chữ đã duyệt chưa hiện đủ trên trang" for e in ledger if e["id"] in rows_text and e["right"].replace(" ", "") not in rows_text[e["id"]].replace(" ", "")]
    if errors: raise LedgerError("\n".join(errors))
    files, listed = {}, 0
    machine = {g: sum(v[0] for v in pairs[g].values()) for g in GROUPS}
    for g in GROUPS:
        rows = [{"id": e["id"], "sutta": e["sutta"], "seg": e["seg"], "type": e["type"], "wrong": e["wrong"], "right": e["right"], "basis": e["basis"],
                 **({"pali": e["pali"]} if e.get("pali") else {}), **({"see": e["see"]} if e.get("see") else {}), "hl": highlight(e)}
                for e in ledger if e["group"] == g]
        listed += len(rows)
        # Mỗi cặp chữ máy sửa: [chữ cũ, chữ mới, số chỗ, bài và câu của chỗ đầu tiên]
        mach = [[o, n, v[0], v[1], v[2]] for (o, n), v in sorted(pairs[g].items(), key=lambda x: (-x[1][0], x[0]))]
        head = json.dumps({"group": g}, ensure_ascii=False)[1:-1]
        lines = lambda xs: "[" + ",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in xs) + "]"
        files[repo / "dpt" / "report" / f"{g}.json"] = "{" + head + ',\n"approved":' + lines(rows) + ',\n"machine":' + lines(mach) + "}\n"
    n_ledger, n_pages = len(ledger), len(marked)
    if not n_ledger == n_pages == listed: raise LedgerError(f"ba con số lệch: dữ liệu {n_ledger}, trang kinh {n_pages}, báo cáo {listed}")
    # ---- hai bảng số trong trang ----
    by_g = collections.Counter(e["group"] for e in ledger); by_t = collections.Counter(e["type"] for e in ledger)
    head = lambda a, b: "<thead><tr>" + bi("th", a, b) + bi("th", "Máy sửa", "Fixed by machine") + bi("th", "Đã duyệt", "Approved") + "</tr></thead>"
    row = lambda name, m, a, cls="": f"<tr{cls}>" + bi("th", *name) + f"<td>{num(m)}</td><td>{num(a)}</td></tr>"
    tot_e, tot_m = sum(encoding.values()), sum(machine.values())
    total = row(("Tổng cộng", "Total"), tot_e + tot_m, n_ledger, ' class="sum"')
    t1 = "\n".join([row(GROUP_NAMES[g], encoding[g] + machine[g], by_g[g]) for g in GROUPS] + [total])
    t2 = "\n".join([row(TYPE_NAMES["encoding"], tot_e, 0), row(TYPE_NAMES["diacritics"], tot_m, 0)] + [row(TYPE_NAMES[t], 0, by_t[t]) for t in TYPES] + [total])
    tabs = "\n".join(f'<details class="idx-set" data-group="{g}">\n<summary>{bi("span", *GROUP_NAMES[g], "idx-name")}<span class="idx-n">'
                     + num(encoding[g] + machine[g] + by_g[g]) + '</span></summary>\n<div class="idx-body" data-list></div>\n</details>' for g in GROUPS)
    block = (f'<div class="rp-tables">\n<table class="rp-t">\n{bi("caption", "Theo bộ kinh", "By collection")}\n{head("Bộ kinh", "Collection")}\n<tbody>\n{t1}\n</tbody>\n</table>\n'
             f'<table class="rp-t">\n{bi("caption", "Theo loại lỗi", "By type")}\n{head("Loại lỗi", "Type")}\n<tbody>\n{t2}\n</tbody>\n</table>\n</div>\n'
             '<p class="rp-cross">' + f'<span lang="vi">Đối chiếu chỗ đã duyệt: tệp dữ liệu {n_ledger}, trang kinh {n_pages}, danh sách dưới đây {listed}.</span>'
             + f'<span lang="en">Cross-check of approved corrections: data file {n_ledger}, sutta pages {n_pages}, list below {listed}.</span></p>\n'
             + bi("h2", "Danh sách chi tiết", "Detailed list") + "\n"
             + bi("p", "Chọn một bộ để xem từng chỗ. Bấm vào số đoạn để mở đúng chỗ ấy trong bài kinh.", "Choose a collection to see each place. Press the passage number to open that place in the sutta.", "rp-hint")
             + f'\n<div class="idx-sets">\n{tabs}\n</div>')
    page = repo / "dpt" / "report" / "index.html"
    old = page.read_text("utf-8")
    new, n = re.subn(r"(<!-- report:begin[^>]*-->\n).*?(\n<!-- report:end -->)", lambda m: m.group(1) + block + m.group(2), old, flags=re.S)
    if n != 1: raise LedgerError("dpt/report/index.html thiếu mốc report:begin, report:end")
    files[page] = new
    return files, {"approved": n_ledger, "machine_encoding": tot_e, "machine_pali": tot_m, "machine_pairs": sum(len(v) for v in pairs.values())}

def main(argv):
    repo = pathlib.Path([a for a in argv[1:] if not a.startswith("--")][0])
    try: files, info = build(repo)
    except LedgerError as x: sys.exit("Báo cáo chưa khớp:\n" + str(x))
    stale = [p for p, t in files.items() if not p.exists() or p.read_text("utf-8") != t]
    if "--check" in argv:
        if stale: sys.exit("Trang Báo cáo chưa mới: " + ", ".join(p.name for p in stale) + "\nChạy: python3 tools/dpt/build_correction_report.py .")
    else:
        for p in stale: p.write_text(files[p], "utf-8")
    print(json.dumps({**info, "changed_files": len(stale)}, ensure_ascii=False))

if __name__ == "__main__":
    main(sys.argv)
