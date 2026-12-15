# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kiểm nút 'Lưu từ này' (S2a): mỗi trang mục từ có đúng một khối, chữ Việt và Anh đủ, khung Từ của ngày có nút nhỏ,
trang nạp sadda-saved.js, không lọt chữ nội bộ."""
import pathlib, re, sys, unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import build_sadda as B

ENTRIES = [p for p in sorted(p for p in ROOT.glob("sadda/*/index.html") if p.parent.name != "audio-proto") + sorted(ROOT.glob("en/sadda/*/index.html"))]
INTERNAL = ("S2a", "dw_sadda", "localStorage", "PR ", "Sư ")

class SavedButtons(unittest.TestCase):
    def test_strings_both_languages(self):
        keys = [k for k in B.L["vi"] if k.startswith("sv_")]
        self.assertGreaterEqual(len(keys), 6)
        for k in keys:
            self.assertTrue(B.L["en"].get(k), k)
            self.assertNotIn("!", B.L["vi"][k]); self.assertNotIn("!", B.L["en"][k])
            # Chữ nội bộ là cả từ riêng lẻ (không phải ký tự nằm trong từ khác như "lại")
            self.assertIsNone(re.search(r"(?<!\w)(ạ|nhé|con|Sư|PR)(?!\w)", B.L["vi"][k] + " " + B.L["en"][k]), k)

    def test_block_markup(self):
        for lang in ("vi", "en"):
            t = B.L[lang]
            h = B.save_block("arati", lang, t)
            self.assertEqual(h.count('class="sv-btn"'), 1)
            self.assertIn('aria-pressed="false"', h)
            self.assertIn('data-sv="arati"', h)
            self.assertIn(f'data-t-off="{t["sv_off"]}"', h); self.assertIn(f'data-t-on="{t["sv_on"]}"', h)
            self.assertIn(f'href="{B.idx(lang)}#saved-list"', h)
            self.assertNotIn("danh-sach", h)
            self.assertEqual(h.count("sd-i"), 1)
            self.assertIn('sv-list" href', h); self.assertIn("hidden", h)
            small = B.save_block("arati", lang, t, small=True)
            self.assertIn("sv-sm", small); self.assertNotIn("sd-i", small); self.assertNotIn("sv-list", small)

    def test_escape_id(self):
        h = B.save_block('a"><x', "vi", B.L["vi"])
        self.assertNotIn('"><x', h)

    def test_entry_pages(self):
        self.assertGreater(len(ENTRIES), 10)
        for p in ENTRIES:
            h = p.read_text("utf-8")
            if "/sadda/" in str(p) and p.parent.name == "sadda": continue
            self.assertEqual(h.count('class="sv"'), 1, p)
            self.assertIn("/assets/sadda-saved.js", h, p)
            self.assertEqual(re.findall(r'data-sv="([^"]+)"', h), [p.parent.name], p)
            en = "/en/" in str(p)
            self.assertIn("Save this word" if en else "Lưu từ này", h, p)
            for bad in INTERNAL: self.assertNotIn(bad, re.sub(r"<script.*?</script>", "", h, flags=re.S), (p, bad))

    def test_index_pages(self):
        for lang, path in (("vi", ROOT/"sadda/index.html"), ("en", ROOT/"en/sadda/index.html")):
            h = path.read_text("utf-8")
            self.assertEqual(h.count('class="sv sv-sm"'), 1, path)
            self.assertIn("/assets/sadda-saved.js", h)
            self.assertIn(B.L[lang]["wod_full"], h)

if __name__ == "__main__": unittest.main()
