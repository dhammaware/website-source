# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
"""Kiểm thử áp chỗ đã duyệt và Trang Báo cáo. Chạy: python3 tools/dpt/test_text_corrections.py"""
import html, json, pathlib, re, shutil, sys, tempfile
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))
import apply_text_corrections as A, build_correction_report as R, fix_words as F, lock_rows as K

def page(vi):
    return ('<p class="para pali" lang="pi"><span class="n">1</span><span class="s" data-b="1"><span class="sg" data-id="1.1">pali</span></span></p>\n'
            f'<p class="para" lang="vi"><span class="n">1</span>{vi}</p>\n<p class="para"><span class="ph">Chưa rà soát</span></p>')
def entry(wrong, right, **k):
    return {"id": "dn-0001", "sutta": "dn1", "seg": "1.1", "type": "typo", "wrong": wrong, "right": right, "nth": 1, "basis": "typo", "lot": 1, "approved_date": "2026-12-30", **k}
def shown(p): return A.flatten(A.ROW.search(p).group(4))[0]
def fails(f, *a):
    try: f(*a)
    except A.LedgerError: return True
    return False

S = '<span class="s" data-b="1"><span class="sn">{}</span></span>'
# Chỉ thay chữ khác nhau, giữ chữ gốc; chạy lại ra đúng như cũ; hàng khoá không đổi mã băm
src = page(S.format("một chồng chịt, một chồng chịt"))
out = A.apply_page(src, [entry("chồng chịt", "chồng thịt", nth=2)])
assert shown(out) == "một chồng chịt, một chồng thịt" and out.count('data-o="chịt"') == 1
assert A.apply_page(out, [entry("chồng chịt", "chồng thịt", nth=2)]) == out and A.strip_marks(out) == src
h = lambda p: K.row_hash(*A.ROW.search(p).group(2, 4)); assert h(src) == h(out)
assert F.OLD.sub(lambda m: m.group(1), out) == src   # fix_words trả được dấu đã duyệt về chữ gốc
# Thêm chữ, bớt chữ, chữ có ký tự HTML
assert shown(A.apply_page(page(S.format("kèn lá, xe con")), [entry("lá, xe", "lá, [cày giả,] xe")])) == "kèn lá, [cày giả,] xe con"
assert shown(A.apply_page(page(S.format("với những với những đặc điểm")), [entry("với những với những", "với những")])) == "với những đặc điểm"
assert shown(A.apply_page(page(S.format("a &amp; bê")), [entry("& bê", "& <bò>")])) == "a & <bò>"
# Chữ máy đánh dấu: chữ nghi thì thay cả dấu; lỗi mã Ð so như Đ và giữ chữ gốc Ð
fq = '<span class="fq" data-o="Sanjaya" title="x">Sanjaya</span>'
assert 'class="fq"' not in A.apply_page(page(S.format(f"ngài {fq} nói")), [entry("Sanjaya", "Sañcaya")])
ma = '<span class="fx ma" data-o="Ðại" title="x">Đại</span>'
o = A.apply_page(page(S.format(f"Tâu {ma} vuơng")), [entry("Đại vuơng", "Đức vương")]); assert 'data-o="Ðại vuơng"' in o
assert A.apply_page(o, [entry("Đại vuơng", "Đức vương")]) == o
# Thêm dấu câu ngay sau chữ máy đã sửa: dấu của máy còn nguyên, bỏ dấu đã duyệt thì về đúng như cũ
fx = page(S.format('nói với <span class="fx" data-o="Sàriputta" title="x">Sāriputta</span>'))
o = A.apply_page(fx, [entry("với Sāriputta", "với Sāriputta:")]); assert shown(o) == "nói với Sāriputta:" and 'data-o="Sàriputta"' in o and 'data-o=" "' in o
assert A.strip_marks(o) == fx and A.apply_page(o, [entry("với Sāriputta", "với Sāriputta:")]) == o
# Dấu câu dời qua ranh giới nhóm câu
two = page('<span class="s" data-b="1"><span class="sn">vui lòng?</span></span> <span class="s" data-b="2"><span class="sn">“Vì vậy</span></span>')
o = A.apply_page(two, [entry("lòng? “Vì", "lòng?” Vì")]); assert shown(o) == "vui lòng?” Vì vậy" and o.count('data-c="dn-0001"') == 2
# Không khớp thì dừng: chữ không có, lần thứ quá số, câu không có, hai chỗ chồng nhau
for e in ([entry("không có", "x")], [entry("chịt", "thịt", nth=3)], [entry("chịt", "thịt", seg="9.9")], [entry("chồng chịt", "đống thịt"), entry("chịt", "thịt", id="dn-0002")]):
    assert fails(A.apply_page, src, e), e

# Kho thật: ba con số khớp; bớt một dòng dữ liệu hay một dấu trên trang thì báo lỗi
files, info = R.build(ROOT); n = len(A.load_ledger(ROOT)); assert info["approved"] == n > 0
with tempfile.TemporaryDirectory() as d:
    d = pathlib.Path(d); led = d / "data/dpt/text-corrections"
    for s in {e["sutta"] for e in A.load_ledger(ROOT)} | {"report"}: shutil.copytree(ROOT / "dpt" / s, d / "dpt" / s)
    shutil.copytree(ROOT / "data/dpt/text-corrections", led); R.build(d)
    dn = led / "dn.jsonl"; keep = dn.read_text("utf-8"); dn.write_text("".join(keep.splitlines(True)[1:]), "utf-8"); assert fails(R.build, d)
    dn.write_text(keep + keep.splitlines(True)[0], "utf-8"); assert fails(A.load_ledger, d)   # mã trùng
    dn.write_text(keep, "utf-8"); f = d / "dpt/dn1/index.html"; f.write_text(A.MARK.sub(r"\1", f.read_text("utf-8"), count=1), "utf-8"); assert fails(R.build, d)
# Chữ để tô trong liên kết phải nằm trong chữ đã duyệt; câu dẫn "xem" phải có thật
segs = {}
for e in A.load_ledger(ROOT):
    assert R.highlight(e) in e["right"] and len(R.highlight(e)) >= 2, e["id"]
    for s in e.get("see", []):
        a, b = s.split(":")
        if a not in segs: segs[a] = set(re.findall(r'data-id="([^"]+)"', (ROOT / "dpt" / a / "index.html").read_text("utf-8")))
        assert b in segs[a], (e["id"], s)
# Mọi chữ Anh trên trang và trong mã đều có bản tiếng Hoa
zh = json.loads((ROOT / "assets/i18n/dpt-zh-hant.json").read_text("utf-8"))
def han(t): t = " ".join(html.unescape(t).split()); return t in zh["text"] or any(re.search(p, t) for p, _ in zh["patterns"])
main = files[ROOT / "dpt/report/index.html"].split("<main", 1)[1]
en = [re.sub(r"<[^>]+>", "", t) for t in re.findall(r'<span lang="en">(.*?)</span>', main)]
en += [t for t in re.findall(r'\["[^"]+",\s*"([^"]+)"\]', (ROOT / "assets/dpt-report.js").read_text("utf-8"))]
miss = sorted({t for t in en if not re.fullmatch(r"[\d,]+", t) and not han(t)}); assert not miss, miss
print(f"ĐẠT: áp chỗ đã duyệt và Trang Báo cáo ({n} chỗ)")
