#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Kiểm thử tools/search_normalize.py theo data/search-normalize-cases.json. Chạy: python3 tools/test_search_normalize.py"""
import json, pathlib, sys, unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from search_normalize import fold_key

CASES = json.loads((pathlib.Path(__file__).resolve().parent.parent / "data" / "search-normalize-cases.json").read_text("utf-8"))


class T(unittest.TestCase):
    def test_cases(self):
        for c in CASES:
            self.assertEqual(fold_key(c["in"]), c["out"], c["in"])

    def test_none(self):
        self.assertEqual(fold_key(None), "")

    def test_idempotent(self):
        for c in CASES:
            self.assertEqual(fold_key(fold_key(c["in"])), fold_key(c["in"]))


if __name__ == "__main__":
    unittest.main()
