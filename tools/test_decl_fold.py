# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kiểm bảng biến cách thu gọn được (G1): trang mục từ có <details open> cho mỗi bảng, trang chỉ mục không đổi,
mã thu gọn chỉ nằm ở màn hình hẹp và không gọi mạng."""
import json, pathlib, re, sys, unittest
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import build_sadda as b

ROOT = pathlib.Path(__file__).parent.parent
PAGES = [p for p in sorted(ROOT.glob("sadda/*/index.html")) + sorted(ROOT.glob("en/sadda/*/index.html")) if '<table class="decl fn">' in p.read_text("utf-8")]
ENTRY = json.loads(ROOT.joinpath("data/sadda/arati.json").read_text("utf-8"))
TB = ENTRY["grammar"]["tables"][0]

class DeclFold(unittest.TestCase):
    def test_default_render_unchanged(self):
        h = b.render_decl(TB, "vi", b.L["vi"])
        self.assertNotIn("<details", h)
        self.assertTrue(h.startswith("<h3>"))

    def test_fold_render(self):
        for lang in ("vi", "en"):
            h = b.render_decl(TB, lang, b.L[lang], fold=True)
            self.assertTrue(h.startswith('<details class="gdecl" open><summary>'))
            self.assertEqual(h.count("<details"), 1)
            self.assertEqual(h.count("</details>"), 1)
            self.assertIn('class="decl fn"', h)
            self.assertIn("sd-b", h)  # vẫn có (i) của bảng

    def test_entry_pages_one_details_per_table(self):
        self.assertTrue(PAGES)
        for p in PAGES:
            h = p.read_text("utf-8")
            self.assertEqual(h.count('<details class="gdecl" open>'), h.count('<table class="decl fn">'), str(p))
            self.assertIn("sadda.js?v=", h)

    def test_collapse_script_is_narrow_screen_only(self):
        js = (ROOT / "assets/sadda.js").read_text("utf-8")
        self.assertIn('matchMedia("(max-width:640px)")', js)
        self.assertIn("details.gdecl", js)
        self.assertNotRegex(js, r"fetch\(|XMLHttpRequest|sendBeacon")

if __name__ == "__main__": unittest.main()
