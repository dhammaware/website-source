# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
# DhammaPāṭha — Nạp kinh trực tiếp từ nguồn (API / kho dữ liệu công khai của nguồn), không chép tay.
# Mỗi bài nạp về đều ghi lại đường dẫn nguồn đã dùng, để trang đọc dẫn ngược về đúng chỗ.
# Chạy: python3 dpt_fetch.py <thư mục dữ liệu> dn1 dn2 ... (hoặc "dn" để nạp cả bộ)
import json, os, sys, urllib.request

RAW = "https://raw.githubusercontent.com/suttacentral"
SOURCES = {
    # Pāli gốc chia đoạn (segment) — SuttaCentral bilara-data (Mahāsaṅgīti, phát triển từ bản Chaṭṭha Saṅgāyana)
    "pli":  RAW + "/bilara-data/published/root/pli/ms/sutta/{nik}/{uid}_root-pli-ms.json",
    "ref":  RAW + "/bilara-data/published/reference/pli/ms/sutta/{nik}/{uid}_reference.json",
    "html": RAW + "/bilara-data/published/html/pli/ms/sutta/{nik}/{uid}_html.json",
    # Bản Anh của Bhikkhu Sujato (CC0) — chỉ dùng làm cầu đối chiếu khi cần, không hiển thị thay bản Việt
    "en":   RAW + "/bilara-data/published/translation/en/sujato/sutta/{nik}/{uid}_translation-en-sujato.json",
    # Bản Việt HT Thích Minh Châu — SuttaCentral sc-data (bản dịch cũ, chia đoạn có mốc SC và PTS)
    "vi":   RAW + "/sc-data/main/html_text/vi/pli/sutta/{nik}/{uid}.html",
}
# Tên nguồn ghi trên trang: đi theo đúng kho đã lấy (đổi nguồn ở SOURCES thì đổi nhãn ở đây, trang tự ghi lại khi dựng)
LABEL = {
    "pli": {"vi": "SuttaCentral, bản Mahāsaṅgīti (gốc Chaṭṭha Saṅgāyana)", "en": "SuttaCentral, Mahāsaṅgīti edition (based on the Chaṭṭha Saṅgāyana)"},
    "vi":  {"vi": "SuttaCentral, bản dịch Hòa thượng Thích Minh Châu", "en": "SuttaCentral, translation by Ven. Thích Minh Châu"},
}
# Liên kết công khai đặt ở cuối mỗi trang đọc
PUBLIC = {
    "pli_page": "https://suttacentral.net/{uid}/pli/ms",
    "vi_page":  "https://suttacentral.net/{uid}/vi/minh_chau",
    "vi_api":   "https://suttacentral.net/api/suttas/{uid}/minh_chau?lang=vi",
    "pli_api":  "https://suttacentral.net/api/bilarasuttas/{uid}/sujato?lang=en",
}
# Luật tạng (Vinaya): Pāli lấy cùng nguồn; nguồn bản dịch Việt Sư sẽ bổ sung sau → để trống, máy bỏ qua.
VINAYA_VI = None

COUNT = {"dn": 34, "mn": 152}

def nik_of(uid):
    import re
    return re.match(r"[a-z]+", uid).group(0)

def get(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return r.read()

def fetch(uid, out):
    nik = nik_of(uid); got = {}
    for k, tpl in SOURCES.items():
        url = tpl.format(nik=nik, uid=uid)
        try:
            b = get(url)
        except Exception as e:
            got[k] = {"url": url, "error": str(e)}; continue
        p = os.path.join(out, k); os.makedirs(p, exist_ok=True)
        ext = "html" if k == "vi" else "json"
        open(os.path.join(p, f"{uid}.{ext}"), "wb").write(b)
        got[k] = {"url": url, "bytes": len(b)}
    got["public"] = {k: v.format(uid=uid) for k, v in PUBLIC.items()}
    got["label"] = LABEL
    return got

if __name__ == "__main__":
    out = sys.argv[1]; uids = []
    for a in sys.argv[2:]:
        uids += [f"{a}{i}" for i in range(1, COUNT[a] + 1)] if a in COUNT else [a]
    man_p = os.path.join(out, "sources.json")
    man = json.load(open(man_p)) if os.path.exists(man_p) else {}
    for u in uids:
        man[u] = fetch(u, out); print(u, {k: v.get("bytes", v.get("error")) for k, v in man[u].items() if k != "public"})
    json.dump(man, open(man_p, "w"), ensure_ascii=False, indent=1)
