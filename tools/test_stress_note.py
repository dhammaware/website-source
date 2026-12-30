# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Kiểm dòng chú thích chỗ nhấn ở tầng Phát âm: cách tính trong build_sadda.py phải khớp assets/pali-phonetics.js trên mọi mục từ,
câu Việt và Anh nêu đúng âm tiết, và trang đã dựng hiện đúng câu ấy. Cần node để chạy mô-đun phát âm.
Chạy:  python3 tools/test_stress_note.py"""
import json, pathlib, re, subprocess, sys, unittest
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import build_sadda as b

ROOT = pathlib.Path(__file__).resolve().parent.parent
ENTRIES = [json.loads(f.read_text("utf-8")) for f in sorted((ROOT / "data" / "sadda").glob("*.json"))]
# Từ chưa có trong kho, chọn cho đủ dạng: một, hai, ba, bốn âm tiết trở lên; áp chót nặng, nhẹ; e, o; khép bằng phụ âm hay ṃ
EXTRA_WORDS = ["ca", "moha", "mettā", "karuṇā", "upekkhā", "avijjā", "bojjhaṅga", "anattā", "anicca", "bhāvanā", "vipassanā",
               "satipaṭṭhāna", "saṃyojana", "indriya", "ānāpānasati", "paṭiccasamuppāda", "samudaya", "abhiniveso", "saṃsāra"]


def module_stress(words):
    """Hỏi mô-đun phát âm: {từ: (chữ đã tách âm tiết, chỗ nhấn đếm từ 0, [âm tiết nặng?])}."""
    code = ('const P=require(process.argv[1]);const out={};for(const w of JSON.parse(process.argv[2])){const a=P.analyze(w);'
            'out[w]=[a.syllableText,a.stressIndex,a.syllables.map(s=>s.heavy)]}console.log(JSON.stringify(out))')
    r = subprocess.run(["node", "-e", code, str(ROOT / "assets" / "pali-phonetics.js"), json.dumps(words)],
                       capture_output=True, text=True, encoding="utf-8", check=True)
    return json.loads(r.stdout)


class StressNote(unittest.TestCase):
    def test_matches_phonetics_module_on_every_entry(self):
        module = module_stress([e["lemma"] for e in ENTRIES])
        self.assertGreaterEqual(len(ENTRIES), 41)
        for e in ENTRIES:
            with self.subTest(entry=e["id"]):
                syllables, index, _ = module[e["lemma"]]
                self.assertEqual(e["syllables"], syllables)
                self.assertEqual(b.stress_index(e["syllables"]), index)

    def test_matches_phonetics_module_on_other_shapes(self):
        for word, (syllables, index, heavy) in module_stress(EXTRA_WORDS).items():
            with self.subTest(word=word):
                self.assertEqual(b.stress_index(syllables), index)
                self.assertEqual([b.is_heavy_syllable(s) for s in syllables.split("·")], heavy)

    def test_known_words(self):
        for syllables, stressed in (("sa·ma·tha", "sa"), ("sa·mā·dhi", "mā"), ("nib·bā·na", "bā"), ("saṅ·khā·ra", "khā"),
                                    ("dham·ma", "dham"), ("ve·da·nā", "ve"), ("ud·dhac·ca·kuk·kuc·ca", "kuc")):
            self.assertEqual(syllables.split("·")[b.stress_index(syllables)], stressed)

    def test_note_wording(self):
        first, later = {"syllables": "sa·ma·tha"}, {"syllables": "sa·mā·dhi"}
        self.assertEqual(b.stress_note(first, b.L["vi"]), "Nhấn âm đầu theo quy tắc nhấn của từ Pāli; khi tụng, chỗ nhấn có thể khác tùy truyền thống.")
        self.assertEqual(b.stress_note(later, b.L["vi"]), "Nhấn ở âm “mā” theo quy tắc nhấn của từ Pāli; khi tụng, chỗ nhấn có thể khác tùy truyền thống.")
        self.assertEqual(b.stress_note(first, b.L["en"]), "Stress on the first syllable follows the Pāli word-stress rule; in chanting the emphasis may differ by tradition.")
        self.assertEqual(b.stress_note(later, b.L["en"]), "Stress on the syllable “mā” follows the Pāli word-stress rule; in chanting the emphasis may differ by tradition.")

    def test_built_pages_show_the_note(self):
        """Trang đã dựng của mục đã đăng: đúng một dòng chú thích, đúng câu của mục ấy."""
        checked = 0
        for e in ENTRIES:
            for lang, folder in (("vi", "sadda"), ("en", "en/sadda")):
                p = ROOT / folder / e["id"] / "index.html"
                if not p.exists(): continue
                notes = re.findall(r'<p class="hint">.*?<small>(.*?)</small></p>', p.read_text("utf-8"), re.S)
                self.assertEqual(notes, [b.esc(b.stress_note(e, b.L[lang]))], p)
                checked += 1
        self.assertGreaterEqual(checked, 60)


if __name__ == "__main__":
    unittest.main(verbosity=2)
