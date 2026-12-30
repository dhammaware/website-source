# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
# DhammaPāṭha: tính token và chi phí AI đã dùng, còn cần để xem hết các hàng "cần xem" của mọi bộ (Sư giao 05/12/2026).
# Không gọi AI, không tốn tiền. Số liệu lấy từ số token thật ghi ở từng hàng trong các tệp cộng dồn.
# Chạy: python3 tools/dpt/ai_cost.py <kho website> <thư mục chứa tệp cộng dồn> [hàng Haiku mỗi ngày] [hàng thẩm tra mỗi ngày]
# Đầu ra: dpt-ai-cost.md
import json, math, os, sys

import ai_assist
import ai_claude

NAMES = {"dn": "Trường Bộ", "mn": "Trung Bộ", "sn": "Tương Ưng", "an": "Tăng Chi", "kn": "Tiểu Bộ"}

def load(path):
    return json.load(open(path, encoding="utf-8")) if os.path.exists(path) else []

def key(x):
    return (x["sutta"], x["row"])

def tokens(rows):
    return sum(r.get("tokens_in", 0) for r in rows), sum(r.get("tokens_out", 0) for r in rows)

def usd(rows, field):
    # Chỉ tính mô hình có trong bảng giá; Gemini gói miễn phí tính 0.
    total = 0.0
    for r in rows:
        m = next((p for p in ai_claude.PRICE if str(r.get(field, "")).startswith(p)), None)
        if m: total += ai_claude.cost(m, r.get("tokens_in", 0), r.get("tokens_out", 0))
    return total

def report(flagged, haiku, hydrogen, reviews, per_day, review_per_day, sample=0.1, slots=10, one_sided=0, duplicated=0):
    """flagged: tập (bài, hàng) cần xem; trả nội dung Markdown."""
    haiku = [x for x in haiku if x.get("valid")]
    hydrogen = [x for x in hydrogen if x.get("valid")]
    done = {key(x) for x in haiku + hydrogen}
    left = flagged - done
    out = ["# Token và chi phí AI: đã dùng, còn cần", "",
           "Số ước tính từ token thật của các hàng còn lưu, theo giá công bố. Chưa gồm lượt lỗi hoặc không hợp lệ của "
           "những lần trước, nên hoá đơn Anthropic có thể cao hơn.", "",
           "## Tiến độ theo bộ", "", "| Bộ | Hàng cần xem | AI đã xem | Còn lại |", "|---|---|---|---|"]
    for g, name in NAMES.items():
        a = {k for k in flagged if ai_assist.group(k[0]) == g}
        out.append(f"| {name} | {len(a):,} | {len(a & done):,} | {len(a - done):,} |")
    out.append(f"| **Cộng** | {len(flagged):,} | {len(flagged & done):,} | {len(left):,} |")

    out += ["", f"Không tính {one_sided:,} hàng chỉ có một bên (thiếu đoạn Pāli hoặc câu Việt): máy không hỏi AI. "
                f"Có {duplicated:,} hàng trùng số đoạn trong cùng bài: máy chỉ coi là một hàng, có thể bị sót."]
    out += ["", "## Đã dùng", "", "| Việc | Hàng | Token vào | Token ra | USD |", "|---|---|---|---|---|"]
    used = 0.0
    lines = [("Haiku đề nghị", haiku, "model"), ("Hydrogen đề nghị (miễn phí)", hydrogen, "model")]
    for m in sorted({str(r.get("reviewer", "?")) for r in reviews}):
        lines.append((f"Thẩm tra: {m}", [r for r in reviews if str(r.get("reviewer", "?")) == m], "reviewer"))
    for label, rows, field in lines:
        ti, to = tokens(rows); c = usd(rows, field); used += c
        out.append(f"| {label} | {len(rows):,} | {ti:,} | {to:,} | {c:.2f} |")
    out.append(f"| **Cộng** | | | | **{used:.2f}** |")

    out += ["", "## Còn cần để xong mọi bộ", ""]
    sonnet = [r for r in reviews if str(r.get("reviewer", "")).startswith("claude-sonnet")]
    if not haiku or not sonnet:
        out.append("Chưa đủ số liệu (cần ít nhất một hàng Haiku và một hàng Sonnet đã thẩm tra).")
        return "\n".join(out) + "\n"
    n_left = len(left)
    h_in, h_out = (t / len(haiku) for t in tokens(haiku))
    s_in, s_out = (t / len(sonnet) for t in tokens(sonnet))
    h_row, s_row = usd(haiku, "model") / len(haiku), usd(sonnet, "reviewer") / len(sonnet)
    # Số hàng phải thẩm tra: hàng nghi và mẫu 10% hàng còn lại, của cả phần đã đề nghị lẫn phần chưa.
    suggested = {}
    for x in haiku + hydrogen:
        suggested[key(x)] = suggested.get(key(x), False) or x.get("answer", {}).get("agrees_with_machine") is False
    rate = sum(suggested.values()) / len(suggested)
    reviewed = {key(r) for r in reviews}
    backlog = [bad for k, bad in suggested.items() if k not in reviewed]
    nghi = sum(backlog) + round(n_left * rate)
    mau = round((len(backlog) - sum(backlog) + n_left * (1 - rate)) * sample)
    h_days = math.ceil(n_left / per_day) if per_day else 0
    per_nghi = max(review_per_day - slots, 1)
    s_days = max(h_days, math.ceil(nghi / per_nghi))
    h_cost, s_cost = n_left * h_row, (nghi + mau) * s_row
    out += ["| Việc | Hàng | Token vào | Token ra | USD | Số ngày |", "|---|---|---|---|---|---|",
            f"| Haiku đề nghị | {n_left:,} | {round(n_left * h_in):,} | {round(n_left * h_out):,} | {h_cost:.2f} | {h_days} |",
            f"| Sonnet thẩm tra | {nghi + mau:,} | {round((nghi + mau) * s_in):,} | {round((nghi + mau) * s_out):,} | {s_cost:.2f} | {s_days} |",
            f"| **Cộng** | | | | **{h_cost + s_cost:.2f}** | **{s_days}** |", "",
            f"**Tổng cả công trình (đã dùng + còn cần): khoảng {used + h_cost + s_cost:.2f} USD.**", "",
            f"- Tỷ lệ hàng nghi: {rate:.0%}. Phải thẩm tra khoảng {nghi:,} hàng nghi và {mau:,} hàng mẫu.",
            f"- Trung bình mỗi hàng: Haiku {h_row:.4f} USD, Sonnet {s_row:.4f} USD.",
            f"- Nhịp tính: Haiku {per_day} hàng/ngày; Sonnet {review_per_day} hàng/ngày ({per_nghi} nghi, {slots} mẫu).",
            "- Chưa tính Hydrogen làm đỡ một phần (miễn phí), và việc tình nguyện viên, Sư duyệt."]
    return "\n".join(out) + "\n"

def main():
    web, src = sys.argv[1], sys.argv[2]
    per_day = int(sys.argv[3]) if len(sys.argv) > 3 else 300
    review_per_day = int(sys.argv[4]) if len(sys.argv) > 4 else 60
    rows = list(ai_assist.flagged(web, ai_assist.pages(web, "all")))
    askable = [key(r) for r in rows if r["segments"] and r["sentences"]]
    flagged = set(askable)
    text = report(flagged, load(f"{src}/dpt-ai-tich-luy-haiku.json"), load(f"{src}/dpt-ai-tich-luy.json"),
                  load("dpt-ai-tham-tra.json") or load(f"{src}/dpt-ai-tham-tra.json"), per_day, review_per_day,
                  one_sided=len(rows) - len(askable), duplicated=len(askable) - len(flagged))
    open("dpt-ai-cost.md", "w", encoding="utf-8").write(text)
    print(text)

if __name__ == "__main__":
    main()
