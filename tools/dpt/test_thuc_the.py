#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Ca kiểm thử công cụ dựng bảng thực thể (tools/dpt/thuc_the.py).  python3 tools/dpt/test_thuc_the.py"""
import os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import thuc_the as T

def mk(repo, name, pali, vi):
    d = os.path.join(repo, "dpt", name); os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as f:
        f.write('<p class="para pali" lang="pi"><span class="n">1</span>%s</p>\n'
                '<p class="para" lang="vi"><span class="n">1</span><span class="s" data-b="1">%s</span></p>\n' % (pali, vi))

def rows(repo):
    return {r["pali_chuan"]: r for r in T.build(repo)}

class ThucThe(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.TemporaryDirectory(); self.repo = self.t.name
    def tearDown(self): self.t.cleanup()

    def test_gom_cach_viet_va_lay_chu_dung_tu_ban_pali(self):
        mk(self.repo, "a1", "evaṁ me sutaṁ ānando bhagavantaṁ", "Tôn giả Ānanda bạch Thế Tôn")
        mk(self.repo, "a2", "ānandena vuttaṁ", "Tôn giả Ananda nói")
        r = rows(self.repo)
        self.assertIn("Ānanda", r)                                   # chữ có dấu, theo bản Pāli
        self.assertIn("Ananda", r["Ānanda"]["cach_viet"])
        self.assertEqual(r["Ānanda"]["so_bai"], 2)

    def test_danh_sach_trong_yeu_cua_su(self):
        mk(self.repo, "a1", "sāvatthiyaṁ viharati", "Thế Tôn ở thành Sāvatthī")
        r = rows(self.repo)["Sāvatthī"]
        self.assertEqual((r["loai"], r["phan_loai"], r["nhom"]), ("noi", "thành", "trong-yeu"))

    def test_loai_theo_dau_hieu_trong_cau(self):
        mk(self.repo, "a1", "kurūsu viharati", "Thế Tôn ở xứ Kurū, thành Kammāsadhamma")
        mk(self.repo, "a2", "kammāsadhammaṁ nigamo", "đến thành Kammāsadhamma")
        r = rows(self.repo)
        self.assertEqual(r["Kammāsadhamma"]["loai"], "noi")

    def test_khong_du_dau_hieu_thi_chua_phan_loai(self):
        mk(self.repo, "a1", "migāro", "Migāra đến")
        self.assertEqual(rows(self.repo)["Migāra"]["loai"], "chua-phan-loai")

    def test_chu_khong_phai_ten_rieng_bi_loai(self):
        mk(self.repo, "a1", "pātimokkhaṁ uddisati", "Pātimokkha được đọc")
        self.assertNotIn("Pātimokkha", rows(self.repo))

    def test_chu_go_sai_gop_vao_thuc_the_co_bang_chung(self):
        for i in range(3): mk(self.repo, "p%d" % i, "sāriputto bhikkhū āmantesi", "Tôn giả Sāriputta gọi các Tỷ-kheo")
        mk(self.repo, "x", "dhammaṁ deseti", "Tôn giả Sariputtta nói")
        r = rows(self.repo)
        self.assertNotIn("Sariputtta", r)
        self.assertIn("Sariputtta", r["Sāriputta"]["cach_viet"])

    def test_dong_su_da_sua_va_han_viet_duoc_giu(self):
        mk(self.repo, "a1", "ānando", "Ānanda"); mk(self.repo, "a2", "ānando", "Ānanda")
        os.makedirs(os.path.join(self.repo, "data", "dpt"))
        T.write(self.repo, T.build(self.repo))
        p = os.path.join(self.repo, "data", "dpt", "thuc-the.tsv")
        lines = T.rd(p).split("\n"); i = next(k for k, l in enumerate(lines) if "\tĀnanda\t" in l)
        cols = lines[i].split("\t"); cols[T.COLS.index("han_viet")] = "A-nan"; cols[T.COLS.index("phan_loai")] = "thị giả"
        cols[T.COLS.index("nguon")] = "su"; lines[i] = "\t".join(cols)
        with open(p, "w", encoding="utf-8") as f: f.write("\n".join(lines))
        r = rows(self.repo)["Ānanda"]
        self.assertEqual((r["han_viet"], r["phan_loai"], r["nguon"]), ("A-nan", "thị giả", "su"))

    def test_chay_lai_giong_het(self):
        mk(self.repo, "a1", "ānando sāvatthiyaṁ", "Ānanda ở thành Sāvatthī"); mk(self.repo, "a2", "ānando", "Ānanda")
        os.makedirs(os.path.join(self.repo, "data", "dpt"))
        T.write(self.repo, T.build(self.repo)); a = T.rd(os.path.join(self.repo, "data", "dpt", "thuc-the.tsv"))
        T.write(self.repo, T.build(self.repo)); b = T.rd(os.path.join(self.repo, "data", "dpt", "thuc-the.tsv"))
        self.assertEqual(a, b)

if __name__ == "__main__":
    unittest.main(verbosity=1)
