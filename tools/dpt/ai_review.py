# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
# DhammaPāṭha — Sonnet thẩm tra các đề nghị ghép câu (Sư giao 02/12/2026: "Dùng Haiku là chính. Sau đó Opus sẽ thẩm tra
# lại Hydrogen và Haiku và trình ta xem").
# Với mỗi hàng đã có đề nghị hợp lệ (của Gemini Hydrogen, Claude Haiku hoặc cả hai), Sonnet đọc lại chữ Pāli, chữ Việt và
# từng đề nghị (giấu tên mô hình, đánh số 1, 2), chấm từng đề nghị và nêu cách ghép đúng kèm bằng chứng.
# Người thẩm tra chỉ THẨM TRA; kết quả vẫn chờ Sư duyệt, không sửa trang.
# Chạy: python3 tools/dpt/ai_review.py <tệp cộng dồn đề nghị> [tệp thẩm tra cũ] [số hàng tối đa]
# Biến môi trường: ANTHROPIC_API_KEY, REVIEW_MODEL (mặc định claude-sonnet-5-5), DPT_AI_MAX_USD (mặc định 3).
# Đầu ra: dpt-ai-tham-tra.json (cộng dồn), dpt-ai-tham-tra.md (bảng trình Sư).
import re
import json, os, random, sys, time

import ai_claude

PAIR = ai_claude.SCHEMA["properties"]["pairs"]
SCHEMA = {
    "type": "object",
    "properties": {
        "candidates": {"type": "array", "items": {
            "type": "object",
            "properties": {
                "id": {"type": "string"},
                "verdict": {"type": "string", "enum": ["đúng", "đúng một phần", "sai"]},
                "problems": {"type": "string"},
            },
            "required": ["id", "verdict", "problems"],
            "additionalProperties": False,
        }},
        "best": {"type": "string"},
        "pairs": PAIR,
        "confidence": {"type": "string", "enum": ["cao", "vừa", "thấp"]},
        "note": {"type": "string"},
    },
    "required": ["candidates", "best", "pairs", "confidence", "note"],
    "additionalProperties": False,
}

PROMPT = """You are the senior reviewer for a sentence-alignment project: a Pāli passage and its Vietnamese translation ({translator}).
Rules: do NOT translate, correct or rewrite either text. Judge only which Vietnamese sentences correspond to which Pāli segments.
Two (or one) machine proposals follow. Check each against the texts. A proposal is "đúng" only if every pair is right and its
evidence really supports it; "đúng một phần" if some pairs are right; "sai" otherwise. Explain problems in Vietnamese, concretely
(which segment or sentence, which word shows it). Then give the alignment you judge correct, with a reason and concrete evidence
(Pāli word ↔ Vietnamese word) for every pair, covering every segment id and every sentence number exactly once, in reading order.
"best" is the id of the better proposal, or "none" if neither is right. Say how confident you are.
"…pe…" in Pāli marks an abbreviated repetition; the Vietnamese often writes it out in full. Treat that as a match.

Pāli segments (id: text):
{pali}

Vietnamese sentences (number: text):
{vi}

{cands}

Return JSON only."""

def cand_text(k, x):
    lines = [f"Proposal {k}:"]
    for pr in x["answer"].get("pairs", []):
        ev = "; ".join(f"{e[0]} ↔ {e[1]}" for e in pr.get("evidence", []) if isinstance(e, list) and len(e) == 2)
        lines.append(f"- Pāli {', '.join(pr.get('p', [])) or '—'} ↔ Vietnamese {', '.join(map(str, pr.get('v', []))) or '—'}. "
                     f"Reason: {pr.get('reason', '')}. Evidence: {ev or 'none'}.")
    if x["answer"].get("note"): lines.append(f"Note: {x['answer']['note']}")
    return "\n".join(lines)

def fam(m):
    m = str(m)
    return "Hydrogen" if "hydrogen" in m else "Haiku" if "haiku" in m else m

def split_slots(todo, why, limit):
    # Sư đồng ý 05/12/2026: mỗi lần 60 hàng gồm 10 hàng mẫu và 50 hàng nghi (1/6 số chỗ cho mẫu), để mẫu luôn được chạy.
    # Mẫu đứng trước phòng khi dừng vì mức chặn chi phí. Bên nào thiếu hàng thì bên kia lấp chỗ.
    slots = int(os.environ.get("REVIEW_SAMPLE_SLOTS") or limit // 6)
    mau = [kv for kv in todo if why[kv[0]] == "mau"]
    nghi = [kv for kv in todo if why[kv[0]] == "nghi"]
    first = mau[:slots]
    return first + nghi + mau[len(first):]

def main():
    src = json.load(open(sys.argv[1], encoding="utf-8"))
    old = json.load(open(sys.argv[2], encoding="utf-8")) if len(sys.argv) > 2 and os.path.exists(sys.argv[2]) else []
    limit = int(sys.argv[3]) if len(sys.argv) > 3 else 30
    model = os.environ.get("REVIEW_MODEL") or "claude-sonnet-5-5"
    max_usd = float(os.environ.get("DPT_AI_MAX_USD") or 3)
    rows = {}
    for x in src:
        if x.get("valid"): rows.setdefault((x["sutta"], x["row"]), {})[fam(x["model"])] = x   # mỗi mô hình giữ bản mới nhất
    # Mỗi mô hình thẩm tra có danh sách "đã làm" riêng, để Sonnet thẩm tra lại đúng các hàng Opus đã xem (so hai bên).
    done = {(r["sutta"], r["row"], tuple(sorted(r["models"]))) for r in old if r.get("reviewer", model).startswith(model)}
    todo = [(k, v) for k, v in rows.items() if (k[0], k[1], tuple(sorted(v))) not in done]
    # Chọn hàng cần thẩm tra (Sư quyết 04/12/2026: Haiku làm hết, chỉ hàng nghi sai hoặc đúng một phần mới giao Sonnet).
    # REVIEW_SELECT=nghi: hàng mà chính đề nghị báo "máy ghép chưa đúng" (agrees_with_machine = false), CỘNG một mẫu ngẫu nhiên
    # REVIEW_SAMPLE (mặc định 0,1) trong số hàng còn lại, để đo xem hàng bị bỏ qua có lọt lỗi không. Không đặt thì thẩm tra mọi hàng.
    why = {}
    if os.environ.get("REVIEW_SELECT") == "nghi":
        sample = float(os.environ.get("REVIEW_SAMPLE") or 0.1)
        keep = []
        for k, v in todo:
            if any(x["answer"].get("agrees_with_machine") is False for x in v.values()): why[k] = "nghi"
            elif random.Random(f"mau{k[0]}{k[1]}").random() < sample: why[k] = "mau"
            else: continue
            keep.append((k, v))
        todo = keep
    # Ưu tiên hàng nghi, rồi hàng có đủ hai đề nghị (so được hai mô hình), rồi theo thứ tự đọc.
    todo.sort(key=lambda kv: (why.get(kv[0]) != "nghi", -len(kv[1]), kv[0]))
    if why: todo = split_slots(todo, why, limit)
    out, spent, stop = [], 0.0, None
    for (sutta, row), byfam in todo:
        if len(out) >= limit: break
        if spent >= max_usd:
            stop = f"Chi phí ước tính đã tới {spent:.2f} USD (mức chặn {max_usd:g} USD)."; break
        names = sorted(byfam); random.Random(f"{sutta}{row}").shuffle(names)   # giấu tên, thứ tự cố định theo hàng
        base = byfam[names[0]]
        prompt = PROMPT.format(translator=base["translator"],
                               pali="\n".join(f"{i}: {t}" for i, t in base["segments"]),
                               vi="\n".join(f"{k+1}: {t}" for k, t in enumerate(base["sentences"])),
                               cands="\n\n".join(cand_text(k, byfam[n]) for k, n in enumerate(names, 1)))
        try:
            m, ans, u = ai_claude.ask_claude(prompt, schema=SCHEMA, model=model, effort=os.environ.get("REVIEW_EFFORT") or "medium")
        except SystemExit as e:
            stop = str(e); break
        except Exception as e:
            print(sutta, row, f"lỗi gọi mô hình thẩm tra: {e}", flush=True); continue
        usd = ai_claude.cost(model, u["in"], u["out"]); spent += usd
        idmap = {str(k): n for k, n in enumerate(names, 1)}
        # Mô hình có khi trả "Proposal 1" thay cho "1": chỉ lấy chữ số.
        pid = lambda x: (re.search(r"\d+", str(x)) or [str(x)])[0]
        verdicts = {idmap.get(pid(c["id"]), c["id"]): {"verdict": c["verdict"], "problems": c["problems"]} for c in ans["candidates"]}
        out.append({"sutta": sutta, "row": row, "models": names, "reviewer": m, "asked": time.strftime("%Y-%m-%d %H:%M"),
                    "verdicts": verdicts, "best": idmap.get(pid(ans["best"]), "không bản nào"), "pairs": ans["pairs"],
                    "confidence": ans["confidence"], "note": ans["note"], "selected": why.get((sutta, row), "tat-ca"), "segments": base["segments"],
                    "sentences": base["sentences"], "tokens_in": u["in"], "tokens_out": u["out"], "review": "chờ duyệt"})
        print(sutta, row, {n: v["verdict"] for n, v in verdicts.items()}, f"tốt hơn: {out[-1]['best']}",
              f"(token vào {u['in']}, ra {u['out']}, ~{usd:.4f} USD)", flush=True)
        time.sleep(1)
    allr = old + out
    json.dump(allr, open("dpt-ai-tham-tra.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    write_md(out, allr, model, spent, stop, len(todo))

def write_md(out, allr, model, spent, stop, pending):
    tally = {}
    for r in allr:
        for n, v in r["verdicts"].items():
            t = tally.setdefault(n, {"đúng": 0, "đúng một phần": 0, "sai": 0})
            t[v["verdict"]] = t.get(v["verdict"], 0) + 1
    with open("dpt-ai-tham-tra.md", "w", encoding="utf-8") as f:
        f.write(f"# Thẩm tra đề nghị ghép câu — trình Sư duyệt\n\nNgười thẩm tra: {model}. Lần này: {len(out)} hàng, "
                f"chi phí ước tính {spent:.4f} USD. Còn chờ thẩm tra: {max(pending - len(out), 0)} hàng.\n\n")
        f.write(f"Lần này gồm {sum(r['selected'] == 'mau' for r in out)} hàng mẫu và "
                f"{sum(r['selected'] == 'nghi' for r in out)} hàng nghi.\n\n")
        if stop: f.write(f"Máy dừng sớm: {stop}\n\n")
        f.write("## Bảng so mô hình (cộng dồn mọi lần thẩm tra)\n\n| Mô hình | Đúng | Đúng một phần | Sai |\n|---|---|---|---|\n")
        for n, t in sorted(tally.items()):
            f.write(f"| {n} | {t['đúng']} | {t['đúng một phần']} | {t['sai']} |\n")
        f.write("\n## Từng hàng lần này\n\n")
        for k, r in enumerate(out, 1):
            f.write(f"### {k}. {r['sutta'].upper()} {r['row']} — tốt hơn: {r['best']} (người thẩm tra chắc: {r['confidence']})\n\n")
            for n, v in r["verdicts"].items():
                f.write(f"- **{n}**: {v['verdict']}. {v['problems']}\n")
            f.write("\n**Cách ghép người thẩm tra đề nghị:**\n\n")
            for pr in r["pairs"]:
                ev = "; ".join(f"{e[0]} ↔ {e[1]}" for e in pr.get("evidence", []) if isinstance(e, list) and len(e) == 2)
                f.write(f"- Pāli {', '.join(pr.get('p', [])) or '—'} ↔ Việt {', '.join(map(str, pr.get('v', []))) or '—'}. "
                        f"Lý do: {pr.get('reason', '')}. Bằng chứng: {ev or 'không có'}.\n")
            if r["note"]: f.write(f"\nGhi chú: {r['note']}\n")
            f.write("\nSư duyệt: ☐ Theo bản thẩm tra ☐ Theo Hydrogen ☐ Theo Haiku ☐ Không bản nào\n\n")
    print("Đã ghi dpt-ai-tham-tra.md và dpt-ai-tham-tra.json (chưa áp dụng vào trang).")

if __name__ == "__main__":
    main()
