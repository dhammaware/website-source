# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Mở các trang đọc /dpt/ cho máy tìm kiếm (Sư duyệt 01/12/2026: "Mở link công khai").

Thay dòng noindex bằng thẻ của seo_meta.py trên các trang đã có (kể cả Trường Bộ, vốn không dựng lại).
Trang người góp sức /dpt/contribute/ giữ noindex. Chạy lại không đổi gì (đã có thẻ thì bỏ qua).
Dùng: python3 tools/dpt/open_index.py [gốc kho]
"""
import pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from seo_meta import meta

NOIDX = '<meta name="robots" content="noindex, nofollow">\n'


def main(root):
    n = 0
    for f in sorted(pathlib.Path(root, "dpt").glob("**/index.html")):
        rel = f.relative_to(root).as_posix()
        if rel.startswith("dpt/contribute/") or NOIDX not in (s := f.read_text("utf-8")):
            continue
        title = re.search(r"<title>([^<]*)</title>", s).group(1)
        canon = re.search(r'<link rel="canonical" href="https://dhammaware\.org([^"]+)">\n', s)
        import html
        s = s.replace(NOIDX, "", 1)
        s = s.replace(canon.group(0), canon.group(0) + meta(html.unescape(title), canon.group(1)) + "\n", 1)
        f.write_text(s, "utf-8"); n += 1
    print("Đã mở", n, "trang")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ".")
