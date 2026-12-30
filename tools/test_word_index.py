# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kiểm khu "Các từ đã đăng" ở /sadda/ và /en/sadda/: thẻ nhóm và khay cụm, số trên thẻ, lớp lọc, hàng chữ cái, giới hạn số nhóm, số cụm của CSS."""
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
        with self.assertRaises(SystemExit) as cm: B.check_topic_limit({"groups": [{}] * (B.MAX_TOPIC_GROUPS + 1)})
        self.assertIn(f"{B.MAX_TOPIC_GROUPS + 1} nhóm", str(cm.exception))

    def test_real_data_within_limit(self):
        B.check_topic_limit(TOPICS)

    def test_css_covers_limit(self):
        # Mỗi loại dòng (thẻ đang chọn, viền khi dùng bàn phím, mở khay, ẩn từ ngoài nhóm hay cụm) phải đủ tới đúng giới hạn trong mã
        topics = {(n, n) for n in range(1, B.MAX_TOPIC_CHIPS + 1)}; groups = {(n, n) for n in range(1, B.MAX_TOPIC_GROUPS + 1)}
        found = lambda pattern: {(int(a), int(b)) for a, b in re.findall(pattern, CSS)}
        for state in ("checked", "focus-visible"):
            self.assertIn(f".wf0:{state}~.wchips .g0", CSS)
            self.assertEqual(found(rf"\.wg(\d+):{state}~\.wchips \.g(\d+)\b"), groups, state)
            self.assertEqual(found(rf"\.wf(\d+):{state}~\.wtray \.l(\d+)\b"), topics, state)
        self.assertEqual(found(r"\.s(\d+):checked~\.wchips \.g(\d+)\b"), groups)
        for cls in ("wg", "s"): self.assertEqual(found(rf"\.{cls}(\d+):checked~\.t(\d+)\b"), groups, cls)
        self.assertEqual(found(r"\.wg(\d+):checked~\.wordlist li:not\(\.g(\d+)\)"), groups)
        self.assertEqual(found(r"\.wf(\d+):checked~\.wordlist li:not\(\.c(\d+)\)"), topics)

    def check_html(self, h, lang, ents):
        pub = {e["id"] for e in ents}; src = {c["id"]: c for c in TOPICS["clusters"]}; gsrc = {g["id"]: g for g in TOPICS["groups"]}
        rows = re.findall(r'<li(?: id="([a-z])")?(?: class="([^"]*)")? data-ipa="[^"]*"><a href="/(?:en/)?sadda/([^/]+)/"', h)
        self.assertEqual([r[2] for r in rows], [e["id"] for e in ents])
        having = lambda cls: {r[2] for r in rows if cls in r[1].split()}
        radios = re.findall(r'<input class="wf ([^"]+)" type="radio" name="topic" id="topic-([^"]+)"', h); order = [("wf0", "all")]
        top = re.findall(r'<label class="g(\d+)" for="topic-([^"]+)">(.*?) <b>(\d+)</b></label>', h)
        self.assertEqual((top[0][0], top[0][1], int(top[0][3])), ("0", "all", len(ents)))
        self.assertEqual(h.count(" checked>"), 1)
        trays = re.findall(r'<div class="wtray t(\d+)" role="group" aria-label="([^"]*)">(.*?)</div>', h)
        self.assertEqual([x[0] for x in trays], [x[0] for x in top[1:]]); shown = []
        for (k, tid, title, count), (_, name, body) in zip(top[1:], trays):
            gid = tid.removeprefix("group-"); order.append((f"wg{k}", tid)); union = set()
            self.assertEqual((title, name), (gsrc[gid]["title"][lang],) * 2)
            chips = re.findall(r'<label class="l(\d+)" for="topic-([^"]+)">(.*?) <b>(\d+)</b></label>', body); self.assertTrue(chips, gid)
            for n, cid, ctitle, ccount in chips:
                order.append((f"wf{n} s{k}", cid)); shown.append(cid); self.assertEqual(int(n), len(shown))
                got = having(f"c{n}"); union |= got
                self.assertEqual(got, set(src[cid]["entries"]) & pub, cid); self.assertEqual(src[cid]["group"], gid, cid)
                self.assertEqual(int(ccount), len(got), cid); self.assertGreaterEqual(len(got), B.MIN_TOPIC_ENTRIES, cid)
                self.assertEqual(ctitle, src[cid]["title"][lang])
            self.assertEqual(having(f"g{k}"), union, gid); self.assertEqual(int(count), len(union), gid)
        self.assertEqual(radios, order)
        self.assertEqual(set(shown), {c for c, x in src.items() if len(set(x["entries"]) & pub) >= B.MIN_TOPIC_ENTRIES})
        anchors = [r[0] for r in rows if r[0]]
        self.assertEqual(sorted(anchors), re.findall(r'<a href="#([a-z])">[A-Z]</a>', h))
        ids = re.findall(r'\bid="([^"]+)"', h); self.assertEqual(len(ids), len(set(ids)), "trùng id")
        return shown

    def test_full_set(self):
        self.assertEqual(TOPICS["unassigned"], [])
        for lang in ("vi", "en"):
            shown = self.check_html(B.word_index(ENTS, lang, B.L[lang], TOPICS), lang, ENTS)
            self.assertEqual(len(shown), len(TOPICS["clusters"]))

    def test_small_topic_hidden(self):
        ids = TOPICS["clusters"][0]["entries"]
        two = [e for e in ENTS if e["id"] in ids[:2]]; three = [e for e in ENTS if e["id"] in ids[:3]]
        one_topic = {"groups": TOPICS["groups"], "clusters": TOPICS["clusters"][:1]}
        self.assertNotIn("topic-" + one_topic["clusters"][0]["id"], B.word_index(two, "vi", B.L["vi"], one_topic))
        self.assertIn("topic-" + one_topic["clusters"][0]["id"], B.word_index(three, "vi", B.L["vi"], one_topic))

    def test_committed_pages(self):
        pub = {p.parent.name for p in (ROOT / "sadda").glob("*/index.html")}
        ents = [e for e in ENTS if e["id"] in pub]
        for lang, path in (("vi", "sadda/index.html"), ("en", "en/sadda/index.html")):
            h = (ROOT / path).read_text("utf-8")
            self.assertIn("/assets/sadda-index.css?v=", h); self.check_html(h, lang, ents)

if __name__ == "__main__": unittest.main()
