# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
# Kiểm thử luat_ghep.py:  DPT_SRC=<dữ liệu> python3 tools/dpt/test_luat_ghep.py
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import luat_ghep as L

def hat(p, v, score=0.5):
    return dict(p=["x:1"], pali=" ".join(p), vi=" ".join(v), pali_parts=p, vi_parts=v, score=score, post=0.3)

ok = hat(["Kathaṁ cittaṁ sannisādetabbaṁ?"], ["Tâm cần phải an trú thế nào?"])
assert L.chac_theo_luat(ok) == "R-blk"
assert L.chac_theo_luat(hat(["Kathaṁ cittaṁ sannisādetabbaṁ?"], ["Tâm cần phải an trú thế nào."])) is None    # lệch dấu hỏi
assert L.chac_theo_luat(hat(["Evaṁ me sutaṁ"], ["Tôi nghe như vầy"])) is None                                # không kết thúc bằng dấu câu
two = hat(["Idha bhikkhave ekacco.", "So tattha vitakketi."], ["Ở đây, này các Tỷ-kheo, có người.", "Vị ấy tại đó nghĩ đến."])
assert L.chac_theo_luat(two) == "R-count"
multi = hat(["Idha bhikkhave ekacco puggalo."], ["Ở đây có người.", "Vị ấy nghĩ đến tầm xuất ly."])
assert L.chac_theo_luat(multi) is None                                                                         # nhiều câu Việt, một Pāli: không hạ cờ
assert L.manh_pali_ngan(dict(p=["x:1"], pali="ti.", vi=""))
assert not L.manh_pali_ngan(dict(p=["x:1"], pali="Tatra kho bhagavā bhikkhū āmantesi.", vi=""))
print("luat_ghep: ổn")
