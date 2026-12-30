#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Kiểm thử index_sets.py: năm hàng, số có dấu phân cách, đủ Việt và Anh, đọc lại dạng mới ra đúng kết quả cũ, trang thật khớp."""
import pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import index_sets as ix

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
DN = '<h3 class="toc-h3" id="dn-x">X</h3>\n<ol class="toc">\n<li><a href="/dpt/dn1/"><span class="toc-n">DN 1</span></a></li>\n</ol>'

def main():
    counts = {"dn": 34, "mn": 152, "sn": 1805, "an": 1395, "kn": 12}
    out = ix.render(counts, DN)
    assert out.count('<details class="idx-set"') == 5
    assert "1.805 bài" in out and "1,805 suttas" in out and "1805" not in out.replace('data-n="1805"', "")
    assert 'href="/dpt/mn/"' in out and 'href="/dpt/kn/"' in out and 'href="/dpt/dn1/"' in out
    for w in ("Long Discourses", "Middle-length Discourses", "Connected Discourses", "Numerical Discourses", "Minor Collection"):
        assert w in out, w
    assert "invite-bar" not in out and "gioi-thieu-muc-luc" not in out
    assert out.count("dpt-i") == 1 and "lang=\"vi\"" in out and "lang=\"en\"" in out   # đúng MỘT (i), có đủ hai ngôn ngữ
    # một dòng phạm vi, đủ hai ngôn ngữ, mỗi bản dẫn sang đúng bản ngôn ngữ của trang Tipiṭaka
    scope = re.findall(r'<p class="idx-scope">.*?</p>', out)
    assert len(scope) == 1 and "Hòa thượng Thích Minh Châu" in scope[0]
    assert all(f'href="https://tipitaka.dhammaware.org/{lang}/"' in scope[0] for lang in ("vi", "en"))
    # đọc lại dạng mới ra đúng số liệu và danh sách
    page = "<body>" + out + "</body>"
    c2, dn2 = ix.parse(page)
    assert c2 == counts and dn2 == DN, (c2, dn2)
    # trang thật (nếu đã dựng theo dạng mới) khớp với render từ chính số liệu của nó
    real = (ROOT / "dpt" / "index.html").read_text("utf-8")
    if 'class="idx-sets"' in real:
        c, dn = ix.parse(real)
        i = real.index('<main class="read">'); j = real.index("</main>") + 7
        assert real[i:j] == ix.render(c, dn), "dpt/index.html lệch với index_sets.render"
        assert sum(c.values()) == 3398, sum(c.values())   # đủ 3.398 bài
        assert len(re.findall(r'href="/dpt/dn\d+/"', real)) == c["dn"]
    # trang mục lục từng bộ: viết lại ra đúng dạng, chạy lại giống hệt, danh sách bài còn nguyên
    for k, total in (("mn", 152), ("sn", 1805), ("an", 1395), ("kn", 12)):
        pg = (ROOT / "dpt" / k / "index.html").read_text("utf-8")
        if 'class="idx"' not in pg: continue
        assert "gioi-thieu-muc-luc" not in pg and pg.count("dpt-i") == 1, k
        n = int(re.search(r'<p class="title-sub" data-n="(\d+)"', pg).group(1)); assert n == total, (k, n)
        assert len(re.findall(r'<li><a href="/dpt/', pg)) >= (total if k != "kn" else 12), k
        i = pg.index('<main class="read">'); j = pg.index('<h3 class="toc-h3"', i) if k != "kn" or True else 0
        m = re.search(r'data-tr="([^"]*)"', pg); import html as _h
        assert pg[i:j].rstrip() == ix.sub_head({"mn": "Trung Bộ", "sn": "Tương Ưng Bộ", "an": "Tăng Chi Bộ", "kn": "Tiểu Bộ"}[k], next(p for kk, _a, _v, _e, p in ix.SETS if kk == k), n, _h.unescape(m.group(1))).rstrip(), k
    print("OK")

if __name__ == "__main__":
    main()
