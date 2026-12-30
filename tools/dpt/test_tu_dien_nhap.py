#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kiểm thử tu_dien_nhap.py trên một kho giả nhỏ: python3 tools/dpt/test_tu_dien_nhap.py"""
import json, os, shutil, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tu_dien_nhap as N
import ten_rieng as R

def rows_of(p):
    out = {}
    for line in open(p, encoding="utf-8"):
        if line.startswith("#") or line.startswith("viet\t"): continue
        f = line.rstrip("\n").split("\t"); out[f[0]] = dict(zip(R.COLS, f))
    return out

def main():
    d = tempfile.mkdtemp()
    try:
        os.makedirs(os.path.join(d, "data", "dpt"))
        tsv = os.path.join(d, "data", "dpt", "ten-rieng.tsv")
        base = {
            "malunkyaputta": dict(viet="Malunkyaputta", pali="Mālukyaputta", loai="", trang_thai="di-ban", so_lan="49", bai="mn63,mn64", nguon="may", ghi_chu="x"),
            "patikaputta": dict(viet="Pātikaputta", pali="Pāthikaputta", loai="", trang_thai="cho", so_lan="96", bai="dn24", nguon="may", ghi_chu="x"),
        }
        R.write(tsv, base)
        items = [
            {"id": 1, "viet": "Pātikaputta", "pali": "Pāthikaputta", "loai": "nguoi", "trang_thai": "duyet", "sutta": "dn24", "row_no": 5, "reviewed_at": 1764806400000, "admin": False},
            {"id": 2, "viet": "Malunkyaputta", "pali": "Mālukyaputta", "loai": "nguoi", "trang_thai": "duyet", "sutta": "mn63", "row_no": 2, "reviewed_at": 1764806400000, "admin": False},
            {"id": 3, "viet": "Màlunkyà", "pali": "Mālukya", "loai": "nguoi", "trang_thai": "duyet", "sutta": "mn63", "row_no": 1, "reviewed_at": 1764806400000, "admin": False},
            {"id": 4, "viet": "Tăng già lê", "pali": None, "loai": "khac", "trang_thai": "giu", "sutta": "mn10", "row_no": 8, "reviewed_at": 1764806400000, "admin": True},
            {"id": 5, "viet": "X\tY", "pali": "Xy", "loai": None, "trang_thai": "duyet", "sutta": "mn1", "row_no": 1, "reviewed_at": 0, "admin": True},
        ]
        jp = os.path.join(d, "items.json"); json.dump(items, open(jp, "w"))
        md = os.path.join(d, "tom-tat.md")
        N.main(["x", d, "--tep", jp, "--tom-tat", md])
        r = rows_of(tsv)
        assert r["Pātikaputta"]["trang_thai"] == "duyet" and r["Pātikaputta"]["nguon"] == "gop" and r["Pātikaputta"]["so_lan"] == "96", r["Pātikaputta"]
        assert r["Pātikaputta"]["ghi_chu"].startswith("góp ") and "đề xuất số 1" in r["Pātikaputta"]["ghi_chu"]
        assert r["Malunkyaputta"]["trang_thai"] == "di-ban", "dòng Sư đã quyết: người được giao không đổi được"
        assert r["Màlunkyà"]["pali"] == "Mālukya" and r["Màlunkyà"]["bai"] == "mn63"
        assert r["Tăng già lê"]["trang_thai"] == "giu" and r["Tăng già lê"]["pali"] == ""
        assert len(r) == 4, "mục không hợp lệ bị bỏ qua, không dòng nào bị xoá"
        assert json.load(open(os.path.join(d, "data", "dpt", "tu-dien-gop.json")))["last"] == 5
        s = open(md, encoding="utf-8").read()
        assert "Bỏ qua" in s and "Malunkyaputta" in s and "@" not in s
        before = open(tsv, encoding="utf-8").read()
        N.main(["x", d, "--tep", jp])
        assert open(tsv, encoding="utf-8").read() == before, "chạy lại không đổi gì"
        # ten_rieng.py giữ nguyên dòng gop khi dựng lại
        k = N.F.td_key("Pātikaputta")
        merged = R.merge(tsv, {k: dict(base["patikaputta"])})
        assert merged[k]["nguon"] == "gop" and merged[k]["trang_thai"] == "duyet"
        print("ok - tu_dien_nhap: gộp mục đã duyệt, giữ dòng Sư đã quyết, bỏ dữ liệu lạ, chạy lại không đổi, ten_rieng giữ dòng gop")
    finally:
        shutil.rmtree(d)

if __name__ == "__main__":
    main()
