# SPDX-FileCopyrightText: 2026 Devamanussānaṃ
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Devamanussānaṃ. See LICENSE.
# DhammaPāṭha — đọc dữ liệu nguồn theo mã bài (uid) của SuttaCentral, cho mọi bộ Kinh tạng: DN, MN, SN, AN, KN.
# Dữ liệu do dpt_fetch.py lấy về thư mục DPT_SRC (mặc định /home/claude/dpt/src), giữ đúng cách xếp thư mục của nguồn:
#   DPT_SRC/bilara-data/{root,reference,html}/pli/ms/...   Pāli chia segment (SuttaCentral bilara-data)
#   DPT_SRC/sc-data/html_text/vi/pli/...                   bản Việt (SuttaCentral sc-data)
import json, os, re, html as H, bisect, functools

SRC = os.environ.get("DPT_SRC", "/home/claude/dpt/src")

@functools.lru_cache(None)
def index():
    """uid -> đường dẫn các tệp. Chỉ những bài có cả Pāli lẫn bản Việt."""
    B = os.path.join(SRC, "bilara-data"); V = os.path.join(SRC, "sc-data", "html_text", "vi", "pli")
    def walk(root, suf):
        o = {}
        for d, _, fs in os.walk(root):
            for f in fs:
                if f.endswith(suf): o[f[:-len(suf)]] = os.path.join(d, f)
        return o
    root = walk(os.path.join(B, "root", "pli", "ms"), "_root-pli-ms.json")
    ref = walk(os.path.join(B, "reference", "pli", "ms"), "_reference.json")
    htm = walk(os.path.join(B, "html", "pli", "ms"), "_html.json")
    vi = walk(V, ".html")
    # Chỉ Kinh tạng (Sư chốt 30/11/2026, 06:36: Luật tạng và Vi Diệu Pháp không thuộc DhammaPāṭha), và chỉ bản dịch
    # của HT Thích Minh Châu (Sư chốt 06:59: "Chúng ta chỉ xử lý lỗi kinh từ nguồn của hòa thượng Thích Minh Châu mà thôi").
    def minh_chau(f):
        with open(f, encoding="utf-8") as fh:
            return "name='author' content='Thích Minh Châu'" in fh.read(4096)
    return {u: {"pli": root[u], "ref": ref.get(u), "html": htm.get(u), "vi": p} for u, p in vi.items()
            if u in root and not u.startswith("pli-tv") and minh_chau(p)}

def path(uid, k): return index()[uid][k]

@functools.lru_cache(4096)
def _vi_html(uid):
    h = open(path(uid, "vi"), encoding="utf-8").read()
    return re.sub(r"<footer>.*?</footer>", "", h, flags=re.S)   # lời ghi của người số hoá (không phải lời kinh) — bỏ

def translator(uid):
    m = re.search(r"name='author' content='([^']+)'", open(path(uid, "vi"), encoding="utf-8").read())
    return m.group(1) if m else ""

def pli(uid):
    d = json.load(open(path(uid, "pli"), encoding="utf-8")); return list(d.items())

def pli_html(uid):
    p = path(uid, "html")
    return json.load(open(p, encoding="utf-8")) if p else {}

def para_of(segid):
    return int(re.match(r"\d+", segid.split(":")[1]).group(0))

def _clean(body):
    body = re.sub(r"<a class=.ref[^>]*>.*?</a>", "", body)
    body = re.sub(r"<br\s*/?>", " ", body)
    t = H.unescape(re.sub(r"<[^>]+>", "", body)).strip()
    return re.sub(r"\s+", " ", t)

def vi_units(uid):
    """Đoạn Việt theo thứ tự: tag, mốc PTS (dạng 'c.a' hoặc 'a'), số đoạn SC, chữ."""
    h = _vi_html(uid)
    three = any("." in v for v in pli_pts(uid).values())
    out = []; ch = 0; prev = 10 ** 9
    for m in re.finditer(r"<(p|h1|h2|h3|h4|blockquote)[^>]*>(.*?)</\1>", h, re.S):
        tag, body = m.groups()
        keys = []
        for a, _ in re.findall(r"id='pts-cs(\d+)(?:~(\d+))?'", body):
            a = int(a)
            if a < prev: ch += 1
            prev = a
            keys.append(f"{ch}.{a}" if three else f"{a}")
        txt = _clean(body)
        if not txt: continue
        out.append({"tag": tag, "pts": keys, "sc": [int(x) for x in re.findall(r"id='sc(\d+)'", body)], "text": txt})
    return out

def vi_title(uid):
    h = _vi_html(uid)
    m = re.search(r"<h1[^>]*>(.*?)</h1>", h, re.S)
    return _clean(m.group(1)) if m else ""

def vi_divisions(uid):
    """Các dòng đầu trang của bản Việt (chương, phẩm…), theo thứ tự."""
    h = _vi_html(uid)
    m = re.search(r"<header>\s*<ul>(.*?)</ul>", h, re.S)
    return [_clean(x) for x in re.findall(r"<li[^>]*>(.*?)</li>", m.group(1), re.S)] if m else []

@functools.lru_cache(4096)
def pli_pts(uid):
    """segid -> khoá PTS (dạng '1.1' hoặc '1') ở segment mở đầu đoạn."""
    p = path(uid, "ref")
    if not p: return {}
    o = {}
    for k, v in json.load(open(p, encoding="utf-8")).items():
        m = re.search(r"pts-cs([\d.]+)", v)
        if m: o[k] = m.group(1)
    return o

def anchors(uid):
    """Mốc chung giữa hai bản, giữ thứ tự (dãy con tăng dài nhất): list (khoá, chỉ số đoạn Việt, segid Pāli).
    - Trường Bộ: số PTS (pts-cs) có ở cả hai bản.
    - Các bộ khác: bản Việt không mang số đoạn chung với bản Pāli (số "sc N" của bản Việt Trung Bộ lệch với số đoạn
      bên Pāli, thử 30/11/2026: không dùng được) → không có mốc; máy ghép theo độ dài và từ vựng trong một dải chéo."""
    V = vi_units(uid); P = pli(uid); idx = {k: i for i, (k, _) in enumerate(P)}
    pp = {v: k for k, v in pli_pts(uid).items()}
    cand = [(k, i, pp[k]) for i, u in enumerate(V) for k in u["pts"] if k in pp]
    seq = [idx[s] for _, _, s in cand]; tails = []; ti = []; prev = [-1] * len(seq)
    for j, x in enumerate(seq):
        p = bisect.bisect_left(tails, x)
        if p == len(tails): tails.append(x); ti.append(j)
        else: tails[p] = x; ti[p] = j
        prev[j] = ti[p - 1] if p else -1
    out = []; j = ti[-1] if ti else -1
    while j >= 0: out.append(cand[j]); j = prev[j]
    return out[::-1]
