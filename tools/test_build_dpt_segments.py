#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Kiểm thử cho tools/build_dpt_segments.py. Chạy: python3 tools/test_build_dpt_segments.py"""
import pathlib, sys, tempfile, unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_dpt_segments as B

ROOT = pathlib.Path(__file__).resolve().parent.parent


def page(root, name, ids):
    d = pathlib.Path(root) / "dpt" / name
    d.mkdir(parents=True)
    (d / "index.html").write_text("".join(f'<p><span class="sg" data-id="{i}">x</span></p>' for i in ids), "utf-8")


class T(unittest.TestCase):
    def test_collect_basic_and_skip_index_pages(self):
        with tempfile.TemporaryDirectory() as d:
            page(d, "dn2", ["0.1", "1.1"])
            page(d, "sn", ["0.1"])          # mục lục bộ, không có chữ số: bỏ
            page(d, "mn10", [])             # không có câu: bỏ
            r = B.collect(d)
            self.assertEqual(r, {"dn2": {"ids": ["0.1", "1.1"]}})

    def test_duplicate_ids_in_merged_page(self):
        with tempfile.TemporaryDirectory() as d:
            page(d, "an1.11-20", ["0.1", "1.1", "0.1", "1.1"])
            r = B.collect(d)
            self.assertEqual(r["an1.11-20"], {"ids": ["0.1", "1.1"], "dup": True})

    def test_real_data_matches_pages(self):
        r = B.collect(ROOT)
        self.assertGreaterEqual(len(r), 3000)
        self.assertIn("dn1", r)
        self.assertTrue(r["an1.11-20"].get("dup"))


if __name__ == "__main__":
    unittest.main()
