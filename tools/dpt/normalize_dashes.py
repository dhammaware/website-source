#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""DhammaPāṭha: cột Việt không dùng gạch dài (Sư dặn 01/01/2027).

Gạch dài U+2014, U+2015 trong đoạn lang="vi" đổi thành gạch ngắn: mở lời thoại là "- ", chữ ghép là "-" liền,
chen giữa câu là " - ". Cột Pāli giữ nguyên. Chạy SAU fix_words.py, TRƯỚC apply_text_corrections.py; chạy lại cho kết quả giống hệt.

  python3 tools/dpt/normalize_dashes.py <kho website>           (đổi)
  python3 tools/dpt/normalize_dashes.py --check <kho website>   (thoát 1 nếu còn gạch dài)
"""
import html, json, pathlib, re, sys

from apply_text_corrections import flatten, strip_marks

LONG = "—―"
# Cặp âm tiết của một chữ ghép hay tên riêng: gạch nối liền, không chen dấu cách
COMPOUNDS = {("Tỷ", "kheo"), ("Tỷ", "Kheo"), ("kheo", "Ni"), ("Sa", "môn"), ("Niết", "bàn"), ("Bồ", "tát"), ("Dạ", "xoa"), ("A", "tu"),
             ("tỳ", "ni"), ("kiết", "già"), ("đa", "la"), ("Ma", "kiệt"), ("lăng", "tần"), ("Khứ", "nậu"), ("Migāra", "màtu"),
             ("vimuttiphalà", "nisamsam"), ("nànà", "gocaràni"), ("Kusinārā", "Upavattana"), ("Parinimiitta", "Vasavattī"),
             ("Brahmā", "Kāyikā"), ("Cùla", "Kokanadā"), ("Hat", "Thaha")}
VI = re.compile(r'(<p class="para" lang="vi">)(.*?)(</p>)', re.S)
ATTR = re.compile(r'\b(data-o|title)="([^"]*)"')

def replacements(text):
    """Trả [(vị trí, chữ thay)] cho mọi gạch dài trong một đoạn chữ."""
    out = []
    for i, c in enumerate(text):
        if c not in LONG: continue
        left, right = re.search(r"(\w*)$", text[:i]).group(1), re.match(r"\w*", text[i + 1:]).group(0)
        if (left, right) in COMPOUNDS: out.append((i, "-")); continue
        before, after = text[i - 1:i], text[i + 1:i + 2]
        pre = " " if before and not before.isspace() and before not in "“\"‘([-" + LONG else ""
        suf = " " if not after or (not after.isspace() and after not in ".,;:!?)" + LONG) else ""
        out.append((i, pre + "-" + (suf if after else "")))
    return out

def normalize(text):
    for i, new in reversed(replacements(text)): text = text[:i] + new + text[i + 1:]
    return text

def fix_fragment(frag):
    text, pos = flatten(frag)
    for i, new in reversed(replacements(text)):
        a, b = pos[i]
        frag = frag[:a] + new + frag[b:]
    return ATTR.sub(lambda m: f'{m.group(1)}="{html.escape(normalize(html.unescape(m.group(2))), quote=True)}"'
                    if any(c in html.unescape(m.group(2)) for c in LONG) else m.group(0), frag)

def fix_page(page):
    return VI.sub(lambda m: m.group(1) + fix_fragment(m.group(2)) + m.group(3), page)

NUMBER = re.compile(r'^<span class="n">[^<]*</span>')   # nhãn số đoạn, không phải lời kinh

def has_long(page):
    return any(c in html.unescape(NUMBER.sub("", m.group(2))) for m in VI.finditer(page) for c in LONG)

def main(argv):
    check = "--check" in argv
    repo = pathlib.Path([a for a in argv[1:] if not a.startswith("--")][0])
    changed, count = [], 0
    for p in sorted((repo / "dpt").glob("*/index.html")):
        old = p.read_text("utf-8")
        if not has_long(old): continue
        count += sum(flatten(m.group(2))[0].count(c) for m in VI.finditer(old) for c in LONG)
        changed.append(p.parent.name)
        # Dấu của chỗ đã duyệt được trả về chữ gốc trước; apply_text_corrections.py áp lại ngay sau
        if not check: p.write_text(fix_page(strip_marks(old)), "utf-8")
    print(json.dumps({"pages": len(changed), "dashes": count}))
    if check and changed: sys.exit("Còn gạch dài: " + ", ".join(changed[:20]))

if __name__ == "__main__":
    main(sys.argv)
