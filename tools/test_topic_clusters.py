#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Kiểm thử trình kiểm cụm chủ đề (S1c)."""
import copy, sys, unittest
sys.path.insert(0, __import__("pathlib").Path(__file__).parent.as_posix())
from validate_topic_clusters import validate

E1 = {"id": "a", "status": "approved", "approved_date": "2026-11-01"}
E2 = {"id": "b", "status": "approved", "approved_date": "2026-11-02"}
E3 = {"id": "c", "status": "approved", "approved_date": "2027-01-01"}   # chưa tới ngày đăng
ENT = {"a": E1, "b": E2, "c": E3}
GOOD = {"version": 1, "as_of_date": "2026-12-15", "groups": [{"id": "g", "order": 1, "title": {"vi": "N", "en": "N"}}],
        "clusters": [{"id": "x", "group": "g", "order": 1, "title": {"vi": "T", "en": "T"}, "description": {"vi": "D", "en": "D"}, "entries": ["a"]}],
        "unassigned": [{"id": "b", "reason": {"vi": "r", "en": "r"}}]}

class T(unittest.TestCase):
    def test_good(self): self.assertEqual(validate(GOOD, ENT), [])
    def test_missing_entry(self):
        d = copy.deepcopy(GOOD); d["clusters"][0]["entries"] = ["zz"]
        self.assertTrue(any("không có trong data/sadda" in e for e in validate(d, ENT)))
    def test_not_yet_published(self):
        d = copy.deepcopy(GOOD); d["clusters"][0]["entries"] = ["a", "c"]
        self.assertTrue(any("chưa tới ngày đăng" in e for e in validate(d, ENT)))
    def test_published_entry_unlisted(self):
        d = copy.deepcopy(GOOD); d["unassigned"] = []
        self.assertTrue(any("chưa ở cụm nào" in e for e in validate(d, ENT)))
    def test_duplicate_in_cluster(self):
        d = copy.deepcopy(GOOD); d["clusters"][0]["entries"] = ["a", "a"]
        self.assertTrue(any("mục lặp" in e for e in validate(d, ENT)))
    def test_missing_title_lang(self):
        d = copy.deepcopy(GOOD); d["clusters"][0]["title"]["en"] = ""
        self.assertTrue(any("title.en" in e for e in validate(d, ENT)))
    def test_both_cluster_and_unassigned(self):
        d = copy.deepcopy(GOOD); d["unassigned"][0]["id"] = "a"
        self.assertTrue(any("vừa nằm trong cụm" in e for e in validate(d, ENT)))
    def test_unknown_group(self):
        d = copy.deepcopy(GOOD); d["clusters"][0]["group"] = "zz"; errs = validate(d, ENT)
        self.assertTrue(any("không có trong groups" in e for e in errs)); self.assertTrue(any("chưa có cụm nào" in e for e in errs))
    def test_group_missing_title(self):
        d = copy.deepcopy(GOOD); d["groups"][0]["title"]["en"] = ""
        self.assertTrue(any("title.en" in e for e in validate(d, ENT)))
    def test_entry_in_two_clusters_allowed(self):
        d = copy.deepcopy(GOOD); c2 = copy.deepcopy(d["clusters"][0]); c2["id"] = "y"; c2["order"] = 2; d["clusters"].append(c2)
        self.assertEqual(validate(d, ENT), [])

if __name__ == "__main__":
    unittest.main(verbosity=0)
