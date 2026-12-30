# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kiểm data/declension-patterns.json trên MỌI bảng biến cách thuộc mẫu: các cách ghi trong claims phải thật sự dùng
chung dạng (và đuôi ghi trong endings phải có thật). Cũng kiểm đủ Việt, Anh và không lọt chữ nội bộ."""
import glob, json, pathlib, re, sys, unittest
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import build_sadda as b

ROOT = pathlib.Path(__file__).parent.parent
PAT = json.loads((ROOT / "data/declension-patterns.json").read_text("utf-8"))["patterns"]
COL = {"sg": 3, "pl": 4}

def tables():
    for f in sorted(glob.glob(str(ROOT / "data/sadda/*.json"))):
        d = json.load(open(f, encoding="utf-8"))
        for tb in d["grammar"]["tables"]:
            yield d["id"], tb

def plain(html):
    """Chữ người đọc thấy: bỏ thẻ để so nguyên văn (đuôi chữ nằm trong span không ngắt dòng)."""
    return re.sub(r"<[^>]+>", "", html)

def forms(row, col):
    return {x.strip() for x in row[col].split(",") if x.strip()}

class Patterns(unittest.TestCase):
    def test_every_table_pattern_has_notes(self):
        for i, tb in tables():
            m = b.pattern_of(tb)
            self.assertTrue(m in PAT, f"{i}: mẫu {m!r} chưa có ghi chú")

    def test_claims_hold_on_every_table(self):
        n = 0
        for i, tb in tables():
            m = b.pattern_of(tb)
            by_case = {r[0]: r for r in tb["rows"]}
            for note in PAT[m]["notes"]:
                for c in note["claims"]:
                    col = COL[c["number"]]
                    shared = set.intersection(*(forms(by_case[k], col) for k in c["cases"]))
                    self.assertGreaterEqual(len(shared), c.get("min_shared", 1), f"{i} {m} {c}")
                    for e in c.get("endings", []):
                        self.assertTrue(any(s.endswith(e) for s in shared), f"{i} {m}: không có đuôi -{e} trong {sorted(shared)}")
                    n += 1
        self.assertGreater(n, 50)

    def test_single_table_patterns_present(self):
        """Các mẫu ít gặp (bhiru, sukha, jati, anatta, atapi, bodhipakkhiya, cakkhu, hetu, mano) cũng phải có ghi chú và hiện trên trang Việt, Anh."""
        for eid, m in (("bhiru", "vāyodhātu"), ("sukha", "sukhadukkha"), ("jati", "jāti"), ("anatta", "atta"), ("atapi", "ātāpī"), ("bodhipakkhiya", "samannāgata"), ("cakkhu", "cakkhu"), ("hetu", "hetu"), ("mano", "mano")):
            tb = next(t for i, t in tables() if i == eid)
            self.assertEqual(b.pattern_of(tb), m)
            for lang in ("vi", "en"):
                h = b.render_decl(tb, lang, b.L[lang], fold=True)
                for note in PAT[m]["notes"]: self.assertIn(note[lang], plain(h))

    def test_endings_stay_with_hyphen(self):
        """Mọi đuôi chữ có dấu gạch trong lời G2 nằm trong span không ngắt dòng; dấu gạch giữa chữ thì không đụng; lời không đổi."""
        for p in PAT.values():
            for lang in ("vi", "en"):
                for t in [p["title"][lang]] + [n[lang] for n in p["notes"]]:
                    h = b.keep_endings(t)
                    self.assertEqual(plain(h), b.esc(t))
                    self.assertNotRegex(re.sub(r'<span class="nb">-\w+</span>', "", h), r"(?<!\w)-\w")
        self.assertEqual(b.keep_endings("i-stem"), "i-stem")
        self.assertEqual(b.keep_endings("(-āya form)"), '(<span class="nb">-āya</span> form)')

    def test_entry_pages_keep_endings(self):
        """Trang mục từ đã dựng: đuôi chữ ở cấu tạo, ngữ pháp, chú câu kinh đều nằm trong span không ngắt dòng."""
        for f in sorted((b.ROOT / "sadda").glob("*/index.html")) + sorted((b.ROOT / "en" / "sadda").glob("*/index.html")):
            h = f.read_text(encoding="utf-8")
            for part in re.findall(r'<(?:p class="gnote"|p class="fx"|ul class="gram"|ul class="fparts")>.*?</(?:p|ul)>', h, re.S):
                self.assertNotRegex(plain(re.sub(r'<span class="nb">-\w+</span>', "", part)), r"(?<![\w-])-\w", f)

    def test_soft_breaks(self):
        """Chữ rất dài ngắt ở ranh giới âm tiết; chữ hiển thị giữ nguyên, không thêm ký tự nào."""
        cut = lambda w: re.sub(r"<[^>]+>", "", b.soft_breaks(w, pali=True).replace('<i class="sy"></i>', "·"))
        self.assertEqual(cut("tadavacchādanapaccupaṭṭhāno."), "tada·vac·chā·da·na·pac·cu·paṭ·ṭhāno.")
        self.assertEqual(cut("abhiniropanalakkhaṇo"), "abhi·ni·ro·pa·na·lak·khaṇo")
        self.assertEqual(cut("makkho thambho"), "makkho thambho")                      # chữ ngắn không đụng
        self.assertEqual(b.soft_breaks("characteristics"), "characteristics")          # chữ Anh không ngắt theo âm tiết Pāli
        h = b.soft_breaks('<a class="xl" href="/sadda/uddhacca-kukkucca/">Uddhaccakukkuccaṃ</a> (Sumaṅgalavilāsinī),', pali=True)
        self.assertEqual(plain(h), "Uddhaccakukkuccaṃ (Sumaṅgalavilāsinī),")
        self.assertIn('href="/sadda/uddhacca-kukkucca/"', h)

    def test_text_complete_and_clean(self):
        for m, p in PAT.items():
            for lang in ("vi", "en"):
                self.assertTrue(p["title"][lang].strip())
                for note in p["notes"]:
                    t = note[lang]
                    self.assertTrue(t.strip() and "!" not in t, (m, lang))
                    self.assertNotRegex(t, r"(?<!\w)(ạ|nhé|con|Sư|PR)(?!\w)")
            self.assertTrue(all(note["claims"] for note in p["notes"]))

    def test_render(self):
        e = json.loads(ROOT.joinpath("data/sadda/arati.json").read_text("utf-8"))
        tb = e["grammar"]["tables"][0]
        for lang in ("vi", "en"):
            h = b.render_decl(tb, lang, b.L[lang], fold=True)
            self.assertIn('class="gpat"', h)
            self.assertIn(PAT["āpatti"]["title"][lang], plain(h))
            self.assertNotIn('class="gpat"', b.render_decl(tb, lang, b.L[lang]))  # trang chỉ mục không đổi

if __name__ == "__main__": unittest.main()
