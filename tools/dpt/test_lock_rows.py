# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
# Kiểm thử khoá hàng: python3 tools/dpt/test_lock_rows.py
import json, pathlib, tempfile
import lock_rows as L

def page(vi):
    return ('<p class="para pali" lang="pi"><span class="n">1.1</span><span class="sg">Nāḷandā</span></p>\n'
            f'<p class="para" lang="vi"><span class="n">1.1</span>{vi}</p>\n<p class="para"><span class="ph">Chưa rà soát</span></p>')

with tempfile.TemporaryDirectory() as d:
    k = pathlib.Path(d); (k / "dpt" / "dn1").mkdir(parents=True); (k / "data" / "dpt" / "dinh-chinh").mkdir(parents=True)
    (k / "dpt" / "dn1" / "index.html").write_text(page('<span class="fx" data-o="Nalandà">Nāḷandā</span> là thành'), "utf-8")
    (k / "data" / "dpt" / "dinh-chinh" / "dn1.json").write_text(json.dumps([{"row_label": "1.1"}]), "utf-8")
    assert L.update(d) == 0 and L.check(d) == 0
    # chữ máy sửa đổi (từ điển lớn thêm) nhưng chữ gốc không đổi: vẫn khoá nguyên
    (k / "dpt" / "dn1" / "index.html").write_text(page('<span class="fx" data-o="Nalandà">Nālandā</span> là thành'), "utf-8")
    assert L.check(d) == 0
    # chữ gốc đổi (dựng lại tách đoạn khác): phải báo
    (k / "dpt" / "dn1" / "index.html").write_text(page('Nalanda là thành, và thêm câu'), "utf-8")
    assert L.check(d) == 1
    # chạy --update lần nữa không gỡ và không ghi đè khoá cũ
    L.update(d); assert L.check(d) == 1
print("ok")
