#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Kiểm thử build_corrections.py: quyết định mới nhất thắng, keep không ghi, không lộ tên người, chạy lại giống hệt."""
import json, pathlib, subprocess, sys, tempfile

TOOL = pathlib.Path(__file__).resolve().parent / "build_corrections.py"

def item(i, sutta, row, decision, text, by="Người A"):
    return {"id": i, "sutta": sutta, "row_no": row, "row_label": f"{row}.1", "kind": "chinh_ta", "decision": decision,
            "old_text": "cũ", "new_text": text, "note": "lý do riêng", "by_name": by, "accepted_at": 1}

def run(root):
    return subprocess.run([sys.executable, str(TOOL), str(root)], capture_output=True, text=True, check=True).stdout

def main():
    with tempfile.TemporaryDirectory() as d:
        root = pathlib.Path(d); src = root / "data" / "dpt" / "dinh-chinh"; src.mkdir(parents=True)
        (src / "mn10.json").write_text(json.dumps([
            item(1, "mn10", 1, "change", "bản một"), item(2, "mn10", 1, "change", "bản hai"),   # mới nhất thắng
            item(3, "mn10", 2, "change", "bản x"), item(4, "mn10", 2, "keep", None),              # keep sau cùng: bỏ
            item(5, "mn10", 3, "change", "bản ba")]), "utf-8")
        (src / "sn1.2.json").write_text(json.dumps([item(6, "sn1.2", 4, "keep", None)]), "utf-8")   # chỉ keep: không có tệp
        run(root)
        out = root / "dpt" / "corrections"
        got = json.loads((out / "mn10.json").read_text("utf-8"))
        assert got["rows"] == {"1": {"label": "1.1", "text": "bản hai"}, "3": {"label": "3.1", "text": "bản ba"}}, got
        assert not (out / "sn1.2.json").exists()
        assert json.loads((out / "index.json").read_text("utf-8"))["suttas"] == ["mn10"]
        raw = (out / "mn10.json").read_text("utf-8")
        assert "Người A" not in raw and "lý do riêng" not in raw     # không tên người, không lý do
        before = {p.name: p.read_text("utf-8") for p in out.glob("*.json")}
        run(root)
        assert before == {p.name: p.read_text("utf-8") for p in out.glob("*.json")}   # chạy lại giống hệt
        (src / "mn10.json").write_text(json.dumps([item(7, "mn10", 1, "keep", None)]), "utf-8")   # hết đính chính
        run(root)
        assert not list(out.glob("*.json")), list(out.glob("*.json"))
    print("OK")

if __name__ == "__main__":
    main()
