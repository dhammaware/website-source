# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
# DhammaPāṭha — dựng trang đọc cho mọi bộ Kinh tạng từ kết quả ghép đoạn (run_align.py).
# Luật tạng: chưa nạp (Sư chốt 30/11/2026: chỉ lấy từ tamtangpaliviet.net, chờ Sư tải về; không lấy từ SuttaCentral).
# Tự bố trí theo đúng cấu trúc của nguồn (cây SuttaCentral): bộ → phẩm / tương ưng / chương → bài.
#   /dpt/<bài>/        trang đọc song song Pāli | Việt | trạng thái (cùng khuôn với các trang Trường Bộ)
#   /dpt/<bộ>/         mục lục của một bộ (mn, sn, an, kn, vinaya)
#   /dpt/              mục lục chung
# Trường Bộ (dn1–34) đã có trang và hàng việc của tình nguyện viên: KHÔNG dựng lại phần lời kinh, chỉ thay cột mục lục bên trái.
# Một hàng = một đoạn của chính bản dịch (ngắt theo người dịch). Nguồn ghi tự động theo nơi đã lấy (sources.json).
# Chạy: DPT_SRC=<dữ liệu> python3 build_pages_v3.py <kho website> <thư mục kết quả ghép> <sources.json> [số ?v=]
import html, json, os, re, sys, glob
from load import index, pli, vi_title, translator, SRC

WEB, ALN, SRCMAN = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3], encoding="utf-8"))
VER = sys.argv[4] if len(sys.argv) > 4 else "20261130a"
esc = lambda s: html.escape(str(s), quote=True)
SCD = os.path.join(SRC, "sc-data", "structure", "tree")

# ---------- tên ----------
COLL = [  # (khoá, tạng, tên Việt, tên Pāli, viết tắt, neo cũ ở Mục lục)
    ("dn", "sutta", "Trường Bộ", "Dīgha Nikāya", "DN", "truong-bo"),
    ("mn", "sutta", "Trung Bộ", "Majjhima Nikāya", "MN", "trung-bo"),
    ("sn", "sutta", "Tương Ưng Bộ", "Saṃyutta Nikāya", "SN", "tuong-ung-bo"),
    ("an", "sutta", "Tăng Chi Bộ", "Aṅguttara Nikāya", "AN", "tang-chi-bo"),
    ("kn", "sutta", "Tiểu Bộ", "Khuddaka Nikāya", "KN", "tieu-bo"),
    ("vinaya", "vinaya", "Luật tạng", "Vinaya Piṭaka", "Vin", "luat-tang"),
]
VI_NAME = {  # tên Việt các tập (theo cách gọi quen thuộc của người dịch)
    "kp": "Tiểu Tụng", "dhp": "Pháp Cú", "ud": "Phật Tự Thuyết", "iti": "Phật Thuyết Như Vậy", "snp": "Kinh Tập",
    "vv": "Thiên Cung Sự", "pv": "Ngạ Quỷ Sự", "thag": "Trưởng Lão Tăng Kệ", "thig": "Trưởng Lão Ni Kệ",
    "tha-ap": "Thánh Nhân Ký Sự (Trưởng lão Tăng)", "thi-ap": "Thánh Nhân Ký Sự (Trưởng lão Ni)", "bv": "Phật Sử",
    "cp": "Hạnh Tạng", "ps": "Phân Tích Đạo", "mil": "Mi-tiên Vấn Đáp",
    "pli-tv-bu-vb": "Phân Tích Giới Tỳ khưu", "pli-tv-bi-vb": "Phân Tích Giới Tỳ khưu Ni",
    "pli-tv-kd": "Hợp Phần (Đại Phẩm, Tiểu Phẩm)", "pli-tv-pvr": "Tập Yếu",
}
VIN_ABBR = {"pli-tv-bu-vb": "Bu", "pli-tv-bi-vb": "Bi", "pli-tv-kd": "Kd", "pli-tv-pvr": "Pvr"}
NAMES = {}
for f in glob.glob(os.path.join(SRC, "bilara-data", "root", "misc", "site", "name", "**", "*.json"), recursive=True):
    for k, v in json.load(open(f, encoding="utf-8")).items():
        tail = k.split(":", 1)[1]
        NAMES[tail.split(".", 1)[1] if re.match(r"\d+\.", tail) else tail] = v.strip()
EXTRA = {x["uid"]: x["acronym"] for x in json.load(open(os.path.join(SRC, "sc-data", "structure", "text_extra_info.json"), encoding="utf-8"))}

def acronym(uid):
    if uid in EXTRA and EXTRA[uid]: return EXTRA[uid].replace("-", "–")
    for p, a in VIN_ABBR.items():
        if uid.startswith(p):
            rest = uid[len(p):].lstrip("-")
            m = re.match(r"([a-z]+)?(\d.*)", rest)
            return f"{a} {m.group(1).capitalize() + ' ' if m and m.group(1) else ''}{m.group(2) if m else rest}".strip()
    m = re.match(r"([a-z]+(?:-ap)?)(\d.*)", uid)
    return f"{m.group(1).upper() if len(m.group(1)) <= 2 else m.group(1).capitalize()} {m.group(2).replace('-', '–')}" if m else uid

def pali_title(uid):
    """Tên bài theo bảng tên của SuttaCentral; không có thì lấy dòng tiêu đề cuối của bản Pāli."""
    heads = [(k, t.strip()) for k, t in pli(uid) if re.match(r"0\.", k.split(":")[1])]
    t = NAMES.get(uid) or (heads[-1][1] if heads else uid)
    t = re.sub(r"^\d+\.\s*", "", t)
    return re.sub(r"(?<=[a-zāīūṅñṭḍṇḷṁṃ])sutta(ṁ|ṃ)?$", " Sutta", t)

DN_VI = {}   # tên Việt của Trường Bộ đã duyệt trên Mục lục cũ: giữ nguyên
_old = os.path.join(WEB, "dpt", "index.html")
if os.path.exists(_old):
    for u, v in re.findall(r'href="/dpt/(dn\d+)/">.*?<span class="toc-v">([^<]*)</span>', open(_old, encoding="utf-8").read()):
        DN_VI[u] = html.unescape(v)

def viet_title(uid):
    if uid in DN_VI: return DN_VI[uid]
    t = re.sub(r"^\s*(?:(?:\d+(?:[.\-–]\d+)*|[IVXLC]+)[.:)]?\s+)+", "", vi_title(uid)).strip(" —–-:.")
    return t.title() if t.isupper() else t   # tiêu đề viết hoa toàn bộ (bản Luật tạng) → viết hoa chữ đầu

# ---------- cây ----------
def load_tree(f):
    return json.load(open(os.path.join(SCD, f), encoding="utf-8"))

def node(x):
    """Chuẩn hoá cây SuttaCentral thành (uid, [con]) ; lá là (uid, None)."""
    if isinstance(x, str): return (x, None)
    (k, v), = x.items()
    return (k, [node(c) for c in v])

HAVE = set(index())
def prune(n):
    uid, kids = n
    if kids is None: return n if uid in HAVE else None
    kk = [c for c in (prune(c) for c in kids) if c]
    return (uid, kk) if kk else None

def coll_tree(key):
    if key == "kn":
        kids = []
        for sub in ["kp", "dhp", "ud", "iti", "snp", "vv", "pv", "thag", "thig", "tha-ap", "thi-ap", "bv", "cp", "ja", "mnd", "cnd", "ps", "ne", "pe", "mil"]:
            f = f"sutta/{sub}-tree.json"
            if os.path.exists(os.path.join(SCD, f)): kids.append(node(load_tree(f)))
            elif sub in HAVE: kids.append((sub, None))
        return prune(("kn", kids))
    if key == "vinaya":
        return prune(("vinaya", [node(load_tree(f"vinaya/{s}-tree.json")) for s in ["pli-tv-bu-vb", "pli-tv-bi-vb", "pli-tv-kd", "pli-tv-pvr"]]))
    return prune(node(load_tree(f"sutta/{key}-tree.json")))

def leaves(n, path=()):
    uid, kids = n
    if kids is None: yield uid, path; return
    for c in kids: yield from leaves(c, path + (uid,))

def label(uid, top=False):
    if uid in VI_NAME: return f"{VI_NAME[uid]} · {NAMES.get(uid, uid)}"
    return NAMES.get(uid, uid)

TREES = {k: coll_tree(k) for k, *_ in COLL}
ORDER = {k: [u for u, _ in leaves(TREES[k])] if TREES[k] else [] for k, *_ in COLL}
PATH = {u: (k, p) for k, *_ in COLL if TREES[k] for u, p in leaves(TREES[k])}
INFO = {u: (acronym(u), pali_title(u), viet_title(u)) for u in PATH}

# ---------- khung trang ----------
TWIST = '<svg class="twist" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1.5 L7 5 L3 8.5"/></svg>'
ICO = ('<svg class="ico ico-closed" viewBox="0 0 18 16" aria-hidden="true"><path d="M2 4.2 C2 3.2 2.8 2.4 3.8 2.4 H7.3 L8.8 4 H14.2 C15.2 4 16 4.8 16 5.8 V12.2 C16 13.2 15.2 14 14.2 14 H3.8 C2.8 14 2 13.2 2 12.2 Z"/></svg>\n'
       '<svg class="ico ico-open" viewBox="0 0 18 16" aria-hidden="true"><path d="M2 4.2 C2 3.2 2.8 2.4 3.8 2.4 H7.3 L8.8 4 H14.2 C15.2 4 16 4.8 16 5.8 V6.4"/><path d="M1.8 7.4 H16.6 L15 13.2 C14.8 13.8 14.3 14.2 13.7 14.2 H3.6 C2.9 14.2 2.4 13.7 2.3 13 Z"/></svg>')

def branch(text, inner, open_=False):
    return (f'<li>\n<details{" open" if open_ else ""}>\n<summary>\n{TWIST}\n{ICO}\n<span>{esc(text)}</span>\n</summary>\n'
            f'<ul>\n{inner}\n</ul>\n</details>\n</li>')

def leaf(uid, cur):
    a, p, _ = INFO[uid]
    c = ' is-current" aria-current="page' if uid == cur else ''
    return f'<li><a class="leaf{c}" href="/dpt/{esc(uid)}/">{esc(a)} — {esc(p)}</a></li>'

def sub_tree(n, cur, path):
    """Chỉ mở nhánh chứa bài đang đọc. Nhánh khác chỉ là một dòng liên kết tới bài đầu của nhánh (trang nhẹ)."""
    uid, kids = n
    if kids is None: return leaf(uid, cur)
    inner = "\n".join(sub_tree(c, cur, path) if (c[0] in path or c[1] is None) else sub_index(c) for c in kids)
    return branch(label(uid), inner, uid in path or cur is None)

def sub_index(n):
    first = next(leaves(n))[0]
    return f'<li><a class="leaf" href="/dpt/{esc(first)}/">{esc(label(n[0]))} <span aria-hidden="true">›</span></a></li>'

def sidebar(cur=None, cur_coll=None):
    out = []
    for pitaka, ptitle in (("sutta", "Kinh tạng · Sutta"), ("vinaya", "Luật tạng · Vinaya")):
        items = []
        for k, pk, vi, pl, ab, _ in COLL:
            if pk != pitaka or not TREES[k]: continue
            if k == cur_coll:
                if k == "vinaya":
                    items.append("\n".join(sub_tree(c, cur, PATH[cur][1] if cur else ()) for c in TREES[k][1]))
                else:
                    t = sub_tree(TREES[k], cur, PATH[cur][1] if cur else ())
                    items.append(t.replace(f"<span>{esc(label(k))}</span>", f"<span>{esc(vi)} · {esc(ab)}</span>", 1))
            elif k != "vinaya":
                items.append(branch(f"{vi} · {ab}", f'<li><a class="leaf" href="/dpt/{k}/">Mục lục {esc(vi)}</a></li>'))
            else:
                items.append("\n".join(branch(label(c[0]), f'<li><a class="leaf" href="/dpt/vinaya/#{esc(c[0])}">Mục lục {esc(VI_NAME.get(c[0], c[0]))}</a></li>') for c in TREES[k][1]))
        if not items:
            out.append(f'<li class="soon-branch"><span class="soon">{esc(ptitle)} <em>sắp có</em></span></li>'); continue
        out.append(branch(ptitle, "\n".join(items), pitaka == ("vinaya" if cur_coll == "vinaya" else "sutta")))
    out.append('<li class="soon-branch"><span class="soon">Vi Diệu Pháp tạng · Abhidhamma <em>sắp có</em></span></li>')
    return ('<aside class="side" aria-label="Mục lục Tam Tạng">\n<h2>Mục lục</h2>\n<nav aria-label="Cây Tam Tạng">\n<ul class="tree">\n'
            + "\n".join(out) + '\n</ul>\n</nav>\n<p class="side-note">Cây mục lục và mã bài theo SuttaCentral (dn1, mn10, sn12.2…), xếp tự động theo cấu trúc kho.</p>\n</aside>')

def head(title, canon):
    return f'''<!DOCTYPE html>
<!--
 SPDX-FileCopyrightText: 2026 Ujudhammo
 SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 Trang đọc DhammaPāṭha (bản đọc thử; dữ liệu ghép máy, chưa rà soát). Do tools/dpt/build_pages_v3.py sinh; không sửa tay.
-->
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>{esc(title)}</title>
<link rel="canonical" href="https://dhammaware.org{esc(canon)}">
<meta name="theme-color" content="#4B1E3F">
<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml">
<link rel="icon" href="/favicon.ico?v=2" sizes="48x48">
<script src="/assets/skin.js?v=20261125a"></script>
<link rel="stylesheet" href="/assets/dpt.css?v={VER}">
</head>
<body>
'''

def topbar(crumbs):
    c = '<a href="/">DhammaWare</a><span aria-hidden="true">›</span><a href="/dpt/">DhammaPāṭha</a>'
    for t, h in crumbs:
        c += '<span aria-hidden="true">›</span>' + (f'<a href="{esc(h)}">{esc(t)}</a>' if h else f'<span>{esc(t)}</span>')
    return f'''<header class="top"><div class="top-in">
<a class="homebtn" href="/"><span aria-hidden="true">←</span> Trang chủ</a>
<a href="/dpt/" aria-label="DhammaPāṭha · Mục lục"><img class="only-light" src="/assets/dhammapatha-logo.svg" alt="DhammaPāṭha — Right letter – right meaning"><img class="only-dark" src="/assets/dhammapatha-logo-dark.svg" alt="DhammaPāṭha — Right letter – right meaning"></a>
<nav class="crumb" aria-label="Vị trí hiện tại">{c}</nav>
<div class="tools">
<button type="button" class="tool" disabled title="Đang phát triển">Tìm kiếm</button>
<button type="button" class="tool" disabled title="Đang phát triển" aria-label="Đổi cỡ chữ">Aa</button>
</div>
</div></header>
'''

FOOT = f'''<footer class="foot"><div class="wrap">
<p><a href="/">DhammaWare</a><span class="sep">•</span><a href="/#bao-mat">Chính sách & Điều khoản</a></p>
<p>DhammaKey™, DhammaPāṭha™ và DhammaWare™ thuộc về DhammaWare. Copyright © 2026 Ujudhammo.</p>
</footer>
<script src="/assets/dpt.js?v={VER}" defer></script>
</body>
</html>
'''
# Ghi chú về niggahīta (Sư dặn 30/11/2026: "tạo ghi chú dễ nhìn"); đặt ở mọi trang đọc, kể cả Trường Bộ
NIGG = ('<p class="note-nigg"><strong>Chữ ṁ và ṃ.</strong> Bản Pāli ở đây (SuttaCentral) viết niggahīta là <b lang="pi">ṁ</b>, '
        'nhiều bản in viết <b lang="pi">ṃ</b>. Hai cách viết là cùng một chữ: <span lang="pi">evaṁ</span> = <span lang="pi">evaṃ</span>.</p>')
NOTICE = ('<div class="notice"><strong>Bản đọc thử.</strong> Bản Pāli và bản dịch Việt được ghép đoạn bằng máy. '
          'Chưa đoạn nào do tình nguyện viên rà soát; cột phải ghi trạng thái từng đoạn. Các đoạn máy nghi ngờ được đánh dấu.</div>')

# ---------- hàng (cùng luật với build_pages_v2.py) ----------
TH, CUT = 0.5, 0.6
def ishead(k):
    k = k.split(':')[1]; return k.startswith('0.') or k.endswith('.0') or '.0.' in k

def units(beads):
    out = []
    for r in beads:
        if out and out[-1]['cut'] < CUT:
            u = out[-1]
            for f in ('p', 'pali_parts', 'vi_parts'): u[f] = u[f] + r[f]
            u['pali'] = (u['pali'] + ' ' + r['pali']).strip(); u['vi'] = (u['vi'] + ' ' + r['vi']).strip()
            u['vu'] = sorted(set(u['vu']) | set(r['vu'])); u['n'] += 1; u['cut'] = r['cut']
            u['post'] = min(u['post'], r['post']) if r['pali'] and r['vi'] else u['post']
            u['merged'] = True
        else:
            out.append(dict(r, n=1, merged=False))
    return out

def rows_html(beads):
    rows = units(beads); groups = []
    for b, r in enumerate(rows):
        r['b'] = b; vu = r['vu']
        glen = sum(len(x['vi']) + len(x['pali']) for x in groups[-1]['beads']) if groups else 0
        if groups and glen > 1400 and groups[-1]['beads'][-1]['cut'] >= 0.9:
            groups.append({'vu': list(vu), 'beads': [r]}); continue
        if groups and vu and set(vu) & set(groups[-1]['vu']):
            groups[-1]['beads'].append(r); groups[-1]['vu'] = sorted(set(groups[-1]['vu']) | set(vu)); continue
        if groups and not vu and r['p'] and not all(ishead(k) for k in r['p']) and groups[-1]['vu']:
            groups[-1]['beads'].append(r); continue
        groups.append({'vu': list(vu), 'beads': [r]})
    out = []; nl = 0
    for g in groups:
        ps = [k for r in g['beads'] for k in r['p']]
        lab = (ps[0].split(':')[1] + ('–' + ps[-1].split(':')[1] if len(ps) > 1 else '')) if ps else '—'
        pal, vi, flags = [], [], set()
        for r in g['beads']:
            big = len(r['p']) > 8 or len(r['vi']) > 900
            weak = r['score'] < 1.0 and len(r['pali']) > 25 and not r['merged']
            low = bool(r['pali'] and r['vi']) and (big or weak or (r['post'] < TH and not r['merged']))
            cls = 's low' if low else 's'
            tip = ' title="Máy chưa chắc ranh giới câu ở cụm này"' if low else ''
            if low: flags.add('low')
            if r['p'] and not r['vi'] and not all(ishead(k) for k in r['p']): flags.add('nov')
            if r['vi'] and not r['p'] and not r['vi'].startswith('('): flags.add('nop')
            if r['pali']:
                inner = " ".join(f'<span class="sg" data-id="{esc(k.split(":")[1])}">{esc(t)}</span>' for k, t in zip(r['p'], r['pali_parts']))
                pal.append(f'<span class="{cls}" data-b="{r["b"]}"{tip}>{inner}</span>')
            if r['vi']:
                inner = " ".join(f'<span class="sn">{esc(t)}</span>' for t in r['vi_parts'])
                vi.append(f'<span class="{cls}" data-b="{r["b"]}"{tip}>{inner}</span>')
        st = ('Máy nghi ngờ ghép đoạn: cần xem' if 'low' in flags else
              'Pāli chưa có câu Việt tương ứng: cần xem' if 'nov' in flags else
              'Câu Việt chưa có đoạn Pāli tương ứng: cần xem' if 'nop' in flags else 'Chưa rà soát')
        if 'cần xem' in st: nl += 1
        out.append(f'<p class="para pali" lang="pi"><span class="n">{esc(lab)}</span>{" ".join(pal)}</p>\n'
                   f'<p class="para" lang="vi"><span class="n">{esc(lab)}</span>{" ".join(vi)}</p>\n'
                   f'<p class="para"><span class="ph">{st}</span></p>')
    return out, nl

def src_line(uid):
    m = SRCMAN[uid]; L = m["label"]; pub = m["public"]
    return (f'<p class="src">Nguồn Pāli: <a href="{esc(pub["pli_page"])}" rel="noopener">{esc(L["pli"]["vi"])}</a>. '
            f'Nguồn Việt: <a href="{esc(pub["vi_page"])}" rel="noopener">{esc(L["vi"]["vi"])}</a>. '
            f'Cả hai được máy lấy tự động từ kho dữ liệu của nguồn; mã bài và mã đoạn theo SuttaCentral.</p>')

def coll_of(k): return next(c for c in COLL if c[0] == k)

def page(uid):
    k, path = PATH[uid]; _, _, cvi, cpl, cab, anchor = coll_of(k)
    a, p, v = INFO[uid]
    beads = json.load(open(os.path.join(ALN, f"{uid}.json"), encoding="utf-8"))
    rows, nl = rows_html(beads)
    order = ORDER[k]; i = order.index(uid)
    prev = f'<a href="/dpt/{order[i-1]}/">← {esc(INFO[order[i-1]][0])} — {esc(INFO[order[i-1]][1])}</a>' if i else '<span>Bài trước</span>'
    nxt = f'<a href="/dpt/{order[i+1]}/">{esc(INFO[order[i+1]][0])} — {esc(INFO[order[i+1]][1])} →</a>' if i + 1 < len(order) else '<span>Bài sau</span>'
    tr = SRCMAN[uid]["translator_vi"]
    sub = " · ".join(x for x in (v, f"{cvi} ({a})") if x)
    crumbs = [(cvi, f"/dpt/{k}/" if k != "dn" else "/dpt/#truong-bo")]
    if len(path) > 1 and path[1] in VI_NAME: crumbs.append((VI_NAME[path[1]], f"/dpt/{k}/#{path[1]}"))
    crumbs.append((a, None))
    h = (head(f"{a} · {p}{' (' + v + ')' if v else ''} · DhammaPāṭha", f"/dpt/{uid}/") + topbar(crumbs) +
         '\n<div class="shell">\n' + sidebar(uid, k) + '\n\n<main class="read"><div>\n' + NOTICE + '\n' + NIGG + '\n\n'
         f'<h1 class="title" lang="pi">{esc(p)}</h1>\n<p class="title-sub">{esc(sub)}</p>\n\n<div class="cols">\n'
         f'<div class="col-h">Pāli</div>\n<div class="col-h">Việt · {esc(tr)}</div>\n<div class="col-h ok">Đã rà soát · DhammaPāṭha</div>\n'
         + "\n".join(rows) + '\n</div>\n\n<nav class="pager" aria-label="Bài trước và bài sau">\n' + prev + '\n' + nxt + '\n</nav>\n\n'
         + src_line(uid) + '\n</div></main>\n</div>\n\n' + FOOT)
    os.makedirs(os.path.join(WEB, "dpt", uid), exist_ok=True)
    open(os.path.join(WEB, "dpt", uid, "index.html"), "w", encoding="utf-8").write(h)
    return len(rows), nl

def toc_list(n, depth=0):
    uid, kids = n
    if kids is None:
        a, p, v = INFO[uid]
        return (f'<li><a href="/dpt/{esc(uid)}/"><span class="toc-n">{esc(a)}</span><span class="toc-p" lang="pi">{esc(p)}</span>'
                f'<span class="toc-v">{esc(v)}</span></a></li>')
    inner = "\n".join(toc_list(c, depth + 1) for c in kids)
    if all(c[1] is None for c in kids):
        return f'<h3 class="toc-h3" id="{esc(uid)}">{esc(label(uid))}</h3>\n<ol class="toc">\n{inner}\n</ol>' if depth else f'<ol class="toc">\n{inner}\n</ol>'
    return (f'<h3 class="toc-h3" id="{esc(uid)}">{esc(label(uid))}</h3>\n' if depth else '') + inner

def coll_page(k):
    _, _, cvi, cpl, cab, _ = coll_of(k); n = len(ORDER[k])
    trs = sorted({SRCMAN[u]["translator_vi"] for u in ORDER[k]})
    body = (head(f"{cvi} · {cpl} · Mục lục · DhammaPāṭha", f"/dpt/{k}/") + topbar([(cvi, None)]) +
            '\n<div class="shell">\n' + sidebar(None, k) + '\n\n<main class="read"><div>\n'
            f'<h1 class="title">{esc(cvi)} · {esc(cpl)}</h1>\n<p class="title-sub">{n} bài có bản Việt · {esc(", ".join(trs))}. Chọn một bài để đọc song song Pāli và Việt.</p>\n'
            + NOTICE + '\n' + toc_list(TREES[k]) + '\n</div></main>\n</div>\n\n' + FOOT)
    os.makedirs(os.path.join(WEB, "dpt", k), exist_ok=True)
    open(os.path.join(WEB, "dpt", k, "index.html"), "w", encoding="utf-8").write(body)

def main_index():
    secs = []
    for k, pk, vi, pl, ab, anchor in COLL:
        if not ORDER[k]: secs.append(f'<h2 class="toc-h" id="{anchor}">{esc(vi)} · {esc(pl)} <small>sắp có</small></h2>'); continue
        n = len(ORDER[k])
        if k == "dn":
            secs.append(f'<h2 class="toc-h" id="{anchor}">{esc(vi)} · {esc(pl)} <small>{n} bài</small></h2>\n' + toc_list(TREES[k]))
        else:
            parts = [c for c in TREES[k][1]] if k in ("kn", "vinaya") else []
            sub = "".join(f'<li><a href="/dpt/{k}/#{esc(c[0])}"><span class="toc-p">{esc(label(c[0]))}</span><span class="toc-v">{sum(1 for _ in leaves(c))} bài</span></a></li>' for c in parts)
            secs.append(f'<h2 class="toc-h" id="{anchor}"><a href="/dpt/{k}/">{esc(vi)} · {esc(pl)}</a> <small>{n} bài</small></h2>'
                        + (f'\n<ol class="toc">\n{sub}\n</ol>' if sub else f'\n<p><a href="/dpt/{k}/">Mục lục {esc(vi)}</a></p>'))
    secs.append('<h2 class="toc-h">Vi Diệu Pháp tạng · Abhidhamma Piṭaka <small>sắp có</small></h2>')
    body = (head("Mục lục · DhammaPāṭha", "/dpt/") + topbar([("Mục lục", None)]) + '\n<div class="shell">\n' + sidebar(None, None) +
            '\n\n<main class="read"><div>\n<h1 class="title">Mục lục</h1>\n<p class="title-sub">Kinh tạng. Chọn một bài để đọc song song Pāli và Việt. Luật tạng sẽ nạp từ bản của tamtangpaliviet.net.</p>\n'
            + NOTICE + '\n' + "\n".join(secs) +
            '\n<p class="src">Nguồn Pāli: SuttaCentral, bản Mahāsaṅgīti (gốc Chaṭṭha Saṅgāyana). Nguồn Việt: bản dịch Hòa thượng Thích Minh Châu (SuttaCentral) và bản dịch Tỳ khưu Indacanda '
              '(Tiểu Bộ; máy lấy từ SuttaCentral). Mỗi bài ghi nguồn riêng ở cuối trang.</p>\n'
            '</div></main>\n</div>\n\n' + FOOT)
    open(os.path.join(WEB, "dpt", "index.html"), "w", encoding="utf-8").write(body)

def refresh_dn_sidebar():
    """Trang Trường Bộ giữ nguyên lời kinh (đã có hàng việc); chỉ thay cột mục lục và số ?v=."""
    for uid in ORDER["dn"]:
        f = os.path.join(WEB, "dpt", uid, "index.html")
        if not os.path.exists(f): continue
        p = open(f, encoding="utf-8").read()
        p, k = re.subn(r'<aside class="side".*?</aside>', lambda _m: sidebar(uid, "dn"), p, count=1, flags=re.S); assert k == 1
        p = re.sub(r'/assets/dpt\.(css|js)\?v=\w+', lambda m: f'/assets/dpt.{m.group(1)}?v={VER}', p)
        if 'class="note-nigg"' not in p:
            p, k = re.subn(r'(<div class="notice">.*?</div>)', lambda m: m.group(1) + '\n' + NIGG, p, count=1, flags=re.S); assert k == 1
        open(f, "w", encoding="utf-8").write(p)

if __name__ == "__main__":
    only = os.environ.get("DPT_ONLY")
    todo = [u for k, *_ in COLL if k != "dn" for u in ORDER[k] if os.path.exists(os.path.join(ALN, f"{u}.json"))]
    if only: todo = [u for u in todo if u in only.split(",") or PATH[u][0] in only.split(",")]
    tot = flag = 0
    for k, u in enumerate(todo, 1):
        r, nl = page(u); tot += r; flag += nl
        if k % 200 == 0: print(k, "/", len(todo), flush=True)
    for k, *_ in COLL:
        if k != "dn" and ORDER[k]: coll_page(k)
    main_index(); refresh_dn_sidebar()
    print(f"{len(todo)} trang, {tot} hàng, {flag} hàng cần xem")
