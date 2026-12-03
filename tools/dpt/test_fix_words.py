#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
"""Ca kiểm thử bộ rà chữ DhammaPāṭha (chữ ghép, tên tách gạch nối, lỗi gõ, từ điển tên riêng).

  python3 tools/dpt/test_fix_words.py
Chữ trong các ca lấy từ trang thật (AN 1.235–247, AN 10.24, SN 36.21, MN 82, AN 5.34, AN 10.89, DN 14, MN 87).
"""
import collections, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fix_words as F

def page(pali, vi):
    return ('<p class="note-nigg">x</p>\n<p class="para pali" lang="pi"><span class="n">1</span>' + pali + '</p>\n'
            '<p class="para" lang="vi"><span class="n">1</span><span class="s" data-b="1">' + vi + '</span></p>\n')

def run(pali, vi, extra_pali=""):
    glex = F.Lex(F.WORD.findall(pali + " " + extra_pali))
    log = []
    out, st = F.process(page(pali, vi), glex, log, "thu")
    return out, log

def fixed(log):
    return {(tok, new) for _, kind, _, tok, new, _ in log if kind == "sua"}

def flagged(log):
    return {tok for _, kind, _, tok, _, _ in log if kind == "nghi"}

class ChuGhep(unittest.TestCase):
    def setUp(self): F.TD.clear(); F.COMMON.clear()

    def test_mahapajapati_gotami(self):          # ảnh Sư gửi, AN 1.235
        _, log = run("yadidaṁ mahāpajāpatigotamī.", "tối thắng là Màhàpàjapati Gotamì.")
        self.assertEqual(fixed(log), {("Màhàpàjapati", "Mahāpajāpati"), ("Gotamì", "Gotamī")})

    def test_maha_cunda(self):                   # trước đây bỏ sót hẳn
        _, log = run("āyasmā mahācundo bhikkhū āmantesi.", "Tôn giả Maha Cunda gọi các Tỷ-kheo.")
        self.assertIn(("Maha", "Mahā"), fixed(log))

    def test_bhadda_kaccana_giu_dau_dai(self):   # người dịch ghi Bhaddà: giữ nguyên âm dài
        _, log = run("yadidaṁ bhaddakaccānā.", "tối thắng là Bhaddà Kaccana.")
        self.assertEqual(fixed(log), {("Bhaddà", "Bhaddā"), ("Kaccana", "Kaccāna")})

    def test_mahagovinda_khong_sua_sai(self):    # trước đây ra "Māhā"
        _, log = run("mahāgovindo brāhmaṇo", "Bà-la-môn Màhà Govinda")
        self.assertIn(("Màhà", "Mahā"), fixed(log))

    def test_chu_viet_that_khong_dung(self):     # "Khemā và" không phải chữ ghép khemavatī
        _, log = run("khemavatī nāma rājadhānī", "Khemā và các kinh thành")
        self.assertNotIn("và", {t for t, _ in fixed(log)})

class TachGachNoi(unittest.TestCase):
    def setUp(self): F.TD.clear(); F.COMMON.clear()

    def test_nandana(self):
        out, log = run("devā nandanaṁ vanaṁ", "chư Thiên ở vườn Nan-da-na")
        self.assertIn(("Nan-da-na", "Nandana"), fixed(log))
        self.assertIn('data-o="Nan-da-na"', out)

    def test_nirabbuda_chu_thuong(self):
        _, log = run("nirabbudānaṁ", "địa ngục ni-rab-bu-da")
        self.assertIn(("ni-rab-bu-da", "nirabbuda"), fixed(log))

    def test_a_la_han_thong_dung(self):          # Sư dặn 04/12/2026: A-la-hán là chữ thông dụng, không đụng
        F.COMMON.add("a-la-hán")
        _, log = run("āḷāhanaṁ gantvā", "A-la-hán đi đến")
        self.assertFalse(fixed(log))

class LoiGo(unittest.TestCase):
    def setUp(self): F.TD.clear(); F.COMMON.clear()

    def test_nguyen_am_doi(self):
        _, log = run("moḷiyasīvako paribbājako sīvaka", "du sĩ Siivaka")
        self.assertIn(("Siivaka", "Sīvaka"), fixed(log))

    def test_h_cham(self):
        _, log = run("āyasmā raṭṭhapālo raṭṭhapāla", "Tôn giả Raṭṭḥapāla")
        self.assertIn(("Raṭṭḥapāla", "Raṭṭhapāla"), fixed(log))

    def test_aa_cuoi_chu_khong_sua(self):        # "Kokàlikaa": không chắc là ā hay thừa chữ a
        _, log = run("kokāliko bhikkhu kokālika", "Tỷ-kheo Kokàlikaa")
        self.assertNotIn("Kokàlikaa", {t for t, _ in fixed(log)})

class TuDien(unittest.TestCase):
    def setUp(self):
        F.COMMON.clear()
        self.tmp = tempfile.NamedTemporaryFile("w", suffix=".tsv", delete=False, encoding="utf-8")
        self.tmp.write("# thử\nviet\tpali\tloai\ttrang_thai\tso_lan\tbai\tnguon\tghi_chu\n"
                       "Vāsaṭṭha\tVāseṭṭha\tnguoi\tduyet\t208\tdn13\tsu\t\n"
                       "Kimbila\tKimila\tnguoi\tdi-ban\t46\tan5.201\tsu\t\n"
                       "Bakkula\tBākula\tnguoi\tgiu\t35\tmn124\tsu\t\n"
                       "Uddaka\tUdaka\tnguoi\tcho\t55\tmn26\tmay\t\n")
        self.tmp.close(); F.load_td(self.tmp.name)

    def tearDown(self): os.unlink(self.tmp.name); F.TD.clear()

    def test_duyet_sua_ca_khi_pali_khong_co(self):
        _, log = run("evaṁ me sutaṁ", "Này Vāsaṭṭha")
        self.assertIn(("Vāsaṭṭha", "Vāseṭṭha"), fixed(log))

    def test_di_ban_chi_danh_dau(self):
        _, log = run("kimilo", "Tôn giả Kimbila")
        self.assertIn("Kimbila", flagged(log)); self.assertFalse(fixed(log))

    def test_giu_khong_dung(self):
        _, log = run("bākulo", "Tôn giả Bakkula")
        self.assertFalse(fixed(log)); self.assertNotIn("Bakkula", flagged(log))

    def test_cho_chi_danh_dau(self):
        _, log = run("evaṁ", "Uddaka")
        self.assertIn("Uddaka", flagged(log))

class KhongLotImLang(unittest.TestCase):
    def setUp(self): F.TD.clear(); F.COMMON.clear()

    def test_ten_gan_giong_duoc_danh_dau(self):  # trước đây im lặng: Vāsaṭṭha không khớp chữ Pāli nào
        _, log = run("vāseṭṭha vāseṭṭho", "Này Vāsaṭṭha")
        self.assertIn("Vāsaṭṭha", flagged(log))

class ChayLai(unittest.TestCase):
    def setUp(self): F.TD.clear(); F.COMMON.clear()

    def test_chay_lai_giong_het(self):
        p = page("yadidaṁ mahāpajāpatigotamī. devā nandanaṁ", "Màhàpàjapati Gotamì ở vườn Nan-da-na")
        glex = F.Lex(F.WORD.findall("mahāpajāpatigotamī nandanaṁ"))
        a, _ = F.process(p, glex, [], "thu")
        b, _ = F.process(a, glex, [], "thu")
        self.assertEqual(a, b)

if __name__ == "__main__":
    unittest.main(verbosity=1)
