#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Kiểm thử cho tools/sadda_link_report.py. Chạy: python3 tools/test_sadda_link_report.py"""
import json, pathlib, sys, unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import sadda_link_report as R
import build_sadda as B

ROOT = pathlib.Path(__file__).resolve().parent.parent
SEG = json.loads((ROOT / "dpt" / "segments.json").read_text("utf-8"))["suttas"]


class T(unittest.TestCase):
    def test_slug_matches_builder_on_real_refs(self):
        # cách tìm bài theo segments.json phải cho cùng kết quả với dpt_slug (đọc thư mục) của trình dựng
        for code in ["DN 2", "MN 119", "SN 46.37", "SN 48.9", "AN 4.61", "AN 2.31", "AN 1.15", "DN 999", "MN 0"]:
            self.assertEqual(R.slug_of(code, SEG), B.dpt_slug(code), code)

    def test_missing_sutta_is_not_found(self):
        ex = {"tier": "canon", "ref_vi": "Dīghanikāya, Xsutta (DN 999)", "pali": "abc def ghi jkl mno pqr"}
        self.assertEqual(R.classify(ex, SEG)[0], "không thấy")

    def test_unrecognised_collection_is_unclear_not_error(self):
        ex = {"tier": "canon", "ref_vi": "Suttanipāta, Padhānasutta (Snp 3.2)", "pali": "abc"}
        st, why, _ = R.classify(ex, SEG)
        self.assertEqual(st, "không rõ")
        self.assertIn("Snp", why)

    def test_slug_of_merged_page(self):
        fake = {"an9.1-5": {"ids": ["0.1", "1.1"], "dup": True}}
        self.assertEqual(R.slug_of("AN 9.2", fake), "an9.1-5")

    def test_real_data_has_no_missing_sutta(self):
        rows = R.report(ROOT / "data" / "sadda", ROOT / "dpt" / "segments.json")
        self.assertGreaterEqual(len(rows), 25)
        self.assertEqual([r for r in rows if r[3] == "không thấy"], [])


if __name__ == "__main__":
    unittest.main()
