# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
# DhammaPāṭha — nhờ AI phân tích NGUYÊN NHÂN các hàng máy ghép lệch lớn (Sư giao 07/12/2026).
# Sư dặn: hàng máy đã rà mà độ dài khớp, Haiku đồng ý thì coi là chắc; hàng máy ngắt quá dài, chưa khớp thì giao AI
# tìm nguyên nhân lệch; có kết quả rồi thì đem huấn luyện, cập nhật thuật toán ghép (align.py).
# Công cụ này CHỈ ĐỌC các trang /dpt/<bài>/index.html và ghi tệp kết quả ở thư mục chạy; không sửa trang, không ghi vào kho.
# Chọn hàng: lấy "độ dài bình thường" (tỉ lệ số chữ Việt / số chữ Pāli) từ các hàng máy ghép chắc ("Chưa rà soát"),
# rồi chọn mẫu phân tầng (theo loại lỗi và theo bộ) trong các hàng cần xem mà lệch lớn:
#   far        : tỉ lệ ngoài 3 độ lệch chuẩn (robust)
#   long       : đoạn quá dài (Việt > 400 chữ hoặc Pāli > 250 chữ)
#   no_vi      : Pāli chưa có câu Việt tương ứng
#   no_pali    : câu Việt chưa có đoạn Pāli tương ứng
# AI trả về loại nguyên nhân (danh sách cố định, để đếm được), giải thích, bằng chứng và MỘT quy tắc cụ thể máy có thể học.
# Chạy: python3 tools/dpt/ai_diagnose.py <kho website> [số hàng, mặc định 60]
# Biến môi trường: DIAG_MODEL (mặc định claude-sonnet-5-5), DIAG_EFFORT (medium), DPT_AI_MAX_USD (mặc định 3), ANTHROPIC_API_KEY.
import collections, json, math, os, random, re, statistics, sys, time

import ai_claude
from ai_assist import ROW, TXT, flagged, group, pages

CAUSES = [
    "pali_abbreviated",        # Pāli rút gọn (…pe…, peyyāla), Việt viết đủ hoặc ngược lại
    "vi_omits_pali",           # bản Việt bỏ một phần Pāli
    "vi_adds_text",            # bản Việt thêm chữ không có trong Pāli (chú thích, giải thích)
    "verse_vs_prose",          # kệ (gāthā) và văn xuôi bị ghép lẫn
    "heading_or_title",        # tiêu đề, tên bài, số thứ tự chen vào
    "pali_over_split",         # máy cắt Pāli quá nhỏ
    "pali_under_split",        # máy gộp nhiều câu Pāli thành một đoạn quá dài
    "vi_over_split",           # máy cắt câu Việt quá nhỏ
    "vi_under_split",          # máy gộp nhiều câu Việt thành một đoạn quá dài
    "belongs_to_neighbour",    # câu thuộc hàng liền kề (lệch một hàng)
    "list_or_repetition",      # danh sách, công thức lặp lại nhiều lần
    "dialogue_boundary",       # ranh giới lời thoại, hô cách (bhikkhave, Tôn giả)
    "source_difference",       # hai bản dựa trên ấn bản hoặc cách đọc khác nhau
    "data_error",              # thiếu chữ, lỗi nạp nguồn
    "other",
]
SCHEMA = {
    "type": "object", "additionalProperties": False,
    "properties": {
        "primary_cause": {"type": "string", "enum": CAUSES},
        "other_causes": {"type": "array", "items": {"type": "string", "enum": CAUSES}},
        "machine_fault": {"type": "string", "enum": ["pali_segmentation", "vi_segmentation", "pairing", "length_model", "source_text", "none"]},
        "explanation": {"type": "string"},
        "evidence": {"type": "array", "items": {"type": "array", "items": {"type": "string"}}},
        "correct_pairing_possible": {"type": "boolean"},
        "suggested_rule": {"type": "string"},
        "confidence": {"type": "string", "enum": ["high", "medium", "low"]},
    },
    "required": ["primary_cause", "other_causes", "machine_fault", "explanation", "evidence",
                 "correct_pairing_possible", "suggested_rule", "confidence"],
}

PROMPT = """A machine matched a Pāli passage with its Vietnamese translation ({translator}) in blocks called rows.
This row was flagged as a LARGE mismatch (reason: {why}). Your job is to find out WHY it is wrong or unreliable,
so that the matching algorithm can be improved. Do NOT translate or correct the texts.

Machine status: {status}
Length: Pāli {pw} words, Vietnamese {vw} words (typical ratio Vietnamese/Pāli is about 1.96; this row: {ratio}).

Pāli segments (id: text):
{pali}

Vietnamese sentences (number: text):
{vi}

Context only — end of the previous row and start of the next row:
Previous row — Pāli: {pp}
Previous row — Vietnamese: {pv}
Next row — Pāli: {np}
Next row — Vietnamese: {nv}
Note: "…pe…" in Pāli marks an abbreviated repetition; the Vietnamese often writes the repeated passage out in full.

Return JSON: primary_cause (one of the fixed list), other_causes, machine_fault (which part of the machine is at fault),
explanation (Vietnamese, 2 to 4 sentences, concrete), evidence (pairs [pāli words, Vietnamese words] or short quotes),
correct_pairing_possible (can the right pairing be found from these texts alone), suggested_rule (ONE concrete rule in English that
a matching algorithm could apply or learn from this case, e.g. a feature, a threshold, a pattern), confidence."""

def band(web):
    """Trung vị và độ lệch chuẩn robust của log(số chữ Việt / số chữ Pāli) trên các hàng máy ghép chắc."""
    xs = []
    for uid in pages(web, "all"):
        h = open(f"{web}/dpt/{uid}/index.html", encoding="utf-8").read()
        for lab, pal, vi, st in ROW.findall(h):
            if not st.startswith("Chưa rà soát"): continue
            p, v = len(TXT(pal).split()), len(TXT(vi).split())
            if p >= 3 and v >= 3: xs.append(math.log((v + 1) / (p + 1)))
    mu = statistics.median(xs)
    return mu, statistics.median([abs(x - mu) for x in xs]) * 1.4826, len(xs)

def classify(row, mu, sd):
    pw = sum(len(t.split()) for _, t in row["segments"]); vw = sum(len(t.split()) for t in row["sentences"])
    st = row["status"]
    if st.startswith("Pāli chưa có câu Việt"): return "no_vi", pw, vw, None
    if st.startswith("Câu Việt chưa có đoạn Pāli"): return "no_pali", pw, vw, None
    z = (math.log((vw + 1) / (pw + 1)) - mu) / sd if pw and vw else 99.0
    if vw > 400 or pw > 250: return "long", pw, vw, z
    if abs(z) > 3: return "far", pw, vw, z
    return None, pw, vw, z

def pick(web, n, mu, sd):
    """Mẫu phân tầng: chia đều theo (loại lệch, bộ), xáo theo hạt cố định để chạy lại được."""
    buckets = collections.defaultdict(list)
    skip = set((os.environ.get("DIAG_SKIP") or "").split(","))  # bộ tạm ngưng, ví dụ "dn"
    for r in flagged(web, pages(web, "all")):
        if group(r["sutta"]) in skip: continue
        why, pw, vw, z = classify(r, mu, sd)
        if why: buckets[(why, group(r["sutta"]))].append({**r, "why": why, "pw": pw, "vw": vw, "z": z})
    rnd = random.Random("diagnose-2026-12-07")
    for b in buckets.values(): rnd.shuffle(b)
    keys = sorted(buckets); out = []
    while len(out) < n and any(buckets[k] for k in keys):
        for k in keys:
            if buckets[k] and len(out) < n: out.append(buckets[k].pop())
    pool = {k: len(v) for k, v in buckets.items()}
    return out, pool

def clip(s, n=9000): return s if len(s) <= n else s[:n] + " …[cắt bớt]"

def main():
    web = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 60
    model = os.environ.get("DIAG_MODEL") or "claude-sonnet-5-5"
    max_usd = float(os.environ.get("DPT_AI_MAX_USD") or 3)
    mu, sd, nb = band(web)
    print(f"Mức bình thường từ {nb} hàng chắc: tỉ lệ Việt/Pāli ≈ {math.exp(mu):.2f}, độ lệch chuẩn (log) {sd:.3f}", flush=True)
    rows, pool = pick(web, n, mu, sd)
    print(f"Chọn {len(rows)} hàng; số hàng có thể chọn theo (loại, bộ): " + ", ".join(f"{k[0]}/{k[1]}={v}" for k, v in sorted(pool.items())), flush=True)
    out, spent, stop = [], 0.0, None
    for r in rows:
        if spent >= max_usd:
            stop = f"Chi phí ước tính đã tới {spent:.2f} USD (mức chặn {max_usd:g} USD)."; break
        why = {"far": "length ratio far outside the normal range", "long": "paragraph far too long",
               "no_vi": "Pāli has no Vietnamese counterpart", "no_pali": "Vietnamese has no Pāli counterpart"}[r["why"]]
        prompt = PROMPT.format(translator=r["translator"], why=why, status=r["status"], pw=r["pw"], vw=r["vw"],
                               ratio=f"{(r['vw'] + 1) / (r['pw'] + 1):.2f}",
                               pali=clip("\n".join(f"{i}: {t}" for i, t in r["segments"])) or "(none)",
                               vi=clip("\n".join(f"{k + 1}: {t}" for k, t in enumerate(r["sentences"]))) or "(none)",
                               pp=r["prev"][0], pv=r["prev"][1], np=r["next"][0], nv=r["next"][1])
        try:
            m, ans, u = ai_claude.ask_claude(prompt, schema=SCHEMA, model=model, effort=os.environ.get("DIAG_EFFORT") or "medium")
        except SystemExit as e:
            stop = str(e); break
        except Exception as e:
            print(r["sutta"], r["row"], f"lỗi gọi AI: {e}", flush=True); continue
        usd = ai_claude.cost(model, u["in"], u["out"]); spent += usd
        out.append({"sutta": r["sutta"], "row": r["row"], "kind": r["why"], "status": r["status"], "pali_words": r["pw"],
                    "vi_words": r["vw"], "z": None if r["z"] is None else round(r["z"], 2), "model": m, "answer": ans,
                    "tokens_in": u["in"], "tokens_out": u["out"], "usd": round(usd, 4), "asked": time.strftime("%Y-%m-%d %H:%M")})
        print(r["sutta"], r["row"], r["why"], ans["primary_cause"], ans["machine_fault"], f"(token vào {u['in']}, ra {u['out']}, ~{usd:.4f} USD)", flush=True)
        time.sleep(1)
    json.dump(out, open("dpt-ai-diagnose.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    write_md(out, spent, stop, model, pool, mu, sd)

def write_md(out, spent, stop, model, pool, mu, sd):
    by = collections.Counter(x["answer"]["primary_cause"] for x in out)
    fault = collections.Counter(x["answer"]["machine_fault"] for x in out)
    ok = sum(1 for x in out if x["answer"]["correct_pairing_possible"])
    with open("dpt-ai-diagnose.md", "w", encoding="utf-8") as f:
        f.write(f"# AI phân tích nguyên nhân hàng lệch lớn\n\nMô hình: {model}. Đã phân tích {len(out)} hàng, ước tính {spent:.2f} USD. "
                f"Mức bình thường: Việt/Pāli ≈ {math.exp(mu):.2f} (độ lệch chuẩn log {sd:.3f}).\n")
        if stop: f.write(f"\nDừng: {stop}\n")
        f.write("\n## Nguyên nhân chính\n\n| Nguyên nhân | Số hàng |\n|---|---|\n")
        for k, v in by.most_common(): f.write(f"| {k} | {v} |\n")
        f.write("\n## Phần nào của máy gây lệch\n\n| Phần | Số hàng |\n|---|---|\n")
        for k, v in fault.most_common(): f.write(f"| {k} | {v} |\n")
        f.write(f"\nTìm được cách ghép đúng chỉ từ chính văn bản: {ok}/{len(out)} hàng.\n")
        f.write("\n## Số hàng có thể chọn (loại / bộ)\n\n" + ", ".join(f"{k[0]}/{k[1]}: {v}" for k, v in sorted(pool.items())) + "\n")
        f.write("\n## Quy tắc đề xuất (gộp theo nguyên nhân)\n")
        for cause, _ in by.most_common():
            f.write(f"\n### {cause}\n\n")
            for x in out:
                a = x["answer"]
                if a["primary_cause"] == cause:
                    f.write(f"- **{x['sutta'].upper()} {x['row']}** ({x['kind']}, {a['confidence']}): {a['suggested_rule']}\n")
        f.write("\n## Chi tiết từng hàng\n")
        for x in out:
            a = x["answer"]
            f.write(f"\n### {x['sutta'].upper()} {x['row']} — {a['primary_cause']} ({x['kind']}, Pāli {x['pali_words']} chữ, Việt {x['vi_words']} chữ)\n\n"
                    f"{a['explanation']}\n\nPhần máy gây lệch: {a['machine_fault']}. Cách ghép đúng tìm được: {'có' if a['correct_pairing_possible'] else 'không'}.\n")

if __name__ == "__main__":
    main()
