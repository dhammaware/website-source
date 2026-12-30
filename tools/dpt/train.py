# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
# DhammaPāṭha — học từ vựng song ngữ Pāli ↔ Việt (IBM Model 1, hai chiều) cho từng người dịch. Không dùng AI.
# Mỗi người dịch có cách dùng chữ riêng (HT Minh Châu: "Tỷ-kheo"; Tỳ khưu Indacanda: "tỳ khưu"), nên học riêng:
#   lượt 1: các khối giữa hai mốc và các bài ngắn (học chung mọi người dịch, để phía Pāli đủ chữ);
#   lượt 2: ghép thử một phần bài của người dịch ấy, lấy các cặp máy chắc (≥ 0,9) học thêm.
# Chạy: DPT_SRC=<dữ liệu> python3 train.py <thư mục mô hình> [số bài lượt 2 mỗi người dịch, mặc định 250]
import collections, os, pickle, random, sys
import align as A
from load import index, translator

def slug(name):
    return {"Thích Minh Châu": "minh_chau", "Bhikkhu Indacanda": "indacanda"}.get(name, "khac")

def wrap(M):
    M["t_vp"] = collections.defaultdict(lambda: 1e-6, M["t_vp"]); M["t_pv"] = collections.defaultdict(lambda: 1e-6, M["t_pv"])
    return M

def save(M, f):
    d = dict(M); d["t_vp"] = dict(M["t_vp"]); d["t_pv"] = dict(M["t_pv"])
    pickle.dump(d, open(f, "wb"))

def load_model(d, who):
    return wrap(pickle.load(open(os.path.join(d, f"model-{who}.pkl"), "rb")))

def main():
    out = sys.argv[1]; k2 = int(sys.argv[2]) if len(sys.argv) > 2 else 250
    os.makedirs(out, exist_ok=True); random.seed(7)
    by = collections.defaultdict(list)
    for u in sorted(index()): by[slug(translator(u))].append(u)
    print({k: len(v) for k, v in by.items()}, flush=True)
    pv, LR = [], []
    for who, us in by.items():
        p, l = A.training_pairs(us); print(who, "lượt 1:", len(p), "cặp", flush=True)
        if len(p) > 6000:
            keep = sorted(random.sample(range(len(p)), 6000)); p = [p[i] for i in keep]; l = [l[i] for i in keep]
        pv += p; LR += l
    base = wrap(A.build_from_pairs(pv, LR))
    for who, us in by.items():
        short = sorted(us, key=lambda u: os.path.getsize(index()[u]["vi"]))
        sample = short[: k2 // 2] + random.sample(short[k2 // 2:], min(k2 - k2 // 2, max(0, len(short) - k2 // 2)))
        p2, l2 = [], []
        for u in sample:
            P, VS, res = A.align(base, u)
            for pi, vj, s, post, cut in res:
                if pi and vj and post >= 0.9 and not any(VS[j][2] for j in vj):
                    pt = [w for i in pi for w in A.ptoks(P[i][1])]; vt = [w for j in vj for w in A.vtoks(VS[j][1])]
                    if pt and vt:
                        p2.append((pt, vt)); l2.append((sum(len(P[i][1]) for i in pi), sum(len(VS[j][1]) for j in vj)))
        print(who, "lượt 2:", len(p2), "cặp chắc từ", len(sample), "bài", flush=True)
        own = [(a, b) for (a, b) in zip(pv, LR)]
        M = A.build_from_pairs([x for x, _ in own] + p2, [y for _, y in own] + l2)
        save(M, os.path.join(out, f"model-{who}.pkl"))
    print("xong", flush=True)

if __name__ == "__main__":
    main()
