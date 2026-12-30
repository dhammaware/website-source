# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
# DhammaPāṭha — luật bề mặt cho cờ "máy nghi ngờ ghép đoạn" (không AI, không sửa chỗ ghép).
# Máy ghép (align.py) cho mỗi hạt một điểm tin cậy; hạt dài, bài kệ, đoạn lược văn thường bị nghi chỉ vì điểm từ vựng thấp
# dù hình dạng hai bên khớp nhau. Luật ở đây chỉ HẠ cờ nghi khi hình dạng hai bên khớp (độ dài, dấu câu, câu hỏi, ngoặc kép)
# và điểm máy không quá thấp; không đổi chỗ ghép. Mỗi luật có tên để đếm và để Sư xem lại (xem de-xuat/dhammapatha-ghep-doan-tu-dien.md).
# Hạt: dict như do run_align.py ghi: pali_parts (các segment Pāli), vi_parts (các câu Việt), score, post.
import re
import align as A

END = re.compile(r'[.?!…:;]["”’)\]]*\s*$')
TI = re.compile(r'\s*(?:ti|ṁ ti|ṃ ti)\s*[.?!…]?["”’]*\s*$', re.I)
WORD = re.compile(r"[^\W\d_]+", re.U)
QUOTE = re.compile(r'[“”"‘’]')

def nw(s): return len(WORD.findall(s))

def ends_ok(s):
    s = s.strip()
    return bool(END.search(s)) or bool(TI.search(s))

def khop_dang(pali, vi):
    """Hai bên cùng kết thúc bằng dấu câu cuối, cùng có/không có câu hỏi, cùng có/không có lời nói trực tiếp."""
    if not (ends_ok(pali) and ends_ok(vi)): return False
    if ('?' in pali) != ('?' in vi): return False
    if bool(QUOTE.search(pali)) != bool(QUOTE.search(vi) or ':' in vi): return False
    return True

def ti_le(pali, vi):
    p, v = nw(pali), nw(vi)
    return (v / p) if p else 0.0

def la_ke(parts):
    return len(parts) >= 3 and sum(nw(x) for x in parts) / len(parts) <= 7

# ngưỡng (đo trên mẫu, xem phụ lục của đề xuất)
RB = (1.3, 3.3)        # tỉ lệ chữ Việt / chữ Pāli của cả hạt
RC = (0.8, 4.5)        # tỉ lệ từng cặp khi số câu hai bên bằng nhau
SCORE_MIN = 0.0        # điểm máy tối thiểu (ngưỡng thấp: chỉ loại hạt máy chấm hẳn là xấu)

def ten_khop(r):
    """Tên riêng viết theo Pāli trong câu Việt đều có mặt bên Pāli (so theo khoá từ gốc) và số đếm không lạc chỗ."""
    pn = {w for t in r['pali_parts'] for w in A.ptoks(t)}
    vn = A.names_vi(r['vi'])
    if vn - pn: return False
    nv, npl = set(A.NUM.findall(r['vi'])), set(A.NUM.findall(r['pali']))
    return not (nv - npl and not npl)

def chac_theo_luat(r):
    """Trả về tên luật nếu hạt r (đang bị nghi) khớp hình dạng, ngược lại None."""
    pp, vp = r['pali_parts'], r['vi_parts']
    if not pp or not vp: return None
    pali, vi = r['pali'], r['vi']
    if r['score'] < SCORE_MIN: return None
    if not khop_dang(pali, vi): return None
    if not ten_khop(r): return None
    t = ti_le(pali, vi)
    # R-count: số câu bằng nhau, mỗi cặp theo thứ tự đều khớp tỉ lệ và dấu hỏi
    if len(pp) == len(vp) and len(pp) > 1:
        if all(RC[0] <= ti_le(a, b) <= RC[1] and (('?' in a) == ('?' in b)) for a, b in zip(pp, vp)):
            return 'R-count'
    # R-blk: chỉ hạt 1:1 (một segment Pāli, một câu Việt) cùng dạng, tên riêng và số khớp, tỉ lệ độ dài thường gặp.
    # Hạt nhiều câu, bài kệ, lược văn KHÔNG hạ cờ: đọc tay mẫu cho thấy luật hình dạng không đủ chắc ở các hạt ấy.
    if len(pp) == 1 and len(vp) == 1 and RB[0] <= t <= RB[1]:
        return 'R-blk'
    return None

def manh_pali_ngan(r):
    """R-nov: hàng chỉ có mảnh Pāli ngắn (đuôi câu như `…ti.`, `Sāvatthinidānaṁ.`), không có câu Việt: không cần người xem."""
    return bool(r['p']) and not r['vi'] and nw(r['pali']) <= 3
