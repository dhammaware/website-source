#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Chuẩn hoá chữ để tìm không dấu: bản Python của assets/search-normalize.js (S1d).
Hai bản phải cho đúng các ca trong data/search-normalize-cases.json (kiểm ở hai tệp test). Dùng khi dựng chỉ mục tìm."""
import re, unicodedata

_MARKS = re.compile("[̀-ͯ]")


def fold_key(s):
    """Chữ thường, bỏ mọi dấu (Pāli và tiếng Việt), đ -> d, khoảng trắng gộp một dấu cách."""
    if s is None:
        return ""
    t = _MARKS.sub("", unicodedata.normalize("NFD", str(s))).replace("đ", "d").replace("Đ", "d").lower()
    return re.sub(r"\s+", " ", t).strip()
