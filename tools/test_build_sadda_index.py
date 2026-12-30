#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Kiểm thử hai chỉ mục tìm không dấu của DhammaSadda (S1d-2). Chạy: python3 tools/test_build_sadda_index.py"""
import json, pathlib, sys, unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_sadda as B
from search_normalize import fold_key

ROOT = pathlib.Path(__file__).resolve().parent.parent


def ent(i, lemma, forms=()):
    rows = [["", "", "", ",".join(forms), ""]] if forms else []
    return {"id": i, "lemma": lemma, "grammar": {"tables": [{"rows": rows}]} if rows else {}}


class T(unittest.TestCase):
    def test_lemma_folded_and_sorted(self):
        lem, _ = B.build_search_indexes([ent("b", "Saṅkhāra"), ent("a", "mettā")])
        self.assertEqual(list(lem["keys"]), ["metta", "sankhara"])
        self.assertEqual(lem["version"], 1)

    def test_forms_many_to_many(self):
        _, frm = B.build_search_indexes([ent("x", "nimitta", ["nimittaṃ"]), ent("y", "pati-nimitta", ["nimittaṃ"])])
        self.assertEqual(frm["keys"]["nimittam"], ["x", "y"])

    def test_diacritic_variants_merge(self):
        _, frm = B.build_search_indexes([ent("x", "saṃyojana", ["saṃyojanaṃ", "saṁyojanaṃ"])])
        self.assertEqual(list(frm["keys"]), ["samyojana", "samyojanam"])

    def test_empty_key_dropped(self):
        _, frm = B.build_search_indexes([ent("x", "dhamma", [" "])])
        self.assertNotIn("", frm["keys"])

    def test_deterministic(self):
        es = [ent("b", "bb", ["bbā"]), ent("a", "aa", ["aaṃ"])]
        self.assertEqual(json.dumps(B.build_search_indexes(es)), json.dumps(B.build_search_indexes(list(reversed(es)))))

    def test_real_data(self):
        ents = [json.loads(p.read_text("utf-8")) for p in sorted((ROOT / "data" / "sadda").glob("*.json"))]
        ents = [e for e in ents if e["status"] == "approved"]
        lem, frm = B.build_search_indexes(ents)
        ids = {e["id"] for e in ents}
        for idx in (lem, frm):
            for k, v in idx["keys"].items():
                self.assertEqual(k, fold_key(k))
                self.assertTrue(v and set(v) <= ids, k)
        for e in ents:  # lemma của mọi mục tra được ở cả hai chỉ mục
            self.assertIn(e["id"], lem["keys"][fold_key(e["lemma"])])
            self.assertIn(e["id"], frm["keys"][fold_key(e["lemma"])])


if __name__ == "__main__":
    unittest.main()
