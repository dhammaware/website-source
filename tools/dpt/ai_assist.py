# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
# DhammaPāṭha — Nhờ AI xem các hàng máy đánh dấu "cần xem" và lập DANH SÁCH ĐỀ NGHỊ chờ duyệt.
# Nguyên tắc (Sư duyệt 16/11 và 25/11/2026, 11:36):
#  - AI chỉ ĐỀ NGHỊ; không sửa trang. Mỗi đề nghị phải giải thích vì sao ngắt câu như vậy và nêu bằng chứng
#    (chữ Pāli ↔ chữ Việt tương ứng, tên riêng, số, dấu câu). Đề nghị nào thiếu lý do hoặc bằng chứng thì bị loại.
#  - Danh sách đề nghị chờ người duyệt; chỉ đề nghị đã duyệt mới được áp vào trang.
#  - Một tài khoản, gói miễn phí, theo lô nhỏ; không luân phiên tài khoản. Khoá API chỉ nằm trong biến môi trường
#    (GitHub Secrets khi chạy trên GitHub), không bao giờ vào kho.
# Đầu vào: chính các trang /dpt/<bài>/index.html của mọi bộ (mỗi segment Pāli mang data-id, mỗi câu Việt là một span .sn).
# Mô hình (Sư chọn 30/11/2026): Gemini 4 Neon. Neon chỉ có ở gói API trả phí; khoá chưa bật thanh toán thì Google từ chối,
# máy tự chuyển sang Gemini 4 Hydrogen (có hạn mức miễn phí) và ghi tên mô hình đã trả lời vào từng đề nghị.
# Đầu ra: dpt-ai-de-nghi.json và dpt-ai-de-nghi.md (thư mục chạy), KHÔNG ghi vào kho.
# Claude (Anthropic, Sư cho dùng 02/12/2026): xem tools/dpt/ai_claude.py; khoá ANTHROPIC_API_KEY, mô hình CLAUDE_MODEL.
# Giới hạn mỗi lần chạy: số hàng (tham số 3), DPT_AI_MAX_CALLS (số lượt gọi, Gemini miễn phí mặc định 20),
# DPT_AI_MAX_USD (Claude: dừng khi chi phí ước tính vượt mức này, mặc định 5 USD). Số token thật ghi vào từng hàng.
# Chạy: python3 tools/dpt/ai_assist.py <kho website> <gemini|claude|deepseek|openai> [số hàng tối đa] [bộ hoặc bài]
#   bộ hoặc bài: dn, mn, sn, an, kn, all, hoặc danh sách mã bài cách nhau dấu phẩy (mn1,sn12.2). Mặc định: all.
#   Cách cũ "<từ> <đến>" (số bài Trường Bộ) vẫn dùng được.
import html, json, os, re, sys, time, urllib.error, urllib.request

PROVIDERS = {
    "gemini":   ("GEMINI_API_KEY",   "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}", None),   # mô hình tự dò (xem gemini_model)
    "claude":   ("ANTHROPIC_API_KEY", None, "claude"),   # gọi qua gói anthropic (ai_claude.py)
    "deepseek": ("DEEPSEEK_API_KEY", "https://api.deepseek.com/chat/completions", "deepseek-chat"),
    "openai":   ("OPENAI_API_KEY",   "https://api.openai.com/v1/chat/completions", "gpt-4o-mini"),
}

PROMPT = """You check how a Pāli passage was matched, sentence by sentence, with its Vietnamese translation ({translator}).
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

KN = ("kp", "dhp", "ud", "iti", "snp", "vv", "pv", "thag", "thig", "tha-ap", "thi-ap", "bv", "cp", "ja", "mnd", "cnd", "ps", "ne", "pe", "mil")
def group(uid):
    g = re.match(r"[a-z]+(?:-ap)?", uid).group(0)
    return "kn" if g in KN else g

def natural(u):
    return [int(x) if x.isdigit() else x for x in re.findall(r"\d+|[a-z\-]+", u)]

def pages(web, sel):
    allp = [p for p in os.listdir(f"{web}/dpt") if re.match(r"[a-z][a-z\-]*\d", p) and os.path.exists(f"{web}/dpt/{p}/index.html")]
    order = ["dn", "mn", "an", "sn", "kn"]   # thứ tự bộ kinh Sư chốt 16/11/2026
    allp.sort(key=lambda u: (order.index(group(u)) if group(u) in order else 9, natural(u)))
    if sel in (None, "", "all"): return allp
    if sel in order: return [u for u in allp if group(u) == sel]
    want = sel.split(",")
    if all(w in order for w in want):   # nhiều bộ, ví dụ "dn,sn,an,kn" (luồng Haiku)
        return [u for u in allp if group(u) in want]
    return [u for u in want if u in allp]

def flagged(web, uids):
    for uid in uids:
        h = open(f"{web}/dpt/{uid}/index.html", encoding="utf-8").read()
        m = re.search(r'<div class="col-h">Việt · ([^<]*)</div>', h)
        tr = html.unescape(m.group(1)) if m else "bản dịch tiếng Việt"
        rows = ROW.findall(h)
        for k, (lab, pal, vi, st) in enumerate(rows):
            if "cần xem" not in st: continue
            ctx = lambda j: (TXT(rows[j][1])[-400:], TXT(rows[j][2])[-400:]) if 0 <= j < len(rows) else ("", "")
            segs = [(i, TXT(t)) for i, t in re.findall(r'<span class="sg" data-id="([^"]+)">(.*?)</span>', pal, re.S)]
            sents = [TXT(t) for t in re.findall(r'<span class="sn">(.*?)</span>', vi, re.S)]
            yield {"sutta": uid, "row": lab, "status": st, "translator": tr, "segments": segs, "sentences": sents,
                   "prev": ctx(k - 1), "next": (TXT(rows[k+1][1])[:400], TXT(rows[k+1][2])[:400]) if k + 1 < len(rows) else ("", "")}

_GM = None; _CANDS = None
def gemini_candidates(key):
    """Google đổi tên mô hình thường xuyên (gemini-2.0-flash đã bị gỡ, trả 404). Dò danh sách mô hình của chính khoá này:
    bản Pro mới nhất trước, rồi Flash, rồi Flash-Lite (nhẹ, thường có hạn mức miễn phí rộng hơn). GEMINI_MODEL để chọn tay."""
    global _CANDS
    if _CANDS is not None: return _CANDS
    if os.environ.get("GEMINI_MODEL"):
        # Mô hình Sư chọn đứng đầu; nếu khoá không được dùng mô hình ấy thì lùi về Hydrogen (gói miễn phí)
        _CANDS = [m for m in dict.fromkeys([os.environ["GEMINI_MODEL"], "gemini-4-hydrogen"]) if m]; return _CANDS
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
class Busy(Exception): pass   # Gemini quá tải (500/503): không thử lại ngay, vì mỗi lần thử bị trừ vào 20 lượt/ngày

CALLS = 0                     # số lượt đã gọi trong lần chạy này (kể cả lượt lỗi)
USAGE = {"in": 0, "out": 0, "usd": 0.0}

def _post(url, body, headers, timeout=180, retry_busy=True):
    """Gửi một lượt; 503/500 (máy chủ quá tải) và 429 tạm thời: chờ rồi thử lại, tối đa 4 lần.
    retry_busy=False (Gemini gói miễn phí): 500/503 báo Busy ngay, hàng ấy để lần sau, khỏi phí thêm lượt.
    429 do hết hạn mức của mô hình (limit 0, theo ngày): báo NoQuota để đổi mô hình."""
    global CALLS
    for attempt in range(4):
        CALLS += 1
        try:
            req = urllib.request.Request(url, json.dumps(body).encode(), headers)
            return json.load(urllib.request.urlopen(req, timeout=timeout))
        except urllib.error.HTTPError as e:
            msg = e.read().decode("utf-8", "replace")[:600]
            if e.code == 429 and re.search(r"limit: 0|PerDay|per day|free_tier", msg, re.I):
                raise NoQuota(msg)
            if e.code in (500, 503) and not retry_busy:
                raise Busy(f"HTTP {e.code}: máy chủ quá tải")
            if e.code in (429, 500, 503) and attempt < 3:
                wait = int(e.headers.get("Retry-After") or 0) or 20 * (attempt + 1)
                print(f"  HTTP {e.code}, chờ {wait} giây rồi thử lại", flush=True); time.sleep(wait); continue
            e.msg = f"{e.reason} — {msg}"; raise
        except (TimeoutError, urllib.error.URLError) as e:
            if attempt < 3:
                print(f"  {e}, thử lại", flush=True); time.sleep(15); continue
            raise

def ask(provider, prompt):
    global _GM, CALLS
    env, url, model = PROVIDERS[provider]
    if provider == "claude":
        import ai_claude
        CALLS += 1
        model, ans, u = ai_claude.ask_claude(prompt)
        u["usd"] = ai_claude.cost(ai_claude.model_name(), u["in"], u["out"])
        return model, ans, u
    key = os.environ.get(env)
    if not key:
        raise SystemExit(f"Thiếu khoá {env} trong biến môi trường.")
    if provider == "gemini":
        cands = gemini_candidates(key)
        if _GM is None: _GM = cands[0]
        body = {"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"responseMimeType": "application/json"}}
        while True:
            try:
                out = _post(url.format(model=_GM, key=key), body, {"Content-Type": "application/json"}, retry_busy=False)
                break
            except NoQuota as e:
                k = cands.index(_GM) + 1 if _GM in cands else len(cands)
                if k >= len(cands):
                    raise SystemExit(f"Hết hạn mức ở mọi mô hình Gemini đã thử. Chi tiết: {e}")
                print(f"  {_GM} không còn hạn mức, chuyển sang {cands[k]}", flush=True); _GM = cands[k]
            except urllib.error.HTTPError as e:
                # 400/403/404: khoá không được dùng mô hình này (ví dụ Neon cần bật thanh toán) → thử mô hình kế
                k = cands.index(_GM) + 1 if _GM in cands else len(cands)
                if e.code not in (400, 403, 404) or k >= len(cands): raise
                print(f"  {_GM} bị từ chối (HTTP {e.code}: {str(e.msg)[:300]}); chuyển sang {cands[k]}", flush=True); _GM = cands[k]
        model = _GM
        um = out.get("usageMetadata", {})
        u = {"in": um.get("promptTokenCount", 0), "out": um.get("candidatesTokenCount", 0) + um.get("thoughtsTokenCount", 0), "usd": 0.0}
        text = out["candidates"][0]["content"]["parts"][0]["text"]
    else:
        body = {"model": model, "temperature": 0, "response_format": {"type": "json_object"},
                "messages": [{"role": "user", "content": prompt}]}
        out = _post(url, body, {"Content-Type": "application/json", "Authorization": f"Bearer {key}"})
        um = out.get("usage", {})
        u = {"in": um.get("prompt_tokens", 0), "out": um.get("completion_tokens", 0), "usd": 0.0}
        text = out["choices"][0]["message"]["content"]
    text = text.strip().removeprefix("```json").removesuffix("```").strip()
    ans = json.loads(text)
    if isinstance(ans, list):   # có lúc AI trả thẳng danh sách cặp
        ans = {"pairs": ans}
    return model, ans, u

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
    if len(sys.argv) > 5 and sys.argv[4].isdigit() and sys.argv[5].isdigit():   # cách gọi cũ: số bài Trường Bộ
        sel = ",".join(f"dn{n}" for n in range(int(sys.argv[4]), int(sys.argv[5]) + 1))
    else:
        sel = sys.argv[4] if len(sys.argv) > 4 else "all"
    skip = set(); prev = []
    if os.environ.get("DPT_AI_SKIP") and os.path.exists(os.environ["DPT_AI_SKIP"]):   # các hàng đã hỏi ở lần trước
        skip = {(x["sutta"], x["row"]) for x in json.load(open(os.environ["DPT_AI_SKIP"], encoding="utf-8"))}
    # Danh sách cộng dồn của các lần trước (gói miễn phí chỉ có vài chục lượt mỗi ngày, nên chạy mỗi ngày một ít)
    if os.environ.get("DPT_AI_PREV") and os.path.exists(os.environ["DPT_AI_PREV"]):
        prev = json.load(open(os.environ["DPT_AI_PREV"], encoding="utf-8"))
        if not os.environ.get("DPT_AI_REASK"):   # DPT_AI_REASK=1: hỏi lại cả hàng đã có đề nghị (để so mô hình)
            # Bỏ qua hàng đã có đề nghị hợp lệ CỦA CÙNG nhà cung cấp; hàng lỗi được hỏi lại. Một hàng có thể có
            # đề nghị của cả Gemini (Hydrogen) và Claude (Haiku) để Opus thẩm tra (Sư giao 02/12/2026).
            fam = lambda m: "gemini" if str(m).startswith("gemini") else "claude" if str(m).startswith("claude") else str(m)
            mine = "gemini" if provider == "gemini" else "claude" if provider == "claude" else provider
            skip |= {(x["sutta"], x["row"]) for x in prev if x.get("valid") and fam(x.get("model")) == mine}
        prev = [x for x in prev if x.get("valid")]
    out = []; fails = 0; stop = None
    try:
        _loop(web, provider, limit, sel, skip, out)
    except SystemExit as e:   # hết hạn mức, khoá bị từ chối…: vẫn ghi những hàng đã có rồi mới dừng
        stop = str(e)
    write(provider, out, prev, stop)
    if stop:
        print("Dừng:", stop)
        if not out: raise SystemExit(stop)

def _loop(web, provider, limit, sel, skip, out):
    fails = 0
    max_calls = int(os.environ.get("DPT_AI_MAX_CALLS") or (20 if provider == "gemini" else 0))
    max_usd = float(os.environ.get("DPT_AI_MAX_USD") or 5)
    for row in flagged(web, pages(web, sel)):
        if (row["sutta"], row["row"]) in skip: continue
        if len(out) >= limit: break
        if max_calls and CALLS >= max_calls:
            raise SystemExit(f"Đã dùng đủ {max_calls} lượt gọi cho lần chạy này.")
        if provider == "claude" and USAGE["usd"] >= max_usd:
            raise SystemExit(f"Chi phí ước tính đã tới {USAGE['usd']:.2f} USD (mức chặn {max_usd:g} USD).")
        if not row["segments"] or not row["sentences"]: continue
        prompt = PROMPT.format(translator=row["translator"], pali="\n".join(f"{i}: {t}" for i, t in row["segments"]),
                               vi="\n".join(f"{k+1}: {t}" for k, t in enumerate(row["sentences"])),
                               pp=row["prev"][0], pv=row["prev"][1], np=row["next"][0], nv=row["next"][1])
        u = {"in": 0, "out": 0, "usd": 0.0}
        try:
            model, ans, u = ask(provider, prompt); probs = check(ans, row)
        except SystemExit: raise
        except Busy as e:   # không tính vào "ba hàng lỗi liền nhau"; nghỉ cho máy chủ đỡ tải (chờ không tốn lượt)
            print(row["sutta"], row["row"], f"Gemini quá tải ({e}); để lần sau, nghỉ 120 giây", flush=True)
            time.sleep(120); continue
        except urllib.error.HTTPError as e:
            if e.code in (400, 401, 402, 403, 404):   # khoá sai, hết tiền, không có quyền: dừng ngay, không hỏi tiếp vô ích
                raise SystemExit(f"{provider} từ chối (HTTP {e.code}: {e.reason}). Dừng lại; kiểm tra khoá hoặc tài khoản.")
            model, ans, probs = PROVIDERS[provider][2] or _GM, {}, [f"lỗi gọi AI: {e}"]
        except Exception as e:
            model, ans, probs = PROVIDERS[provider][2] or _GM, {}, [f"lỗi gọi AI: {e}"]
        fails = fails + 1 if probs and str(probs[0]).startswith("lỗi gọi AI") else 0
        if fails >= 3:
            raise SystemExit(f"Ba hàng liền nhau đều lỗi khi gọi AI; dừng lại. Lỗi cuối: {probs[0]}")
        for k in USAGE: USAGE[k] += u[k]
        out.append(dict(row, model=model, asked=time.strftime("%Y-%m-%d %H:%M"), answer=ans,
                        valid=not probs, problems=probs, review="chờ duyệt", tokens_in=u["in"], tokens_out=u["out"]))
        print(row["sutta"], row["row"], "hợp lệ" if not probs else "; ".join(probs),
              f"(token vào {u['in']}, ra {u['out']}" + (f", ~{u['usd']:.4f} USD)" if u["usd"] else ")"), flush=True)
        time.sleep(4.5)   # dưới 15 lượt/phút, trong hạn mức miễn phí

def write(provider, out, prev, stop):
    json.dump(out, open("dpt-ai-de-nghi.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    # Lần so mô hình (DPT_AI_REASK) không đưa vào danh sách cộng dồn, để khỏi trùng hàng.
    json.dump(prev if os.environ.get("DPT_AI_REASK") else prev + out,
              open("dpt-ai-tich-luy.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    allv = prev + [x for x in out if x["valid"]]
    with open("dpt-ai-de-nghi.md", "w", encoding="utf-8") as f:
        f.write(f"# Danh sách đề nghị ghép câu của AI — chờ duyệt\n\nNhà cung cấp: {provider}. Mô hình đã trả lời: {', '.join(sorted({str(x['model']) for x in out})) or '—'}. Số hàng lần này: {len(out)}. "
                f"Hợp lệ (đủ lý do, bằng chứng, phủ đủ câu): {sum(x['valid'] for x in out)}. Cộng dồn các lần (hợp lệ): {len(allv)}.\n\n"
                f"Lượt gọi: {CALLS}. Token vào: {USAGE['in']}, token ra (kể cả suy nghĩ): {USAGE['out']}"
                + (f", trung bình mỗi hàng {USAGE['in'] // max(len(out), 1)} / {USAGE['out'] // max(len(out), 1)}" if out else "")
                + (f". Chi phí ước tính: {USAGE['usd']:.4f} USD" if USAGE["usd"] else "") + ".\n\n")
        if stop: f.write(f"Máy dừng sớm: {stop[:300]}\n\n")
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
    print("Đã ghi dpt-ai-de-nghi.md, dpt-ai-de-nghi.json và dpt-ai-tich-luy.json (chưa áp dụng vào trang).")

if __name__ == "__main__":
    main()
