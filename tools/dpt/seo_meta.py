# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Thẻ cho máy tìm kiếm của trang đọc DhammaPāṭha (Sư cho mở công khai 01/12/2026).

Dùng chung cho build_pages_v3.py (dựng trang mới) và open_index.py (sửa các trang đã có).
Lời mô tả chỉ nói việc có thật trên trang (tên bài, nguồn, cách trình bày); không viết thêm.
"""
import html

SITE = "https://dhammaware.org"
SRC = "bản Pāli và bản dịch Việt của Hòa thượng Thích Minh Châu, đặt song song từng đoạn"


def esc(s):
    return html.escape(s, quote=True)


def describe(title):
    """Lời mô tả lấy từ chính tiêu đề trang."""
    name = title.removesuffix(" · DhammaPāṭha")
    if name == "Mục lục":
        return "DhammaPāṭha, ứng dụng chính của DhammaWare: rà soát lỗi bản kinh Nikāya do Hòa thượng Thích Minh Châu dịch Việt, đặt song song bản Pāli. Bản đọc thử."
    if name.endswith(" · Mục lục"):
        return f"Mục lục {name.removesuffix(' · Mục lục')}: {SRC}. Bản đọc thử."
    code, _, rest = name.partition(" · ")
    return f"{rest}, {code}: {SRC}. Bản đọc thử." if rest else f"{name}: {SRC}. Bản đọc thử."


TITLE_LIMIT = 65   # Bing báo "Title too long" khi quá 70 ký tự; chừa lề


def short_title(title, limit=TITLE_LIMIT):
    """Tiêu đề ngắn cho <title> và og:title của trang bài kinh: bỏ hậu tố " · DhammaPāṭha" (tên cổng đã có ở og:site_name),
    giữ mã bài và tên Pāli, cắt phần tên Việt trong ngoặc ở ranh giới chữ cho vừa giới hạn; vẫn dài thì bỏ hẳn tên Việt.
    Trang mục lục (có " · Mục lục" hoặc tên "Mục lục") giữ nguyên."""
    if not title.endswith(" · DhammaPāṭha") or title.endswith("Mục lục · DhammaPāṭha") or title == "Mục lục":
        return title
    name = title.removesuffix(" · DhammaPāṭha")
    if len(name) <= limit:
        return name
    i = name.find(" (")
    if i < 0 or not name.endswith(")"):
        return name
    head, vi = name[:i], name[i + 2:-1]
    room = limit - len(head) - 4   # " (" + "…" + ")"
    if room < 8:
        return head
    cut = vi[:room].rsplit(" ", 1)[0].rstrip(" ,;:-–(")
    return f"{head} ({cut}…)" if cut else head


def meta(title, canon):
    """Các thẻ đặt trong <head>, thay cho dòng noindex cũ."""
    d, url = esc(describe(title)), esc(SITE + canon)
    return "\n".join([
        f'<meta name="description" content="{d}">',
        '<meta name="robots" content="index, follow">',
        '<meta property="og:type" content="article">',
        '<meta property="og:site_name" content="DhammaPāṭha · DhammaWare">',
        '<meta property="og:locale" content="vi_VN">',
        f'<meta property="og:title" content="{esc(short_title(title))}">',
        f'<meta property="og:description" content="{d}">',
        f'<meta property="og:url" content="{url}">',
        f'<meta property="og:image" content="{SITE}/og-image.png">',
    ])
