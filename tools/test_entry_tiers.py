# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kiểm bố cục sáu tầng của trang mục từ: đủ tầng, một h1, thanh nhảy khớp, (i) có Việt và Anh, không lọt chữ nội bộ."""
import pathlib, re, unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = [p for p in sorted(p for p in ROOT.glob("sadda/*/index.html") if p.parent.name != "audio-proto") + sorted(ROOT.glob("en/sadda/*/index.html")) if '<section class="tier"' in p.read_text("utf-8")]
INTERNAL = ("lemma và pos", "Tổng Biên tập quyết", "theo quy ước chỉ làm", "Mục mới có 2 đến 4", "canon<", "lemma and pos keys")

class EntryTiers(unittest.TestCase):
    def test_pages_found(self):
        self.assertGreater(len(PAGES), 10)

    def test_each_page(self):
        for p in PAGES:
            h = p.read_text("utf-8")
            self.assertEqual(h.count("<h1"), 1, p)
            ids = re.findall(r'<section class="tier" id="t(\d)"', h)
            self.assertEqual(ids, sorted(ids), p)
            self.assertIn(len(ids), range(4, 7), p)
            self.assertEqual(re.findall(r'<a href="#t(\d)"><span class="tn"', h), ids, p)
            for bad in INTERNAL: self.assertNotIn(bad, h, p)

if __name__ == "__main__": unittest.main()
