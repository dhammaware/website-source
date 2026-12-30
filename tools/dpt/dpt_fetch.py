# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
# DhammaPāṭha — Nạp kinh trực tiếp từ kho dữ liệu công khai của nguồn (không chép tay), cho mọi bộ có bản Việt:
# Kinh tạng (DN, MN, SN, AN, KN); Luật tạng và Vi Diệu Pháp không thuộc DhammaPāṭha. Máy tự dò danh sách bài.
#   Pāli:  SuttaCentral bilara-data (bản Mahāsaṅgīti, gốc Chaṭṭha Saṅgāyana) — root, reference, html
#   Việt:  SuttaCentral sc-data (html_text/vi) — bản dịch HT Thích Minh Châu (DN, MN, SN, AN, một phần KN) và
#          Tỳ khưu Indacanda (phần lớn KN) — DhammaPāṭha chỉ dùng bản HT Minh Châu (Sư chốt 30/11/2026, 06:59; lọc ở load.py). Bản của Tỳ khưu Indacanda là bản của Tam Tạng Song Ngữ Pāli–Việt
#          (tamtangpaliviet.net); SuttaCentral ghi rõ đã được người dịch cho phép đăng.
# Mỗi bài ghi lại vào sources.json: kho và đường dẫn đã lấy, người dịch, nhãn nguồn và trang công khai, để trang đọc
# tự viết dòng nguồn ("lấy ở đâu thì nêu nguồn ở đấy một cách tự động", Sư dặn 25/11/2026).
# Chạy: python3 dpt_fetch.py <thư mục dữ liệu>     (lấy bằng git sparse-checkout, chạy lại thì chỉ kéo phần mới)
import json, os, subprocess, sys

REPOS = {
    "bilara-data": ("https://github.com/suttacentral/bilara-data", "published",
                    ["root/pli/ms", "reference/pli/ms", "html/pli/ms", "root/misc/site/name"]),
    "sc-data": ("https://github.com/suttacentral/sc-data", "main",
                ["html_text/vi/pli", "structure", "additional-info"]),
}
RAW = "https://raw.githubusercontent.com/suttacentral"
TRANSLATORS = {   # tên trong tệp nguồn → (mã SuttaCentral, tên hiển thị Việt / Anh, nhãn nguồn Việt / Anh)
    "Thích Minh Châu": ("minh_chau", "bản dịch Hòa thượng Thích Minh Châu", "translation by Ven. Thích Minh Châu",
                        "SuttaCentral, bản dịch Hòa thượng Thích Minh Châu", "SuttaCentral, translation by Ven. Thích Minh Châu"),
    "Bhikkhu Indacanda": ("indacanda", "bản dịch Tỳ khưu Indacanda", "translation by Bhikkhu Indacanda",
                          "bản dịch Tỳ khưu Indacanda, Tam Tạng Song Ngữ Pāli–Việt (tamtangpaliviet.net); máy lấy từ SuttaCentral",
                          "translation by Bhikkhu Indacanda, Pāli–Vietnamese Bilingual Tipiṭaka (tamtangpaliviet.net); fetched from SuttaCentral"),
}
LABEL_PLI = {"vi": "SuttaCentral, bản Mahāsaṅgīti (gốc Chaṭṭha Saṅgāyana)", "en": "SuttaCentral, Mahāsaṅgīti edition (based on the Chaṭṭha Saṅgāyana)"}

def git(*a, cwd=None):
    subprocess.run(["git", *a], cwd=cwd, check=True, env=dict(os.environ, GIT_LFS_SKIP_SMUDGE="1"))

def sync(out):
    for name, (url, br, paths) in REPOS.items():
        d = os.path.join(out, name)
        if not os.path.exists(os.path.join(d, ".git")):
            git("clone", "--depth", "1", "--filter=blob:none", "--sparse", "-b", br, url, d)
        else:
            git("fetch", "--depth", "1", "origin", br, cwd=d); git("reset", "--hard", f"origin/{br}", cwd=d)
        git("sparse-checkout", "set", *paths, cwd=d)
        rev = subprocess.run(["git", "rev-parse", "HEAD"], cwd=d, capture_output=True, text=True).stdout.strip()
        yield name, rev

def manifest(out, revs):
    os.environ["DPT_SRC"] = out
    sys.path.insert(0, os.path.dirname(__file__))
    from load import index, translator
    man = {}
    for uid, p in sorted(index().items()):
        who = translator(uid); t = TRANSLATORS.get(who)
        if not t: print("bỏ qua (chưa biết người dịch):", uid, who); continue
        slug, tv, te, lv, le = t
        rel = lambda f, repo: os.path.relpath(f, os.path.join(out, repo))
        man[uid] = {
            "translator": who, "translator_vi": tv, "translator_en": te,
            "files": {"pli": f"{RAW}/bilara-data/{revs['bilara-data']}/{rel(p['pli'], 'bilara-data')}",
                      "vi": f"{RAW}/sc-data/{revs['sc-data']}/{rel(p['vi'], 'sc-data')}"},
            "label": {"pli": LABEL_PLI, "vi": {"vi": lv, "en": le}},
            "public": {"pli_page": f"https://suttacentral.net/{uid}/pli/ms", "vi_page": f"https://suttacentral.net/{uid}/vi/{slug}",
                       "vi_api": f"https://suttacentral.net/api/suttas/{uid}/{slug}?lang=vi"},
        }
        if slug == "indacanda": man[uid]["public"]["translator_site"] = "https://tamtangpaliviet.net/"
    return man

if __name__ == "__main__":
    out = os.path.abspath(sys.argv[1]); os.makedirs(out, exist_ok=True)
    revs = dict(sync(out))
    man = manifest(out, revs)
    json.dump(man, open(os.path.join(out, "sources.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(len(man), "bài; phiên bản nguồn:", revs)
