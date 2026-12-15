# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kiểm sadda/clusters.json (S2b): chỉ chứa mục đã đăng, đúng dạng, khớp data/topic-clusters.json sau khi lọc; khung danh sách có ở trang chỉ mục."""
import json, pathlib, re, sys, unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import build_sadda as B

def published():
    return {p.parent.name for p in (ROOT / "sadda").glob("*/index.html") if p.parent.name != "audio-proto"}  # audio-proto là trang thử nghiệm, không phải mục từ

class ClustersJson(unittest.TestCase):
    def test_only_published(self):
        data = json.loads((ROOT / "sadda/clusters.json").read_text("utf-8"))
        pub = published()
        self.assertEqual(data["version"], 1)
        self.assertGreater(len(data["clusters"]), 0)
        for c in data["clusters"]:
            for lang in ("vi", "en"): self.assertTrue(c["title"][lang].strip())
            self.assertTrue(c["entries"], c["id"])
            for i in c["entries"]: self.assertIn(i, pub, (c["id"], i))

    def test_filter_drops_unpublished(self):
        topics = {"clusters": [
            {"id": "a", "order": 2, "title": {"vi": "A", "en": "A"}, "entries": ["arati", "chua-dang"]},
            {"id": "b", "order": 1, "title": {"vi": "B", "en": "B"}, "entries": ["chua-dang", "khac-chua-dang"]}],
            "unassigned": [{"id": "x"}]}
        out = B.build_clusters_json([{"id": "arati"}], topics)
        self.assertEqual([c["id"] for c in out["clusters"]], ["a"])
        self.assertEqual(out["clusters"][0]["entries"], ["arati"])
        self.assertNotIn("unassigned", json.dumps(out)); self.assertNotIn("chua-dang", json.dumps(out))

    def test_matches_source_after_filter(self):
        topics = json.loads((ROOT / "data/topic-clusters.json").read_text("utf-8"))
        data = json.loads((ROOT / "sadda/clusters.json").read_text("utf-8"))
        pub = published()
        want = [(c["id"], [i for i in c["entries"] if i in pub]) for c in sorted(topics["clusters"], key=lambda c: c["order"]) if any(i in pub for i in c["entries"])]
        self.assertEqual([(c["id"], c["entries"]) for c in data["clusters"]], want)

    def test_index_shell(self):
        for lang, path in (("vi", "sadda/index.html"), ("en", "en/sadda/index.html")):
            h = (ROOT / path).read_text("utf-8")
            self.assertEqual(h.count('id="saved-list"'), 1, path)
            self.assertIn("/assets/sadda-list.js", h)
            self.assertIn(f'data-lang="{lang}"', h)
            m = re.search(r'id="saved-list"[^>]*data-i18n="([^"]+)"', h)
            i18n = json.loads(__import__("html").unescape(m.group(1)))
            self.assertEqual(set(i18n), {k[3:] for k in B.L[lang] if k.startswith("sl_")})
            self.assertIn("review_btn", i18n)
            # khối đứng sau khung Từ của ngày
            self.assertLess(h.index('class="sd-wod"'), h.index('id="saved-list"'))

    def test_strings_match(self):
        for k in [k for k in B.L["vi"] if k.startswith("sl_")]:
            self.assertTrue(B.L["en"].get(k), k)
            self.assertNotIn("!", B.L["vi"][k] + B.L["en"][k])
            self.assertIsNone(re.search(r"(?<!\w)(ạ|nhé|con|Sư|PR)(?!\w)", B.L["vi"][k] + " " + B.L["en"][k]), k)
            # Không trò chơi hoá: không điểm số tính cho người học, phần trăm, huy hiệu, chuỗi ngày, lời khen
            allt = (B.L["vi"][k] + " " + B.L["en"][k]).lower()
            for bad in ("%", "huy hiệu", "chuỗi ngày", "streak", "badge", "tuyệt vời", "giỏi lắm", "well done", "great job", "congrat"):
                self.assertNotIn(bad, allt, k)

    def test_wordlist_has_ipa(self):
        for path in ("sadda/index.html", "en/sadda/index.html"):
            h = (ROOT / path).read_text("utf-8")
            lis = re.findall(r'<li data-ipa="([^"]*)"><a href="/(?:en/)?sadda/', h)
            self.assertGreater(len(lis), 10, path)
            # Mục không có IPA trong dữ liệu thì để trống; thẻ ôn chỉ hiện chữ Pāli
            self.assertEqual(len(lis), h.count('<li data-ipa='), path)
            self.assertGreater(sum(1 for x in lis if x), len(lis) - 3, path)

if __name__ == "__main__": unittest.main()
