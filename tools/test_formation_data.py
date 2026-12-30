# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kiểm data/sadda-formation.json: mỗi mục là mục có thật; mỗi phần phải có trong chuỗi DPD đã lưu của mục ấy;
vai trò hợp lệ; đủ Việt và Anh; không lọt chữ nội bộ; trang dựng ra có phần cấu tạo."""
import json, pathlib, re, sys, unittest
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import build_sadda as b

ROOT = pathlib.Path(__file__).parent.parent
DATA = json.loads((ROOT / "data/sadda-formation.json").read_text("utf-8"))

def entry(i): return json.loads((ROOT / f"data/sadda/{i}.json").read_text("utf-8"))

class FormationData(unittest.TestCase):
    def test_entries_exist_and_parts_match_dpd_string(self):
        for i, f in DATA["entries"].items():
            e = entry(i)
            for lang in ("vi", "en"):
                s = e["formation"][lang]
                for p in f["parts"]:
                    self.assertIn(p["text"], s, f"{i}: '{p['text']}' không có trong chuỗi DPD đã lưu ({lang})")
                if f.get("compound"):
                    self.assertIn(f["compound"][lang], s, f"{i}: loại từ ghép không có trong chuỗi DPD")
            self.assertTrue(f["parts"])

    def test_roles_and_languages(self):
        for i, f in DATA["entries"].items():
            for p in f["parts"]:
                self.assertIn(p["role"], DATA["roles"])
                self.assertTrue(p["gloss"]["vi"].strip() and p["gloss"]["en"].strip())
            for lang in ("vi", "en"):
                x = f["explain"][lang]
                self.assertTrue(x.strip() and "!" not in x)
                self.assertNotRegex(x, r"(?<!\w)(ạ|nhé|con|Sư|PR)(?!\w)")

    def test_render(self):
        for lang in ("vi", "en"):
            h = b.render_formation_parts("jhana", lang, b.L[lang])
            self.assertIn('class="fparts"', h)
            self.assertIn("√jhā", h)
            self.assertEqual(b.render_formation_parts("kasina", lang, b.L[lang]), "")  # mục chưa có dữ liệu thì bỏ trống

    def test_pages_have_parts(self):
        for i in DATA["entries"]:
            for pre in ("sadda", "en/sadda"):
                p = ROOT / pre / i / "index.html"
                if p.exists(): self.assertIn('class="fparts"', p.read_text("utf-8"), str(p))

if __name__ == "__main__": unittest.main()
