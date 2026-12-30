# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kiểm việc tô sáng dạng biến cách có mặt trong câu kinh minh hoạ (G4): so khớp đúng từng chữ, không đoán;
liên kết nối tới câu có thật trên trang; trang chỉ mục không đổi."""
import json, pathlib, re, sys, unittest
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import build_sadda as b

ROOT = pathlib.Path(__file__).parent.parent

def entry(i): return json.loads((ROOT / f"data/sadda/{i}.json").read_text("utf-8"))

class FormHighlight(unittest.TestCase):
    def test_example_forms_exact_words(self):
        f = b.example_forms([{"pali": "Jhānaṃ upasampajja viharati, kāmaṃ."}, {"pali": "jhānaṁ"}])
        self.assertEqual(f["jhānaṃ"], [1, 2])  # chữ hoa, dấu chấm câu, ṁ đều được chuẩn hoá
        self.assertNotIn("jhāna", f)             # không so khớp một phần chữ
        self.assertEqual(f["upasampajja"], [1])

    def test_mark_only_exact_forms(self):
        t = b.L["vi"]
        h = b.mark_forms("jhānaṃ, jhānā", {"jhānaṃ": [2]}, t)
        self.assertIn('<mark class="gform">jhānaṃ</mark>', h)
        self.assertIn('href="#ex2"', h)
        self.assertIn(", jhānā", h)
        self.assertNotIn("<mark", b.mark_forms("jhānā", {"jhānaṃ": [2]}, t))
        self.assertEqual(b.mark_forms("jhānā", None, t), "jhānā")

    def test_index_tables_unchanged(self):
        tb = entry("jhana")["grammar"]["tables"][0]
        self.assertNotIn("gform", b.render_decl(tb, "vi", b.L["vi"]))

    def test_pages_links_point_to_real_passages(self):
        n = 0
        for pre in ("sadda", "en/sadda"):
            for p in sorted((ROOT / pre).glob("*/index.html")):
                h = p.read_text("utf-8")
                for m in re.finditer(r'class="gxl" href="#(ex\d+)"', h):
                    self.assertIn(f'<blockquote id="{m.group(1)}"', h, str(p)); n += 1
        self.assertGreater(n, 0)

    def test_highlight_matches_data(self):
        for i in ("jhana", "arati"):
            e = entry(i); f = b.example_forms(e["examples"])
            tb = e["grammar"]["tables"][0]
            h = b.render_decl(tb, "vi", b.L["vi"], fold=True, ex_forms=f)
            want = {x.strip() for r in tb["rows"] for c in (3, 4) for x in r[c].split(",") if x.strip().lower() in f}
            got = set(re.findall(r'<mark class="gform">([^<]+)</mark>', h))
            self.assertEqual(got, want, i)

if __name__ == "__main__": unittest.main()
