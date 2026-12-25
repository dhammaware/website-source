# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kiểm khu "Các từ đã đăng" ở /sadda/ và /en/sadda/: số trên thẻ, lớp lọc, hàng chữ cái, giới hạn 20 cụm của CSS."""
import json, pathlib, re, sys, unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import build_sadda as B

TOPICS = json.loads((ROOT / "data/topic-clusters.json").read_text("utf-8"))
CSS = (ROOT / "assets/sadda-index.css").read_text("utf-8")
ENTS = [e for e in (json.loads(p.read_text("utf-8")) for p in sorted((ROOT / "data/sadda").glob("*.json"))) if e["status"] == "approved"]

def fake_topics(n):
    return {"clusters": [{"id": f"t{i}", "order": i, "title": {"vi": "T", "en": "T"}, "entries": ["a"]} for i in range(1, n + 1)]}

class WordIndex(unittest.TestCase):
    def test_limit(self):
        B.check_topic_limit(fake_topics(B.MAX_TOPIC_CHIPS)); B.check_topic_limit({})
        with self.assertRaises(SystemExit) as cm: B.check_topic_limit(fake_topics(B.MAX_TOPIC_CHIPS + 1))
        self.assertIn(f"{B.MAX_TOPIC_CHIPS + 1} cụm", str(cm.exception))

    def test_real_data_within_limit(self):
        B.check_topic_limit(TOPICS)

    def test_css_covers_limit(self):
        # Mỗi nhóm dòng (thẻ đang chọn, viền khi dùng bàn phím, ẩn từ ngoài cụm) phải đủ tới đúng giới hạn trong mã
        every = set(range(1, B.MAX_TOPIC_CHIPS + 1))
        for state in ("checked", "focus-visible"):
            pairs = {(int(a), int(b)) for a, b in re.findall(rf"\.wf(\d+):{state}~\.wchips label:nth-child\((\d+)\)", CSS)}
            self.assertEqual(pairs, {(n, n + 1) for n in every | {0}}, state)
        self.assertEqual({(int(a), int(b)) for a, b in re.findall(r"\.wf(\d+):checked~\.wordlist li:not\(\.c(\d+)\)", CSS)}, {(n, n) for n in every})

    def check_html(self, h, lang, ents):
        chips = re.findall(r'<label for="topic-([^"]+)">(.*?) <b>(\d+)</b></label>', h)
        radios = re.findall(r'<input class="wf wf(\d+)" type="radio" name="topic" id="topic-([^"]+)"', h)
        self.assertEqual([(str(n), c[0]) for n, c in enumerate(chips)], radios)
        self.assertEqual((chips[0][0], int(chips[0][2])), ("all", len(ents)))
        self.assertEqual(h.count(" checked>"), 1)
        rows = re.findall(r'<li(?: id="([a-z])")?(?: class="([^"]*)")? data-ipa="[^"]*"><a href="/(?:en/)?sadda/([^/]+)/"', h)
        self.assertEqual([r[2] for r in rows], [e["id"] for e in ents])
        src = {c["id"]: c for c in TOPICS["clusters"]}
        for n, (cid, title, count) in enumerate(chips[1:], 1):
            got = {r[2] for r in rows if f"c{n}" in r[1].split()}
            self.assertEqual(got, set(src[cid]["entries"]) & {e["id"] for e in ents}, cid)
            self.assertEqual(int(count), len(got), cid); self.assertGreaterEqual(len(got), B.MIN_TOPIC_ENTRIES, cid)
            self.assertEqual(title, src[cid]["title"][lang])
        anchors = [r[0] for r in rows if r[0]]
        self.assertEqual(sorted(anchors), re.findall(r'<a href="#([a-z])">[A-Z]</a>', h))
        ids = re.findall(r'\bid="([^"]+)"', h); self.assertEqual(len(ids), len(set(ids)), "trùng id")
        return [c[0] for c in chips[1:]]

    def test_full_set(self):
        self.assertEqual(TOPICS["unassigned"], [])
        for lang in ("vi", "en"):
            shown = self.check_html(B.word_index(ENTS, lang, B.L[lang], TOPICS), lang, ENTS)
            self.assertEqual(len(shown), len(TOPICS["clusters"]))

    def test_small_topic_hidden(self):
        ids = TOPICS["clusters"][0]["entries"]
        two = [e for e in ENTS if e["id"] in ids[:2]]; three = [e for e in ENTS if e["id"] in ids[:3]]
        one_topic = {"clusters": TOPICS["clusters"][:1]}
        self.assertNotIn("topic-" + one_topic["clusters"][0]["id"], B.word_index(two, "vi", B.L["vi"], one_topic))
        self.assertIn("topic-" + one_topic["clusters"][0]["id"], B.word_index(three, "vi", B.L["vi"], one_topic))

    def test_committed_pages(self):
        pub = {p.parent.name for p in (ROOT / "sadda").glob("*/index.html")}
        ents = [e for e in ENTS if e["id"] in pub]
        for lang, path in (("vi", "sadda/index.html"), ("en", "en/sadda/index.html")):
            h = (ROOT / path).read_text("utf-8")
            self.assertIn("/assets/sadda-index.css?v=", h); self.check_html(h, lang, ents)

if __name__ == "__main__": unittest.main()
