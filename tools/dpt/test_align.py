# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
# Kiểm thử phần tách câu và nhận tên riêng của align.py (không cần dữ liệu nguồn).
# Chạy: python3 tools/dpt/test_align.py
import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import align as A

class ChuHoa(unittest.TestCase):
    def test_khong_cat_truoc_chu_thuong_co_dau(self):   # MN 25
        t = "Như vậy gọi là vị Tỷ-kheo … (như trên) … đường đi lối về."
        self.assertEqual(A.vi_sentences(t), [t])
        for w in ("đoạn", "được", "ở", "ấy"):
            t = f"Vị ấy sống như thế mãi … {w} an trú."
            self.assertEqual(A.vi_sentences(t), [t])

    def test_van_cat_truoc_chu_hoa_co_dau(self):
        self.assertEqual(len(A.vi_sentences("Vị ấy an trú như thế. Đây gọi là chánh niệm.")), 2)

    def test_chu_thuong_co_dau_khong_phai_ten_rieng(self):
        self.assertEqual(A.names_vi("Ta đi theo đường, từng đoạn một, đều được cả"), set())

    def test_ten_rieng_van_nhan(self):
        self.assertTrue(A.names_vi("Tôi nghe Sāriputta nói"))

class LuocVan(unittest.TestCase):
    def test_khong_cat_truoc_ten_rieng(self):
        t = "đi đến Makkhali Gosāla … Ajita Kesakambala … Pakudha Kaccāyana."
        self.assertEqual(A.vi_sentences(t), [t])

    def test_khong_cat_truoc_nhu_tren(self):
        t = "Vị ấy an trú sơ thiền … (Như trên) … cho đến tứ thiền."
        self.assertEqual(A.vi_sentences(t), [t])

    def test_khong_cat_truoc_danh_xung(self):
        for name in ("Thế Tôn", "Tỷ-kheo", "Tôn giả"):
            for mark in ("…", "...", "… (như trên) …"):
                t = f"Vị ấy đến chỗ {mark} {name} ở."
                self.assertEqual(A.vi_sentences(t), [t])

    def test_dong_loi_noi_van_cat(self):
        self.assertEqual(len(A.vi_sentences("Vị ấy nói: “Lành thay, lành thay…” Thế Tôn im lặng nhận lời.")), 2)

    def test_van_cat_khi_sang_cau_moi(self):
        self.assertEqual(len(A.vi_sentences("Sắc là vô thường, thọ, tưởng, hành … Thức là thường hay vô thường?")), 2)

class DauLuoc(unittest.TestCase):
    def test_nhan_dau_luoc(self):
        for t in ("Rūpadhātu …pe… dhammadhātu", "Lại nữa... vị ấy", "(như trên)", "Như trên", "pe"):
            self.assertTrue(A.ELIDED.search(t), t)
        for t in ("petānaṁ", "Lại nữa, vị ấy đứng ở trên."):
            self.assertFalse(A.ELIDED.search(t), t)

if __name__ == "__main__":
    unittest.main()
