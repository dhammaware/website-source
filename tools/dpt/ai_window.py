# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
# DhammaPāṭha — thử cho AI ghép lại câu Việt với đoạn Pāli trên CỬA SỔ ba hàng (trước, này, sau),
# để sửa lỗi "câu thuộc hàng bên cạnh" (nguyên nhân hàng đầu theo phân tích 07/12/2026). Chỉ đọc: không sửa trang.
# Dùng: python3 tools/dpt/ai_window.py <kho website> [số hàng]   (biến: DIAG_SKIP, DIAG_MODEL, DPT_AI_MAX_USD)
import json, math, os, random, sys
import ai_claude
from ai_assist import ROW, TXT, pages, group
from ai_diagnose import band, classify, flagged

SCHEMA = {"type": "object", "properties": {
    "pairs": {"type": "array", "items": {"type": "object", "properties": {
        "p": {"type": "array", "items": {"type": "string"}}, "v": {"type": "array", "items": {"type": "integer"}},
        "reason": {"type": "string"}}, "required": ["p", "v", "reason"], "additionalProperties": False}},
    "changes_row_boundary": {"type": "boolean"}, "note": {"type": "string"}},
    "required": ["pairs", "changes_row_boundary", "note"], "additionalProperties": False}

PROMPT = """Below are three consecutive rows of a Pāli sutta and its Vietnamese translation ({translator}). A machine matched Vietnamese
sentences to Pāli segments row by row and the middle row (B) is suspicious. Decide which Vietnamese sentences render which Pāli segments
ACROSS the whole window: a sentence the machine put in row B may really render Pāli in row A or C, and the other way round.
Do NOT translate or rewrite. Every pair needs a short reason in Vietnamese citing concrete evidence (names, numbers, key terms, vocatives).
"…pe…" in Pāli marks an abbreviated repetition that the Vietnamese often writes out in full; treat that as a match.
Cover every segment id and every sentence number exactly once, in reading order; use [] when one side has no counterpart.

{block}
Return JSON: {{"pairs": [{{"p": [segment ids], "v": [sentence numbers], "reason": "..."}}], "changes_row_boundary": true/false, "note": "..."}}"""

def window(web, r):
    h = open(f"{web}/dpt/{r['sutta']}/index.html", encoding="utf-8").read()
    rows = ROW.findall(h); k = next(i for i, x in enumerate(rows) if x[0] == r["row"])
    import re
    segs, sents, parts, vn = {}, {}, [], 0
    for name, j in zip("ABC", (k - 1, k, k + 1)):
        if not 0 <= j < len(rows): continue
        lab, pal, vi, st = rows[j]
        sg = [(i, TXT(t)) for i, t in re.findall(r'<span class="sg" data-id="([^"]+)">(.*?)</span>', pal, re.S)]
        sn = [TXT(t) for t in re.findall(r'<span class="sn">(.*?)</span>', vi, re.S)]
        txt = f"== Row {name} ({lab}) ==\nPāli segments:\n" + "\n".join(f"{i}: {t}" for i, t in sg) + "\nVietnamese sentences:\n"
        for t in sn: vn += 1; sents[vn] = name; txt += f"{vn}: {t}\n"
        for i, _ in sg: segs[i] = name
        parts.append(txt)
    return "\n".join(parts), segs, sents

def main():
    web = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 30
    model = os.environ.get("DIAG_MODEL") or "claude-sonnet-5-5"; max_usd = float(os.environ.get("DPT_AI_MAX_USD") or 3)
    skip = set((os.environ.get("DIAG_SKIP") or "").split(","))
    mu, sd, _ = band(web); pool = []
    for r in flagged(web, pages(web, "all")):
        if group(r["sutta"]) in skip: continue
        if classify(r, mu, sd)[0]: pool.append(r)
    random.Random("window-2026-12-07").shuffle(pool)
    out, spent = [], 0.0
    for r in pool:
        if len(out) >= n or spent >= max_usd: break
        block, segs, sents = window(web, r)
        try:
            m, ans, u = ai_claude.ask_claude(PROMPT.format(translator=r["translator"], block=block), SCHEMA, model)
        except Exception as e:
            print(r["sutta"], r["row"], "lỗi", e, flush=True); continue
        usd = ai_claude.cost(model, u["in"], u["out"]); spent += usd
        gp = sorted(p for x in ans["pairs"] for p in x["p"]); gv = sorted(v for x in ans["pairs"] for v in x["v"])
        ok = gp == sorted(segs) and gv == sorted(sents)
        moved = sum(1 for x in ans["pairs"] for v in x["v"] for p in x["p"] if p in segs and v in sents and segs[p] != sents[v])
        out.append({"sutta": r["sutta"], "row": r["row"], "why": r["why"] if "why" in r else "", "valid": ok, "cross_row_links": moved,
                    "changes": ans["changes_row_boundary"], "note": ans["note"], "pairs": ans["pairs"], "usd": usd})
        print(r["sutta"], r["row"], "hợp lệ" if ok else "không phủ đủ", "liên kết qua hàng:", moved, f"~{usd:.4f} USD", flush=True)
    json.dump(out, open("dpt-ai-window.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    v = [x for x in out if x["valid"]]
    with open("dpt-ai-window.md", "w", encoding="utf-8") as f:
        f.write(f"# Thử AI ghép cửa sổ ba hàng\n\nHàng hỏi: {len(out)}, hợp lệ: {len(v)}, AI đề nghị đổi ranh giới hàng: {sum(x['changes'] for x in v)}, chi phí ước tính {spent:.2f} USD.\n\n")
        for x in out: f.write(f"- {x['sutta']} {x['row']}: {'hợp lệ' if x['valid'] else 'không phủ đủ'}; liên kết qua hàng {x['cross_row_links']}; {x['note']}\n")

if __name__ == "__main__": main()
