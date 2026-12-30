# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Rút ngắn <title> và og:title của các trang bài kinh /dpt/<bài>/ đã dựng (Bing báo "Title too long", quá 70 ký tự).
Dùng short_title của seo_meta.py (cùng quy tắc với máy dựng). Chỉ đổi hai thẻ ấy; mô tả (description) vẫn lấy từ tiêu đề đầy đủ nên không đổi.
Chạy lại được: trang đã ngắn thì bỏ qua. Dùng: python3 tools/dpt/shorten_titles.py [--check]  (--check chỉ đếm, không ghi)"""
import glob, html, re, sys
from seo_meta import short_title, TITLE_LIMIT

TITLE = re.compile(r'<title>(.*?)</title>', re.S)
OGT = re.compile(r'(<meta property="og:title" content=")(.*?)(">)')


def main(check=False):
    total = changed = over_before = over_after = 0
    for f in sorted(glob.glob('dpt/*/index.html')):
        s = open(f, encoding='utf-8').read()
        m = TITLE.search(s)
        if not m or '<main class="read">' not in s or 'class="cols"' not in s:   # chỉ trang bài kinh, không đụng trang làm tay hay mục lục
            continue
        total += 1
        old = html.unescape(m.group(1)); new = short_title(old)
        over_before += len(old) > 70; over_after += len(new) > 70
        if new == old:
            continue
        changed += 1
        if check:
            continue
        esc = html.escape(new, quote=True)
        s = TITLE.sub(lambda _: f'<title>{html.escape(new)}</title>', s, count=1)
        s = OGT.sub(lambda mm: mm.group(1) + esc + mm.group(3), s, count=1)
        open(f, 'w', encoding='utf-8').write(s)
    print(f'{total} trang; đổi {changed}; quá 70 ký tự: trước {over_before}, sau {over_after}')


if __name__ == '__main__':
    main('--check' in sys.argv)
