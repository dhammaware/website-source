# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
# DhammaPāṭha — ghép đoạn Pāli ↔ Việt cho nhiều bài cùng lúc (mỗi nhân CPU một bài). Không dùng AI.
# Mỗi bài ghi một tệp <ra>/<uid>.json; bài đã có tệp thì bỏ qua (chạy tiếp được khi bị ngắt).
# Chạy: DPT_SRC=<dữ liệu> python3 run_align.py <thư mục mô hình> <ra> <nhóm|uid,...>
#   nhóm: dn, mn, sn, an, kn, vinaya, all (mọi bài có bản Việt). Ví dụ: ... sn  hoặc  ... mn1,mn2
import json, os, re, sys, time
from multiprocessing import Pool
import align as A
from load import index, translator
from train import load_model, slug

KN = ("kp", "dhp", "ud", "iti", "snp", "vv", "pv", "thag", "thig", "tha-ap", "thi-ap", "bv", "cp", "ja", "mnd", "cnd", "ps", "ne", "pe", "mil")

def group(uid):
    if uid.startswith("pli-tv"): return "vinaya"
    m = re.match(r"[a-z]+(?:-ap)?", uid).group(0)
    return "kn" if m in KN else m

def pick(arg):
    us = sorted(index())
    if arg == "all": return us
    if arg in ("dn", "mn", "sn", "an", "kn", "vinaya"): return [u for u in us if group(u) == arg]
    return [u for u in arg.split(",") if u in index() or print("không có bản Việt:", u)]

_M = {}
def work(job):
    mdir, out, uid = job
    f = os.path.join(out, f"{uid}.json")
    if os.path.exists(f): return uid, "có sẵn", 0
    who = slug(translator(uid))
    if who not in _M: _M[who] = load_model(mdir, who if os.path.exists(os.path.join(mdir, f"model-{who}.pkl")) else "minh_chau")
    t = time.time()
    P, VS, res = A.align(_M[who], uid)
    rows = [{"p": [P[i][0] for i in pi], "pali": " ".join(P[i][1] for i in pi), "vi": " ".join(VS[j][1] for j in vj),
             "pali_parts": [P[i][1] for i in pi], "vi_parts": [VS[j][1] for j in vj], "vu": sorted({VS[j][0] for j in vj}),
             "score": round(s, 2), "post": round(post, 3), "cut": round(cut, 3)} for pi, vj, s, post, cut in res]
    json.dump(rows, open(f + ".tmp", "w", encoding="utf-8"), ensure_ascii=False); os.replace(f + ".tmp", f)
    low = sum(1 for r in rows if r["post"] < .6 and r["pali"] and r["vi"])
    return uid, f"{len(rows)} cặp, {low} chưa chắc", time.time() - t

if __name__ == "__main__":
    mdir, out, arg = sys.argv[1], sys.argv[2], sys.argv[3]
    os.makedirs(out, exist_ok=True)
    us = pick(arg)
    # bài lớn chạy trước để các nhân CPU xong gần cùng lúc
    us.sort(key=lambda u: -os.path.getsize(index()[u]["vi"]))
    n = int(os.environ.get("DPT_JOBS", os.cpu_count() or 1))
    t0 = time.time()
    with Pool(n) as p:
        for k, (u, msg, dt) in enumerate(p.imap_unordered(work, [(mdir, out, u) for u in us]), 1):
            print(f"[{k}/{len(us)}] {u}: {msg} ({dt:.0f} giây)", flush=True)
    print(f"xong {len(us)} bài trong {(time.time() - t0) / 60:.0f} phút", flush=True)
