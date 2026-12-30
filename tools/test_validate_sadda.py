#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Kiểm thử cho tools/validate_sadda.py: dữ liệu thật phải qua, và mỗi loại lỗi giả phải bị bắt.
Chạy:  python3 tools/test_validate_sadda.py"""
import copy, json, pathlib, sys, tempfile, unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import validate_sadda as V

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = json.loads((ROOT / "data" / "sadda" / "kama.json").read_text("utf-8"))


def run(entries):
    """Ghi các mục vào thư mục tạm rồi kiểm; entries = {tên tệp: dict hoặc chuỗi thô}."""
    with tempfile.TemporaryDirectory() as d:
        for name, e in entries.items():
            (pathlib.Path(d) / name).write_text(e if isinstance(e, str) else json.dumps(e, ensure_ascii=False), "utf-8")
        return V.validate(d)


def mutate(fn, name="kama.json"):
    e = copy.deepcopy(BASE)
    fn(e)
    return run({name: e})


class T(unittest.TestCase):
    def test_real_data_has_no_errors(self):
        errors, _w, n = V.validate(ROOT / "data" / "sadda")
        self.assertEqual(errors, [])
        self.assertGreaterEqual(n, 30)

    def test_good_entry_ok(self):
        e, w, _ = run({"kama.json": BASE})
        self.assertEqual(e, [])

    def test_missing_key(self):
        e, _w, _ = mutate(lambda x: x.pop("meanings"))
        self.assertTrue(any("thiếu khoá 'meanings'" in m for m in e))

    def test_id_mismatch(self):
        e, _w, _ = mutate(lambda x: x.update(id="khac"))
        self.assertTrue(any("không khớp tên tệp" in m for m in e))

    def test_duplicate_lemma(self):
        b = copy.deepcopy(BASE); b["id"] = "kama2"
        e, _w, _ = run({"kama.json": BASE, "kama2.json": b})
        self.assertTrue(any("lemma" in m and "trùng" in m for m in e))

    def test_publish_before_approved(self):
        e, _w, _ = mutate(lambda x: x.update(approved_date="2026-12-10", publish_date="2026-12-01"))
        self.assertTrue(any("sớm hơn" in m for m in e))

    def test_version_fields(self):
        e, _w, _ = mutate(lambda x: x.update(version=2, revised_date="2026-12-20"))
        self.assertEqual(e, [])
        e, _w, _ = mutate(lambda x: x.update(version=0))
        self.assertTrue(any("version" in m for m in e))
        e, _w, _ = mutate(lambda x: x.update(version=True))
        self.assertTrue(any("version" in m for m in e))
        e, _w, _ = mutate(lambda x: x.update(approved_date="2026-12-10", revised_date="2026-12-01"))
        self.assertTrue(any("revised_date" in m and "sớm hơn" in m for m in e))

    def test_bad_date(self):
        e, _w, _ = mutate(lambda x: x.update(approved_date="2026-13-40"))
        self.assertTrue(any("approved_date" in m for m in e))

    def test_missing_english_meaning(self):
        e, _w, _ = mutate(lambda x: x["meanings"][0].update(en=""))
        self.assertTrue(any("meanings[0].en trống" in m for m in e))

    def test_example_missing_field_and_tier(self):
        def f(x):
            x["examples"][0].pop("ref_en"); x["examples"][0]["tier"] = "lạ"
        e, _w, _ = mutate(f)
        self.assertTrue(any("thiếu 'ref_en'" in m for m in e))
        self.assertTrue(any("tier" in m for m in e))

    def test_raw_html_and_banned_symbol(self):
        def f(x):
            x["formation"]["vi"] = "<script>x</script>"; x["meanings"][0]["vi"] += " ™"
        e, _w, _ = mutate(f)
        self.assertTrue(any("HTML thô" in m for m in e))
        self.assertTrue(any("'™'" in m for m in e))

    def test_table_row_columns(self):
        e, _w, _ = mutate(lambda x: x["grammar"]["tables"][0]["rows"][0].pop())
        self.assertTrue(any("cần 6" in m for m in e))

    def test_broken_json(self):
        e, _w, _ = run({"hong.json": "{không phải json"})
        self.assertTrue(any("không đọc được JSON" in m for m in e))

    def test_form_clash_is_warning_not_error(self):
        b = copy.deepcopy(BASE); b["id"] = "kama2"; b["lemma"] = "kamaa"
        e, w, _ = run({"kama.json": BASE, "kama2.json": b})
        self.assertEqual(e, [])
        self.assertTrue(any("dạng biến cách trùng" in m for m in w))

    def test_known_shared_forms_are_silent(self):
        b = copy.deepcopy(BASE); b["id"] = "kama2"; b["lemma"] = "kamaa"
        with tempfile.TemporaryDirectory() as d:
            for n, e in (("kama.json", BASE), ("kama2.json", b)):
                (pathlib.Path(d) / n).write_text(json.dumps(e, ensure_ascii=False), "utf-8")
            sf = pathlib.Path(d) / "shared.json"
            sf.write_text(json.dumps([{"entries": ["kama2", "kama"], "reason_vi": "cùng thân từ"}]), "utf-8")
            _e, w, _ = V.validate(d, sf)
            self.assertFalse(any("dạng biến cách trùng" in m for m in w))
            # thiếu lý do thì không được miễn
            sf.write_text(json.dumps([{"entries": ["kama2", "kama"]}]), "utf-8")
            _e, w, _ = V.validate(d, sf)
            self.assertTrue(any("dạng biến cách trùng" in m for m in w))

    def test_real_data_known_pair_only(self):
        _e, w, _ = V.validate(ROOT / "data" / "sadda")
        self.assertEqual(w, [])

    def test_odd_ipa_is_warning(self):
        e, w, _ = mutate(lambda x: x.update(ipa="/kɑːmɑ☃/"))
        self.assertEqual(e, [])
        self.assertTrue(any("IPA" in m for m in w))

    def test_phonetics_module_symbols_are_accepted(self):
        """Bốn ký hiệu do assets/pali-phonetics.js sinh ra: ŋ (ṅ), o, ɖ (ḍ), ɭ (ḷ): không cảnh báo; ký tự lạ đứng cạnh vẫn bị báo."""
        samples = {"ŋ": "/s̪əŋkʰɑːɾə/", "o": "/moːɦə/", "ɖ": "/d̪əɳɖə/", "ɭ": "/muːɭɦə/"}  # saṅkhāra, moha, daṇḍa, mūḷha
        for symbol, ipa in samples.items():
            with self.subTest(symbol=symbol):
                self.assertIn(symbol, ipa)
                e, w, _ = mutate(lambda x: x.update(ipa=ipa))
                self.assertEqual(e, [])
                self.assertFalse(any("IPA" in m for m in w), w)
                _e, w, _ = mutate(lambda x: x.update(ipa=ipa[:-1] + "☃/"))
                self.assertTrue(any("ký tự lạ: ☃" in m for m in w), w)


if __name__ == "__main__":
    unittest.main(verbosity=2)
