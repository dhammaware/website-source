# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Áp lời dẫn đầu trang đọc vào các trang đã dựng (không cần dữ liệu ghép đoạn) và đổi số ?v= của dpt.css/dpt.js.

Dùng: python3 tools/dpt/apply_reading_intro.py <thư mục dpt> <số phiên bản>
"""
import glob, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reading_intro import apply_intro  # noqa: E402

root, ver = sys.argv[1], sys.argv[2]
changed = skipped = 0
for f in sorted(glob.glob(os.path.join(root, "**", "index.html"), recursive=True)):
    src = open(f, encoding="utf-8").read()
    out = apply_intro(src)
    out = re.sub(r'(/assets/dpt\.(?:css|js))\?v=\w+', r'\1', out)   # không gắn ?v= (xem _headers)
    if out != src:
        open(f, "w", encoding="utf-8").write(out); changed += 1
    else:
        skipped += 1
print(f"đổi {changed} trang, giữ {skipped} trang")
