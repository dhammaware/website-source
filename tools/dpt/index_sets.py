#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Phần thân của mục lục /dpt/ (PR-4, mẫu Sư và Gemini duyệt 16/12/2026): một dòng phụ đề kèm (i), năm bộ là năm hàng <details>
thu gọn (Trường Bộ mở danh sách bài, bốn bộ còn lại mở ra một liên kết tới mục lục của bộ), số có dấu phân cách hàng nghìn.

Dùng ở hai nơi: build_pages_v3.main_index() khi dựng lại cả kho, và chạy trực tiếp để viết lại /dpt/index.html hiện có mà
KHÔNG dựng lại các trang kinh:   python3 tools/dpt/index_sets.py [gốc kho]   (chạy lại cho kết quả giống hệt)."""
import html, pathlib, re, sys

esc = lambda s: html.escape(str(s), quote=True)

# (khoá, neo cũ, tên Việt, tên Anh, tên Pāli)
SETS = [
    ("dn", "dn", "Trường Bộ", "Long Discourses", "Dīgha Nikāya"),
    ("mn", "trung-bo", "Trung Bộ", "Middle-length Discourses", "Majjhima Nikāya"),
    ("sn", "tuong-ung-bo", "Tương Ưng Bộ", "Connected Discourses", "Saṃyutta Nikāya"),
    ("an", "tang-chi-bo", "Tăng Chi Bộ", "Numerical Discourses", "Aṅguttara Nikāya"),
    ("kn", "tieu-bo", "Tiểu Bộ", "Minor Collection", "Khuddaka Nikāya"),
]
TIP_VI = "Trang Mục lục liệt kê các bài kinh có bản Pāli và bản dịch Hòa thượng Thích Minh Châu, đã được máy ghép đoạn. Bản ghép bằng máy nên còn sai sót; mỗi bài ghi rõ đoạn nào đã rà và đoạn nào còn cần xem. Bấm một bộ để mở."
TIP_EN = "The index lists the discourses that have a Pāli text and Venerable Thích Minh Châu's Vietnamese translation, aligned by paragraph by machine. Because the alignment is done by machine it may contain errors; each discourse shows which paragraphs have been reviewed and which still need a look. Choose a collection to open it."
# Phạm vi của DhammaPāṭha (Sư giao 28/12/2026): chỉ Kinh tạng, bản dịch Hòa thượng Thích Minh Châu; Tam tạng đọc ở trang Tipiṭaka.
SCOPE_VI = 'DhammaPāṭha chỉ rà soát Kinh tạng, bản dịch của Hòa thượng Thích Minh Châu. Tam tạng Pāli có ở <a href="https://tipitaka.dhammaware.org/vi/">Tàng kinh các Trưởng lão bộ</a>.'
SCOPE_EN = 'DhammaPāṭha reviews only the Sutta Piṭaka, in Venerable Thích Minh Châu’s Vietnamese translation. The full Pāli Tipiṭaka is at <a href="https://tipitaka.dhammaware.org/en/">tipitaka.dhammaware.org</a>.'
SRC_VI = "Nguồn Pāli: SuttaCentral, bản Mahāsaṅgīti (gốc Chaṭṭha Saṅgāyana). Nguồn Việt: SuttaCentral, bản dịch Hòa thượng Thích Minh Châu. Mỗi bài ghi nguồn riêng ở cuối trang."
SRC_EN = "Pāli: SuttaCentral, Mahāsaṅgīti edition. Vietnamese: SuttaCentral, translation by Ven. Thích Minh Châu. Each page names its own source."

def bi(tag, vi, en, cls=None):
    c = f' class="{cls}"' if cls else ""
    return f'<{tag}{c}><span lang="vi">{vi}</span><span lang="en">{en}</span></{tag}>'

def fmt(n, sep):
    return f"{int(n):,}".replace(",", sep)

def render(counts, dn_list):
    """counts: {khoá: số bài}; dn_list: HTML danh sách bài của Trường Bộ (h3 + ol, do toc_list dựng)."""
    rows = []
    for k, anchor, vi, en, pl in SETS:
        n = counts[k]
        head = (f'<summary><span class="idx-name"><b><span lang="vi">{esc(vi)}</span><span lang="en">{esc(en)}</span></b><i>{esc(pl)}</i></span>'
                f'<span class="idx-n"><span lang="vi">{fmt(n, ".")} bài</span><span lang="en">{fmt(n, ",")} suttas</span></span></summary>')
        if k == "dn":
            body = f'<div class="idx-body">\n{dn_list}\n</div>'
        else:
            body = (f'<div class="idx-body"><p class="idx-open"><a href="/dpt/{k}/"><span lang="vi">Mở mục lục {esc(vi)}</span>'
                    f'<span lang="en">Open the {esc(en)} index</span> ›</a></p></div>')
        rows.append(f'<details class="idx-set" id="{anchor}" data-n="{n}">\n{head}\n{body}\n</details>')
    tip = (f'<span class="dpt-i" tabindex="0" role="button" aria-label="Giải thích / Help">i<span class="dpt-tip">'
           f'<span lang="vi">{esc(TIP_VI)}</span><span lang="en">{esc(TIP_EN)}</span></span></span>')
    return ('<main class="read"><div class="idx">\n'
            + bi("h1", "Mục lục", "Index", "title") + "\n"
            + f'<p class="title-sub"><span lang="vi">Kinh tạng. Chọn một bộ rồi một bài để đọc song song Pāli và Việt.</span>'
              f'<span lang="en">The Sutta Piṭaka. Choose a collection, then a discourse, to read the Pāli and Vietnamese side by side.</span> {tip}</p>\n'
            + bi("p", SCOPE_VI, SCOPE_EN, "idx-scope") + "\n"
            + '<p class="idx-report"><a href="/dpt/report/"><span lang="vi">Báo cáo những chỗ đã sửa trên bản kinh</span><span lang="en">Report of corrections made to the texts</span> ›</a></p>\n'
            + '<div class="idx-sets">\n' + "\n".join(rows) + '\n</div>\n'
            + f'<p class="src"><span lang="vi">{esc(SRC_VI)}</span><span lang="en">{esc(SRC_EN)}</span></p>\n'
            + '</div></main>')

def parse(h):
    """Lấy số bài và danh sách Trường Bộ từ trang /dpt/ hiện có (dạng cũ hoặc dạng mới)."""
    if 'class="idx-sets"' in h:
        counts = {m.group(1): int(m.group(2)) for m in re.finditer(r'<details class="idx-set" id="([^"]+)" data-n="(\d+)"', h)}
        counts = {k: counts[a] for k, a, *_ in SETS}
        dn = re.search(r'<details class="idx-set" id="dn".*?<div class="idx-body">\n(.*?)\n</div>\n</details>', h, re.S).group(1)
        return counts, dn
    counts = {}
    for k, anchor, vi, en, pl in SETS:
        m = re.search(rf'<h2 class="toc-h" id="{anchor}">.*?<small>([\d.,]+) bài</small>', h)
        counts[k] = int(re.sub(r"[.,]", "", m.group(1)))
    i = h.index('<h2 class="toc-h" id="dn">'); i = h.index("</h2>", i) + 6
    j = h.index('<h2 class="toc-h" id="trung-bo">')
    return counts, h[i:j].strip()

def rewrite(root):
    f = pathlib.Path(root) / "dpt" / "index.html"
    h = f.read_text("utf-8")
    counts, dn = parse(h)
    i = h.index('<main class="read">'); j = h.index("</main>") + len("</main>")
    out = h[:i] + render(counts, dn) + h[j:]
    f.write_text(out, "utf-8")
    return counts


# ---------- Trang mục lục từng bộ (/dpt/mn/, /dpt/sn/, /dpt/an/, /dpt/kn/) ----------
TIP_SUB_VI = "Mục lục của bộ này liệt kê các bài kinh có bản Pāli và bản dịch Hòa thượng Thích Minh Châu, đã được máy ghép đoạn. Bản ghép bằng máy nên còn sai sót; mỗi bài ghi rõ đoạn nào đã rà và đoạn nào còn cần xem."
TIP_SUB_EN = "This index lists the discourses of this collection that have a Pāli text and Venerable Thích Minh Châu's Vietnamese translation, aligned by paragraph by machine. Because the alignment is done by machine it may contain errors; each discourse shows which paragraphs have been reviewed and which still need a look."
TR_EN = {"bản dịch Hòa thượng Thích Minh Châu": "translation by Venerable Thích Minh Châu"}
EN_OF = {vi: en for _k, _a, vi, en, _pl in SETS}

def sub_head(cvi, cpl, n, trs):
    """Đầu trang mục lục một bộ: tiêu đề hai ngôn ngữ, MỘT dòng phụ đề kèm (i); không còn khung lời dẫn cũ."""
    en = EN_OF.get(cvi, cvi)
    tr_en = TR_EN.get(trs, trs)
    tip = (f'<span class="dpt-i" tabindex="0" role="button" aria-label="Giải thích / Help">i<span class="dpt-tip">'
           f'<span lang="vi">{esc(TIP_SUB_VI)}</span><span lang="en">{esc(TIP_SUB_EN)}</span></span></span>')
    return ('<main class="read"><div class="idx">\n'
            + bi("h1", f"{esc(cvi)} · {esc(cpl)}", f"{esc(en)} · {esc(cpl)}", "title") + "\n"
            + f'<p class="title-sub" data-n="{n}" data-tr="{esc(trs)}"><span lang="vi">{fmt(n, ".")} bài có bản Việt · {esc(trs)}. Chọn một bài để đọc song song Pāli và Việt.</span>'
              f'<span lang="en">{fmt(n, ",")} suttas with a Vietnamese text · {esc(tr_en)}. Choose a discourse to read the Pāli and Vietnamese side by side.</span> {tip}</p>')

def rewrite_sub(root, k):
    """Viết lại phần đầu của /dpt/<k>/index.html (chạy lại cho kết quả giống hệt); danh sách bài giữ nguyên."""
    f = pathlib.Path(root) / "dpt" / k / "index.html"
    h = f.read_text("utf-8")
    cvi, _en, pl = next((vi, en, pl) for kk, _a, vi, en, pl in SETS if kk == k)
    m = re.search(r'<p class="title-sub" data-n="(\d+)" data-tr="([^"]*)">', h)
    if m: n, trs = int(m.group(1)), html.unescape(m.group(2))
    else:
        m = re.search(r'<p class="title-sub">(\d+) bài có bản Việt · (.*?)\. Chọn', h); n, trs = int(m.group(1)), html.unescape(m.group(2))
    i = h.index('<main class="read">')
    # phần đầu kết thúc ở chỗ bắt đầu danh sách: thẻ <h3 class="toc-h3"> hoặc <ol class="toc"> đầu tiên sau tiêu đề
    j = min(x for x in (h.find('<h3 class="toc-h3"', i), h.find('<ol class="toc"', i)) if x >= 0)
    out = h[:i] + sub_head(cvi, pl, n, trs) + "\n" + h[j:]
    f.write_text(out, "utf-8")
    return n

if __name__ == "__main__":
    root = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent.parent
    print(rewrite(root))
    for _k in ("mn", "sn", "an", "kn"): print(_k, rewrite_sub(root, _k))
