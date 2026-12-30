# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kiểm thử short_title (seo_meta.py). Chạy: python3 tools/dpt/test_short_title.py"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from seo_meta import short_title, TITLE_LIMIT

S = " · DhammaPāṭha"
assert short_title("MN 1 · Mūlapariyāya Sutta (Kinh Pháp Môn Căn Bản)" + S) == "MN 1 · Mūlapariyāya Sutta (Kinh Pháp Môn Căn Bản)"
long = "SN 24.18 · Nevahotinanahotitathāgato Sutta (Như Lai Không Tồn Tại Và Không Không Tồn Tại)" + S
r = short_title(long); assert len(r) <= TITLE_LIMIT and r.startswith("SN 24.18 · Nevahotinanahotitathāgato Sutta (") and r.endswith("…)"), r
# tên Pāli quá dài: bỏ hẳn tên Việt, vẫn giữ mã và tên Pāli
r = short_title("SN 33.36–40 · " + "Rūpaappaccupalakkhaṇādisuttapañcakaabcdefghijklmnopqrstuvwxyz" + " (Không Cận Quán)" + S); assert "(" not in r and r.startswith("SN 33.36–40 · "), r
# mục lục và tiêu đề không có hậu tố giữ nguyên
for t in ("Mục lục" + S, "Trường Bộ · Mục lục" + S, "Hướng dẫn"):
    assert short_title(t) == t
# chạy lại không đổi
assert short_title(short_title(long)) == short_title(long)
print("ok short_title")
