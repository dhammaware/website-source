# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
# DhammaPāṭha — "khoá" của một chữ Pāli cho máy ghép đoạn (Model 1): gom các dạng biến cách của cùng một từ về một khoá.
# Ba cách (chọn bằng biến môi trường DPT_KHOA):
#   5     : bỏ dấu, lấy 5 chữ cái đầu (cách cũ của thuật toán 2.0)
#   duoi  : bỏ đuôi biến cách/chia động từ theo danh sách đuôi tự soạn (không cần từ điển)
#   dpd   : tra bảng dạng→lemma dựng từ DPD (DPT_DPD_FORMS, xem dpd_dang.py), tra sandhi nhỏ, không có thì rút đuôi
#   hop   : hai khoá cho mỗi chữ (5 chữ cái đầu và từ gốc)
# MẶC ĐỊNH: 5. Đo 05/12/2026 (25 bài có mốc PTS, giấu mốc rồi xem máy tìm lại, 490 mốc): 5 chữ 86,2% đúng; dpd 85,4%; duoi 84,4%;
# hop 85,7%. Khoá từ gốc không làm máy ghép tốt hơn (dữ liệu thưa hơn, mất khả năng gom họ từ), nên chưa bật; mã giữ lại để đo tiếp.
import json, os, re, unicodedata, functools

def fold(s):
    s = s.replace("ṁ", "m").replace("ṃ", "m").replace("đ", "d").replace("Đ", "D")
    s = unicodedata.normalize("NFD", s)
    return "".join(c for c in s if unicodedata.category(c) != "Mn").lower()

# đuôi danh từ, tính từ, đại từ, động từ, bất biến từ thường gặp (ngữ pháp Pāli phổ thông, đã viết thành chữ thường, ṃ)
ENDINGS = sorted(set("""
assa ssa ena ehi ebhi ānaṃ āna esu ayo āyo ino inā ini ismiṃ asmiṃ amhi asmā amhā ato āya āyaṃ āni ānā
ānaṃ ūnaṃ īnaṃ inaṃ unaṃ ūhi īhi ūsu īsu ūni īni uno unā ussa umhi usmiṃ uyo avo ave aṃ ā āni
ati anti asi atha āmi āma ate ante ase ethe āmase ssati ssanti ssasi ssatha ssāmi ssāma issati issanti
eti enti esi etha emi ema eyya eyyuṃ eyyāsi eyyātha eyyāmi eyyāma eyyāti
iṃsu ittha issaṃ imhā uṃ itvā tvā tvāna tvāya ityā ya
anto antā antaṃ ato amāna amānā amānaṃ mānā māna mānaṃ
tabba tabbaṃ tabbo tabbā nīya nīyo nīyā nīyaṃ
ino inaṃ ī īnaṃ īhi īsu ū ūnaṃ
ita itaṃ ito itā ite ta taṃ to tā te tehi tesu tassa
o e a i u ṃ
""".split()), key=lambda e: (-len(e), e))
ENDINGS = [e for e in ENDINGS if e]
MIN_STEM = 3

def strip_duoi(w):
    for e in ENDINGS:
        if w.endswith(e) and len(w) - len(e) >= MIN_STEM:
            return w[: -len(e)]
    return w

# từ chức năng đi kèm (sandhi): "bhikkhavoti" = bhikkhavo + ti
ENCL = ("ti", "iti", "pi", "ca", "va", "eva", "hi", "pana", "nu", "kho", "yeva", "ceva", "cāti", "ñca")
def sandhi(w):
    """Các dạng đã tách từ chức năng đi kèm, theo thứ tự thử."""
    out = []
    for e in ENCL:
        if w.endswith(e) and len(w) > len(e) + 1:
            base = w[: -len(e)]
            out.append(base)
            if base.endswith("ñ"): out.append(base[:-1] + "ṃ")
            if base and base[-1] in "āīū": out.append(base[:-1] + {"ā": "a", "ī": "i", "ū": "u"}[base[-1]])
            if base.endswith("n"): out.append(base[:-1] + "ṃ")
    return out

FUNC = {"ti": "iti", "iti": "iti", "ca": "ca", "pi": "pi", "va": "eva", "eva": "eva", "kho": "kho", "hi": "hi", "pana": "pana", "nu": "nu"}

@functools.lru_cache(1)
def _bang():
    p = os.environ.get("DPT_DPD_FORMS")
    return json.load(open(p, encoding="utf-8")) if p and os.path.exists(p) else None

def mode():
    m = os.environ.get("DPT_KHOA")
    return m if m in ("5", "duoi", "dpd", "hop") else "5"

@functools.lru_cache(200000)
def khoa(w):
    """w: chữ Pāli chữ thường (hoặc chữ Pāli giữ nguyên trong bản Việt). Trả về khoá (chữ không dấu)."""
    w = w.lower().replace("ṁ", "ṃ")
    m = mode()
    if m == "5": return fold(w)[:5]
    if m == "hop": m = "dpd" if _bang() else "duoi"
    if w in FUNC: return fold(FUNC[w])
    if m == "dpd":
        T = _bang()
        if w in T: return fold(T[w])
        for b in sandhi(w):
            if b in T: return fold(T[b])
    s = w
    for b in sandhi(w)[:1] + [w]:
        s2 = strip_duoi(b)
        if len(s2) >= MIN_STEM: s = s2; break
    return fold(s)
