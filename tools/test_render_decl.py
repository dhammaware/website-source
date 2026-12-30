# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kiểm bảng biến cách có cột Chức năng: tám hàng, nhãn data-l đúng ngôn ngữ, tên Việt chỉ ở bản Việt."""
import json, pathlib, sys, unittest
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import build_sadda as b

ENTRY = json.loads(pathlib.Path(__file__).parent.parent.joinpath("data/sadda/arati.json").read_text("utf-8"))
TB = ENTRY["grammar"]["tables"][0]

class RenderDecl(unittest.TestCase):
    def test_eight_rows_and_sutras(self):
        for lang in ("vi", "en"):
            h = b.render_decl(TB, lang, b.L[lang])
            self.assertEqual(h.count('<th scope="row">'), 8)
            for info in b.CASE_INFO.values(): self.assertIn(info[3], h)

    def test_labels_follow_language(self):
        en = b.render_decl(TB, "en", b.L["en"])
        for vi_word in ("Chức năng", "Số ít", "Số nhiều", "Chủ cách"): self.assertNotIn(vi_word, en)
        for w in ('data-l="Function"', 'data-l="Singular"', 'data-l="Plural"'): self.assertIn(w, en)
        vi = b.render_decl(TB, "vi", b.L["vi"])
        for w in ("Chủ cách · 1 · nom.", "Hô cách · 8 · voc.", 'data-l="Chức năng"'): self.assertIn(w, vi)

    def test_no_guessed_sutra_number(self):
        self.assertNotIn("sūtra )", b.render_decl(TB, "vi", b.L["vi"]))

if __name__ == "__main__": unittest.main()
