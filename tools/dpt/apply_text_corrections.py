#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""DhammaPāṭha — áp các đính chính Sư đã duyệt vào trang kinh (Sư giao 30/12/2026).

Nguồn duy nhất: data/dpt/text-corrections/<bộ>.jsonl, mỗi dòng một chỗ, CHỈ gồm chỗ đã duyệt:
  id        mã riêng, không dùng lại (dn-0001)
  sutta seg bài và số câu Pāli; seg phải nằm trong đúng hàng có chữ cần sửa
  type      typo | punctuation | omission | name | meaning | consistency
  wrong     chữ đang có trên trang sau khi máy rà chữ (fix_words.py); right: chữ đã duyệt
  nth       lần xuất hiện thứ mấy của `wrong` trong hàng (từ 1)
  basis     typo | pali | parallel | uniform;  pali: chữ Pāli dẫn chứng;  see: các câu lặp, dạng "dn2:16.1"
  lot approved_date
Công cụ chỉ thay phần chữ khác nhau, giữ chữ gốc ở data-o để cột 2 (bản dịch đúng như nguồn) không đổi:
  <span class="fx hd" data-o="chữ gốc" data-c="dn-0001" title="…">chữ đã duyệt</span>
Dấu câu thêm ngay sau một chữ máy đã sửa (.fx) thành dấu riêng, data-o=" ".
Chạy SAU fix_words.py. Chạy lại được: dấu cũ được trả về chữ gốc rồi áp lại. Trang không khớp `wrong` thì dừng, không ghi gì.

  python3 tools/dpt/apply_text_corrections.py <kho website>           (áp)
  python3 tools/dpt/apply_text_corrections.py --check <kho website>   (chỉ so, thoát 1 nếu trang chưa khớp dữ liệu)
"""
import collections, difflib, html, json, pathlib, re, sys

TYPES = ("typo", "punctuation", "omission", "name", "meaning", "consistency")
BASES = ("typo", "pali", "parallel", "uniform")
GROUPS = ("dn", "mn", "sn", "an", "kn")
REQUIRED = ("id", "sutta", "seg", "type", "wrong", "right", "nth", "basis", "lot", "approved_date")
OPTIONAL = ("pali", "see")
ROW = re.compile(r'(<p class="para pali" lang="pi">)(.*?)(</p>\s*<p class="para" lang="vi">)(.*?)(</p>)', re.S)
MARK = re.compile(r'<span class="fx hd" data-o="([^"]*)" data-c="([^"]*)"[^>]*>.*?</span>', re.S)
NO_CHAR = " "   # data-o của dấu câu thêm mới: bản dịch gốc không có chữ nào ở đó
TOKEN = re.compile(r"\s+|[^\W_]+|.", re.S)
BASIS_VI = {"typo": "Lỗi gõ", "pali": "Theo chữ Pāli", "parallel": "Theo câu lặp", "uniform": "Viết thống nhất trong bài"}


class LedgerError(Exception):
    pass


def group_of(sutta):
    m = re.match(r"[a-z]+", sutta).group(0)
    return m if m in GROUPS else "kn"

def load_ledger(repo):
    """Đọc và kiểm dữ liệu đã duyệt; trả danh sách theo thứ tự tệp."""
    out, seen = [], set()
    for g in GROUPS:
        p = pathlib.Path(repo) / "data" / "dpt" / "text-corrections" / f"{g}.jsonl"
        if not p.exists(): continue
        for n, line in enumerate(p.read_text("utf-8").splitlines(), 1):
            if not line.strip(): continue
            e, at = json.loads(line), f"{p.name}:{n}"
            miss = [k for k in REQUIRED if k not in e]
            extra = [k for k in e if k not in REQUIRED + OPTIONAL]
            if miss or extra: raise LedgerError(f"{at}: thiếu khoá {miss}, thừa khoá {extra}")
            if e["type"] not in TYPES or e["basis"] not in BASES: raise LedgerError(f"{at}: loại hoặc căn cứ lạ")
            if not re.fullmatch(rf"{g}-\d{{4,}}", e["id"]) or e["id"] in seen: raise LedgerError(f"{at}: mã {e['id']} sai dạng hoặc trùng")
            if group_of(e["sutta"]) != g: raise LedgerError(f"{at}: bài {e['sutta']} không thuộc bộ {g}")
            if e["wrong"] == e["right"] or not e["wrong"] or not e["right"]: raise LedgerError(f"{at}: chữ sai và chữ đúng không hợp lệ")
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", e["approved_date"]): raise LedgerError(f"{at}: thiếu ngày duyệt")
            if e["basis"] == "pali" and not e.get("pali") or e["basis"] == "parallel" and not e.get("see"):
                raise LedgerError(f"{at}: căn cứ thiếu dẫn chứng")
            seen.add(e["id"]); e["group"] = g; out.append(e)
    return out

def fold_d(s):
    """Lỗi mã Ð/ð (máy đã sửa sẵn) coi như Đ/đ khi so chữ; độ dài không đổi."""
    return s.replace("Ð", "Đ").replace("ð", "đ")

def changes(wrong, right, join=True):
    """Các đoạn khác nhau tối thiểu [(đầu, cuối, chữ mới)] trong `wrong`; không đoạn nào rỗng ở hai phía."""
    a, b = TOKEN.findall(wrong), TOKEN.findall(right)
    ops = [list(o[1:]) for o in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes() if o[0] != "equal"]
    out = []
    for i1, i2, j1, j2 in ops:
        # Chỗ chỉ thêm hoặc chỉ bớt: kéo thêm chữ liền trước (hoặc liền sau) để có chữ mà đánh dấu
        while not "".join(a[i1:i2]).strip() or not "".join(b[j1:j2]).strip():
            left = i1 > 0 and j1 > 0 and (not a[i1 - 1].isspace() or i2 >= len(a) or a[i2].isspace())
            if left: i1, j1 = i1 - 1, j1 - 1
            else: i2, j2 = i2 + 1, j2 + 1
        # Chỗ khác nhau dính nhau hoặc chỉ cách một dấu cách thì gộp cho liền chữ
        if out and (i1 < out[-1][1] or join and all(t.isspace() for t in a[out[-1][1]:i1])): out[-1][1], out[-1][3] = max(i2, out[-1][1]), max(j2, out[-1][3])
        else: out.append([i1, i2, j1, j2])
    return [(len("".join(a[:i1])), len("".join(a[:i2])), "".join(b[j1:j2])) for i1, i2, j1, j2 in out]

def flatten(frag):
    """Chữ hiện trên trang và vị trí của từng chữ trong HTML: (chữ, [(đầu, cuối) trong HTML])."""
    text, pos = [], []
    start = re.match(r'<span class="n">[^<]*</span>', frag)
    for m in re.compile(r"<[^>]*>|&[^;\s]+;|.", re.S).finditer(frag, start.end() if start else 0):
        t = m.group(0)
        if t.startswith("<") and len(t) > 1: continue
        c = html.unescape(t)
        for ch in c: text.append(ch); pos.append(m.span())
    return "".join(text), pos

def tip(e, orig):
    s = (f"Chữ gốc: {orig}" if orig.strip() else "Thêm dấu câu") + f" · {BASIS_VI[e['basis']]}"
    if e.get("pali"): s += f": {e['pali']}" if e["basis"] == "pali" else f" (Pāli: {e['pali']})"
    if e.get("see"): s += " · Xem " + ", ".join(e["see"])
    y, m, d = e["approved_date"].split("-")
    return s + f" · Duyệt {d}/{m}/{y}"

def fix_row(frag, entries):
    """Áp mọi chỗ của một hàng cùng lúc, vị trí tính trên chữ trước khi sửa."""
    text, pos = flatten(frag)
    plain, spans = fold_d(text), []
    for e in entries:
        at = -1
        for _ in range(e["nth"]):
            at = plain.find(fold_d(e["wrong"]), at + 1)
            if at < 0: raise LedgerError(f"{e['id']} ({e['sutta']} {e['seg']}): không thấy “{e['wrong']}” lần {e['nth']} trong hàng")
        parts = changes(e["wrong"], e["right"])
        # Dấu câu dời từ câu này sang câu kia: đánh dấu riêng ở mỗi câu, không vắt qua ranh giới nhóm câu
        if any(re.search(r'class="s(?: low)?"', frag[pos[at + a][0]:pos[at + b - 1][1]]) for a, b, _ in parts): parts = changes(e["wrong"], e["right"], join=False)
        for a, b, new in parts: spans.append((at + a, at + b, new, e))
    spans.sort(key=lambda s: s[0])
    for x, y in zip(spans, spans[1:]):
        if x[1] > y[0]: raise LedgerError(f"{x[3]['id']} và {y[3]['id']} chồng lên nhau")
    for a, b, new, e in reversed(spans):
        h1, h2 = pos[a][0], pos[b - 1][1]
        # Chỉ thêm dấu câu ngay sau chữ máy đã sửa: giữ nguyên dấu của máy, đặt dấu câu thành dấu riêng (data-o là một dấu cách)
        after = re.match(r"</span>", frag[h2:])
        if new.startswith(plain[a:b]) and re.fullmatch(r"[^\w\s]+", new[b - a:]) and after and re.search(r'<span class="fx" [^>]*>[^<]*$', frag[:h2]):
            at = h2 + after.end()
            frag = (frag[:at] + f'<span class="fx hd" data-o="{NO_CHAR}" data-c="{e["id"]}" title="{html.escape(tip(e, NO_CHAR), quote=True)}">'
                    + html.escape(new[b - a:], quote=False) + "</span>" + frag[at:])
            continue
        # Chữ nằm trọn trong một dấu của máy (.fx, .fq) thì thay cả dấu ấy
        for m in re.finditer(r'<span class="f[xq](?: ma)?"[^>]*>[^<]*</span>', frag):
            if m.start() < h1 < m.end(): h1 = m.start()
            if m.start() < h2 < m.end(): h2 = m.end()
        if '<span class="sn">' in frag[h1:h2] and frag[:h1].endswith("</span>"): h1 -= len("</span>")
        piece = frag[h1:h2]
        orig = html.unescape(re.sub(r"<[^>]+>", "", re.sub(r'<span class="f[xq](?: ma)?" data-o="([^"]*)"[^>]*>[^<]*</span>', r"\1", piece)))
        # Máy ngắt câu nhầm ngay giữa chỗ sửa (“v.” | “V …”): bỏ mốc ngắt câu .sn, giữ nguyên nhóm câu .s
        piece = re.sub(r'</span>(\s*)<span class="sn">', r"\1", piece)
        if re.search(r'class="(?:s|sn|s low)"', piece) or piece.count("<span") != piece.count("</span>"): raise LedgerError(f"{e['id']}: chỗ sửa vắt qua hai câu, tách thành hai dòng")
        if fold_d(html.unescape(re.sub(r"<[^>]+>", "", piece))) != plain[a:b]: raise LedgerError(f"{e['id']}: chỗ sửa cắt ngang một chữ máy đã đánh dấu")
        if fold_d(orig) != plain[a:b] and 'class="fx"' in piece:
            raise LedgerError(f"{e['id']}: chữ này máy đã sửa từ “{orig}”; sửa ở từ điển tên riêng, không sửa ở đây")
        esc = lambda s: html.escape(s, quote=True)
        frag = (frag[:h1] + f'<span class="fx hd" data-o="{esc(orig)}" data-c="{e["id"]}" title="{esc(tip(e, orig))}">'
                + html.escape(new, quote=False) + "</span>" + frag[h2:])
    return frag

def strip_marks(page):
    return MARK.sub(lambda m: "" if m.group(1) == NO_CHAR else html.escape(html.unescape(m.group(1)), quote=False), page)

def apply_page(page, entries):
    """Trả trang đã áp `entries` (của đúng bài này). Lỗi khớp thì ném LedgerError."""
    page, todo, used = strip_marks(page), collections.defaultdict(list), set()
    rows = list(ROW.finditer(page))
    where = {}
    for i, m in enumerate(rows):
        for s in re.findall(r'data-id="([^"]+)"', m.group(2)): where.setdefault(s, i)
    for e in entries:
        if e["seg"] not in where: raise LedgerError(f"{e['id']}: không có câu {e['seg']} trong {e['sutta']}")
        todo[where[e["seg"]]].append(e)
    for i in sorted(todo, reverse=True):
        m = rows[i]
        page = page[:m.start(4)] + fix_row(m.group(4), todo[i]) + page[m.end(4):]
    return page

def main(argv):
    check = "--check" in argv
    repo = pathlib.Path([a for a in argv[1:] if not a.startswith("--")][0])
    ledger = load_ledger(repo)
    by = collections.defaultdict(list)
    for e in ledger: by[e["sutta"]].append(e)
    # Trang còn dấu cũ mà dữ liệu không còn dòng nào cũng phải trả về chữ gốc
    for p in (repo / "dpt").glob("*/index.html"):
        if 'class="fx hd"' in p.read_text("utf-8"): by.setdefault(p.parent.name, [])
    new, errors = {}, []
    for s in sorted(by):
        p = repo / "dpt" / s / "index.html"
        try:
            old = p.read_text("utf-8"); out = apply_page(old, by[s])
            if out != old: new[p] = out
        except (LedgerError, OSError) as x: errors.append(str(x))
    if errors: sys.exit("Dừng, chưa ghi gì:\n" + "\n".join(errors))
    if check and new: sys.exit("Trang chưa khớp dữ liệu đã duyệt: " + ", ".join(p.parent.name for p in new) + "\nChạy: python3 tools/dpt/apply_text_corrections.py .")
    if not check:
        for p, out in new.items(): p.write_text(out, "utf-8")
    print(json.dumps({"corrections": len(ledger), "suttas": len([s for s in by if by[s]]), "changed_pages": len(new)}, ensure_ascii=False))

if __name__ == "__main__":
    main(sys.argv)
