# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
# DhammaPāṭha — Nhờ AI xem các hàng máy đánh dấu "cần xem" và lập DANH SÁCH ĐỀ NGHỊ chờ duyệt.
# Nguyên tắc (Sư duyệt 16/11 và 25/11/2026, 11:36):
#  - AI chỉ ĐỀ NGHỊ; không sửa trang. Mỗi đề nghị phải giải thích vì sao ngắt câu như vậy và nêu bằng chứng
#    (chữ Pāli ↔ chữ Việt tương ứng, tên riêng, số, dấu câu). Đề nghị nào thiếu lý do hoặc bằng chứng thì bị loại.
#  - Danh sách đề nghị chờ người duyệt; chỉ đề nghị đã duyệt mới được áp vào trang.
#  - Một tài khoản, gói miễn phí, theo lô nhỏ; không luân phiên tài khoản. Khoá API chỉ nằm trong biến môi trường
#    (GitHub Secrets khi chạy trên GitHub), không bao giờ vào kho.
# Đầu vào: chính các trang /dpt/dnN/index.html (mỗi segment Pāli mang data-id, mỗi câu Việt là một span .sn).
# Đầu ra: dpt-ai-de-nghi.json và dpt-ai-de-nghi.md (thư mục chạy), KHÔNG ghi vào kho.
# Chạy: python3 tools/dpt/ai_assist.py <kho website> <gemini|deepseek|openai> [số hàng tối đa] [từ bài] [đến bài]
import html, json, os, re, sys, time, urllib.error, urllib.request

PROVIDERS = {
    "gemini":   ("GEMINI_API_KEY",   "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}", None),   # mô hình tự dò (xem gemini_model)
    "deepseek": ("DEEPSEEK_API_KEY", "https://api.deepseek.com/chat/completions", "deepseek-chat"),
    "openai":   ("OPENAI_API_KEY",   "https://api.openai.com/v1/chat/completions", "gpt-4o-mini"),
}

PROMPT = """You check how a Pāli sutta passage was matched, sentence by sentence, with its Vietnamese translation by Ven. Thích Minh Châu.
Rules: do NOT translate, correct or rewrite either text. Only decide which Vietnamese sentences correspond to which Pāli segments.
Every pair you give must come with a short reason in Vietnamese and concrete evidence: Pāli words and the Vietnamese words that render them
(names, numbers, key terms such as bhikkhave ↔ "Tỷ-kheo", vocatives, questions, quoted speech). If you cannot give evidence, say so with "evidence": [].

Pāli segments (id: text):
{pali}

Vietnamese sentences (number: text):
{vi}

Context only (do NOT include in your answer) — end of the previous row and start of the next row, so you can tell whether a sentence
really belongs to a neighbouring row. If a Vietnamese sentence here renders Pāli that is outside this row, or Pāli here is rendered by a
neighbouring row, say so in "note" and leave that side as [].
Previous row — Pāli: {pp}
Previous row — Vietnamese: {pv}
Next row — Pāli: {np}
Next row — Vietnamese: {nv}
Note: "…pe…" in Pāli marks an abbreviated repetition; the Vietnamese often writes the repeated passage out in full. Treat that as a match.

Return JSON only, in this form:
{{"pairs": [{{"p": ["segment id", ...], "v": [sentence number, ...], "reason": "...", "evidence": [["pāli word", "chữ Việt"], ...]}}],
  "agrees_with_machine": true or false,
  "note": "anything a human reviewer should know (Vietnamese)"}}
Cover every segment id and every sentence number exactly once, in reading order; use [] when one side has no counterpart."""

ROW = re.compile(r'<p class="para pali" lang="pi"><span class="n">([^<]*)</span>(.*?)</p>\n'
                 r'<p class="para" lang="vi"><span class="n">[^<]*</span>(.*?)</p>\n'
                 r'<p class="para"><span class="ph">([^<]*)</span></p>', re.S)
TXT = lambda s: html.unescape(re.sub(r"<[^>]+>", "", s)).strip()

def flagged(web, a, b):
    for n in range(a, b + 1):
        h = open(f"{web}/dpt/dn{n}/index.html", encoding="utf-8").read()
        rows = ROW.findall(h)
        for k, (lab, pal, vi, st) in enumerate(rows):
            if "cần xem" not in st: continue
            ctx = lambda j: (TXT(rows[j][1])[-400:], TXT(rows[j][2])[-400:]) if 0 <= j < len(rows) else ("", "")
            segs = [(i, TXT(t)) for i, t in re.findall(r'<span class="sg" data-id="([^"]+)">(.*?)</span>', pal, re.S)]
            sents = [TXT(t) for t in re.findall(r'<span class="sn">(.*?)</span>', vi, re.S)]
            yield {"sutta": f"dn{n}", "row": lab, "status": st, "segments": segs, "sentences": sents,
                   "prev": ctx(k - 1), "next": (TXT(rows[k+1][1])[:400], TXT(rows[k+1][2])[:400]) if k + 1 < len(rows) else ("", "")}

_GM = None; _CANDS = None
def gemini_candidates(key):
    """Google đổi tên mô hình thường xuyên (gemini-2.0-flash đã bị gỡ, trả 404). Dò danh sách mô hình của chính khoá này:
    bản Pro mới nhất trước, rồi Flash, rồi Flash-Lite (nhẹ, thường có hạn mức miễn phí rộng hơn). GEMINI_MODEL để chọn tay."""
    global _CANDS
    if _CANDS is not None: return _CANDS
    if os.environ.get("GEMINI_MODEL"):
        _CANDS = [os.environ["GEMINI_MODEL"]]; return _CANDS
    pro, full, lite, tok = [], [], [], ""
    while True:
        u = f"https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key={key}" + (f"&pageToken={tok}" if tok else "")
        d = json.load(urllib.request.urlopen(u, timeout=60))
        for m in d.get("models", []):
            n = m["name"].split("/")[-1]
            if "generateContent" in m.get("supportedGenerationMethods", []) and re.search(r"flash|pro", n) \
               and not re.search(r"tts|image|audio|live|thinking|exp|preview|embed|banana|latest|vision|computer", n):
                (lite if "lite" in n else pro if "pro" in n else full).append(n)
        tok = d.get("nextPageToken")
        if not tok: break
    ver = lambda n: [int(x) for x in re.findall(r"\d+", n)] or [0]
    # Pro trước (hiểu văn bản sâu nhất, hợp việc đối chiếu Pāli–Việt), rồi Flash, rồi Flash-Lite; hết hạn mức thì tự chuyển.
    _CANDS = sorted(pro, key=ver, reverse=True)[:2] + sorted(full, key=ver, reverse=True)[:2] + sorted(lite, key=ver, reverse=True)[:2]
    if not _CANDS:
        raise SystemExit("Khoá Gemini không thấy mô hình Flash nào dùng được.")
    print("Các mô hình Gemini sẽ thử theo thứ tự:", ", ".join(_CANDS), flush=True)
    return _CANDS

class NoQuota(Exception): pass

def _post(url, body, headers, timeout=180):
    """Gửi một lượt; 503/500 (máy chủ quá tải) và 429 tạm thời: chờ rồi thử lại, tối đa 4 lần.
    429 do hết hạn mức của mô hình (limit 0, theo ngày): báo NoQuota để đổi mô hình."""
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, json.dumps(body).encode(), headers)
            return json.load(urllib.request.urlopen(req, timeout=timeout))
        except urllib.error.HTTPError as e:
            msg = e.read().decode("utf-8", "replace")[:600]
            if e.code == 429 and re.search(r"limit: 0|PerDay|per day|free_tier", msg, re.I):
                raise NoQuota(msg)
            if e.code in (429, 500, 503) and attempt < 3:
                wait = int(e.headers.get("Retry-After") or 0) or 20 * (attempt + 1)
                print(f"  HTTP {e.code}, chờ {wait} giây rồi thử lại", flush=True); time.sleep(wait); continue
            e.msg = f"{e.reason} — {msg}"; raise
        except (TimeoutError, urllib.error.URLError) as e:
            if attempt < 3:
                print(f"  {e}, thử lại", flush=True); time.sleep(15); continue
            raise

def ask(provider, prompt):
    global _GM
    env, url, model = PROVIDERS[provider]
    key = os.environ.get(env)
    if not key:
        raise SystemExit(f"Thiếu khoá {env} trong biến môi trường.")
    if provider == "gemini":
        cands = gemini_candidates(key)
        if _GM is None: _GM = cands[0]
        body = {"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"responseMimeType": "application/json"}}
        while True:
            try:
                out = _post(url.format(model=_GM, key=key), body, {"Content-Type": "application/json"})
                break
            except NoQuota as e:
                k = cands.index(_GM) + 1 if _GM in cands else len(cands)
                if k >= len(cands):
                    raise SystemExit(f"Hết hạn mức miễn phí ở mọi mô hình Gemini đã thử. Chi tiết: {e}")
                print(f"  {_GM} không còn hạn mức miễn phí, chuyển sang {cands[k]}", flush=True); _GM = cands[k]
        model = _GM
        text = out["candidates"][0]["content"]["parts"][0]["text"]
    else:
        body = {"model": model, "temperature": 0, "response_format": {"type": "json_object"},
                "messages": [{"role": "user", "content": prompt}]}
        out = _post(url, body, {"Content-Type": "application/json", "Authorization": f"Bearer {key}"})
        text = out["choices"][0]["message"]["content"]
    text = text.strip().removeprefix("```json").removesuffix("```").strip()
    ans = json.loads(text)
    if isinstance(ans, list):   # có lúc AI trả thẳng danh sách cặp
        ans = {"pairs": ans}
    return model, ans

def check(ans, row):
    """Đề nghị chỉ hợp lệ khi phủ đủ mọi segment và mọi câu đúng một lần, và mỗi cặp có lý do + bằng chứng."""
    ids = [i for i, _ in row["segments"]]; nv = len(row["sentences"])
    got_p = [p for pr in ans.get("pairs", []) for p in pr.get("p", [])]
    got_v = [v for pr in ans.get("pairs", []) for v in pr.get("v", [])]
    probs = []
    if sorted(got_p) != sorted(ids): probs.append("không phủ đúng các segment Pāli")
    if sorted(got_v) != list(range(1, nv + 1)): probs.append("không phủ đúng các câu Việt")
    for pr in ans.get("pairs", []):
        if pr.get("p") and pr.get("v") and not pr.get("reason"):
            probs.append("có cặp thiếu lý do"); break
    # Cặp AI tự nhận không có bằng chứng (evidence rỗng) KHÔNG làm hỏng cả hàng: vẫn trình duyệt, ghi rõ "không có bằng chứng".
    return probs

def main():
    web, provider = sys.argv[1], sys.argv[2]
    limit = int(sys.argv[3]) if len(sys.argv) > 3 else 50
    a = int(sys.argv[4]) if len(sys.argv) > 4 else 1; b = int(sys.argv[5]) if len(sys.argv) > 5 else 34
    out = []; fails = 0
    for row in flagged(web, a, b):
        if len(out) >= limit: break
        if not row["segments"] or not row["sentences"]: continue
        prompt = PROMPT.format(pali="\n".join(f"{i}: {t}" for i, t in row["segments"]),
                               vi="\n".join(f"{k+1}: {t}" for k, t in enumerate(row["sentences"])),
                               pp=row["prev"][0], pv=row["prev"][1], np=row["next"][0], nv=row["next"][1])
        try:
            model, ans = ask(provider, prompt); probs = check(ans, row)
        except SystemExit: raise
        except urllib.error.HTTPError as e:
            if e.code in (400, 401, 402, 403, 404):   # khoá sai, hết tiền, không có quyền: dừng ngay, không hỏi tiếp vô ích
                raise SystemExit(f"{provider} từ chối (HTTP {e.code}: {e.reason}). Dừng lại; kiểm tra khoá hoặc tài khoản.")
            model, ans, probs = PROVIDERS[provider][2] or _GM, {}, [f"lỗi gọi AI: {e}"]
        except Exception as e:
            model, ans, probs = PROVIDERS[provider][2] or _GM, {}, [f"lỗi gọi AI: {e}"]
        fails = fails + 1 if probs and str(probs[0]).startswith("lỗi gọi AI") else 0
        if fails >= 3:
            raise SystemExit(f"Ba hàng liền nhau đều lỗi khi gọi AI; dừng lại. Lỗi cuối: {probs[0]}")
        out.append(dict(row, model=model, asked=time.strftime("%Y-%m-%d %H:%M"), answer=ans,
                        valid=not probs, problems=probs, review="chờ duyệt"))
        print(row["sutta"], row["row"], "hợp lệ" if not probs else "; ".join(probs), flush=True)
        time.sleep(4.5)   # dưới 15 lượt/phút, trong hạn mức miễn phí
    json.dump(out, open("dpt-ai-de-nghi.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    with open("dpt-ai-de-nghi.md", "w", encoding="utf-8") as f:
        f.write(f"# Danh sách đề nghị ghép câu của AI — chờ duyệt\n\nNhà cung cấp: {provider}. Số hàng: {len(out)}. "
                f"Hợp lệ (đủ lý do, bằng chứng, phủ đủ câu): {sum(x['valid'] for x in out)}.\n\n")
        for k, x in enumerate(out, 1):
            f.write(f"## {k}. {x['sutta'].upper()} {x['row']} — {'hợp lệ' if x['valid'] else 'loại: ' + '; '.join(x['problems'])}\n\n")
            for i, t in x["segments"]: f.write(f"- Pāli `{i}`: {t}\n")
            for j, t in enumerate(x["sentences"], 1): f.write(f"- Việt ({j}): {t}\n")
            for pr in x["answer"].get("pairs", []):
                ev = "; ".join(f"{e[0]} ↔ {e[1]}" for e in pr.get("evidence", []) if isinstance(e, list) and len(e) == 2)
                f.write(f"\n**Đề nghị:** Pāli {', '.join(pr.get('p', [])) or '—'} ↔ Việt {', '.join(map(str, pr.get('v', []))) or '—'}. "
                        f"Lý do: {pr.get('reason', '')}. Bằng chứng: {ev or 'không có'}.\n")
            if x["answer"].get("note"): f.write(f"\nGhi chú của AI: {x['answer']['note']}\n")
            f.write("\nDuyệt: ☐ Đồng ý ☐ Không đồng ý\n\n")
    print("Đã ghi dpt-ai-de-nghi.md và dpt-ai-de-nghi.json (chưa áp dụng vào trang).")

if __name__ == "__main__":
    main()
