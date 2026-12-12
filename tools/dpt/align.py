# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
# DhammaPāṭha — Ghép đoạn Pāli ↔ Việt (bản HT Thích Minh Châu), phiên bản thuật toán 2.0
# Không dùng AI. Ba tầng:
#  1. Mốc cứng: số đoạn PTS (pts-cs) có ở cả hai bản → chia bài kinh thành các khối; KHÔNG ghép vượt mốc.
#  2. Trong khối: quy hoạch động (DP) trên câu Việt và đoạn (segment) Pāli, điểm gồm
#     (a) từ vựng song ngữ tự học bằng IBM Model 1 trên chính các khối mốc của toàn Trường Bộ (hai chiều),
#     (b) tên riêng / số / chữ Pāli giữ nguyên trong bản Việt (so sau khi bỏ dấu),
#     (c) độ dài (tỉ lệ chữ Việt / chữ Pāli học từ dữ liệu), (d) dấu câu: câu hỏi, lời nói trực tiếp.
#  3. Độ tin cậy: xác suất hậu nghiệm của từng cặp (forward–backward); cặp dưới ngưỡng → "máy nghi ngờ".
import math, re, unicodedata, json, sys, collections
from load import pli, vi_units, anchors
import pali_khoa as KH
from fix_words import is_foreign   # chữ không phải âm tiết tiếng Việt

# ---------- chuẩn hoá ----------
def fold(s):
    s = s.replace('ṁ', 'm').replace('ṃ', 'm').replace('đ', 'd').replace('Đ', 'D')
    s = unicodedata.normalize('NFD', s)
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()

# Chữ HOA thật sự (kể cả có dấu). Không viết dải [À-Ỹ]: dải ấy gồm cả chữ thường có dấu (đ, ư, ờ…), làm "đường, được"
# bị tính là tên riêng và làm máy cắt câu trước chúng.
UP = "".join(c for c in map(chr, range(0x41, 0x1F00)) if c.isupper())

PALI_TOK = re.compile(r"[a-zāīūṅñṭḍṇḷṁṃ]+")
def ptoks(s):
    ws = [w for w in PALI_TOK.findall(s.lower()) if len(w) > 1]
    if KH.mode() == "hop":   # hai khoá cho mỗi chữ: 5 chữ cái đầu (gom họ từ) và từ gốc (phân biệt từ)
        return [fold(w)[:5] for w in ws] + ["L:" + KH.khoa(w) for w in ws]
    return [KH.khoa(w) for w in ws]   # khoá từ gốc (pali_khoa.py); DPT_KHOA=5 là cách cũ

VI_TOK = re.compile(r"[^\W\d_]+", re.U)
def vtoks(s):
    return [w.lower() for w in VI_TOK.findall(s)]

def names_vi(s):
    """Chữ viết hoa không ở đầu câu, hoặc chữ Pāli in nghiêng → khả năng là tên riêng / thuật ngữ Pāli."""
    out = set()
    for m in re.finditer(r"(?<![.?!:\-–—“\"]\s)(?<!^)\b([" + UP + r"][\wàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹāīūṅñṭḍṇḷ]{3,})", s):
        out.add(fold(m.group(1))[:5] if KH.mode() == "hop" else KH.khoa(m.group(1).lower()))
    return out

NUM = re.compile(r"\d+")

# ---------- tách câu Việt ----------
SPLIT = re.compile(r'(?<=[.?!;:…])\s+(?=[-–—“"‘(]?\s*[' + UP + '])')
# ranh giới câu; số thứ tự kiểu "(1)" của người dịch (thường gặp ở bản dịch Tỳ khưu Indacanda) đi theo câu đứng trước
BOUND = re.compile(r'[.?!;:…][”’"]?(?:\s*\(\d+\))?(?=\s+[-–—“"‘(]?\s*[' + UP + '])')
# Dấu lược ở giữa cụm lược văn không phải hết câu: "… (Như trên) …", "… …", hay "…" đứng ngay trước một tên riêng Pāli
# ("Makkhali Gosāla … Ajita"). Còn "Thọ… Tưởng…" rồi sang câu tiếng Việt mới thì vẫn cắt.
CUT_ELL = re.compile(r'(?:…|\.\.\.)[”’"]?$')
NEXT_NOTE = re.compile(r'\s*(?:\([Nn]hư trên|…|\.\.\.)')
NEXT_WORD = re.compile(r'[\s\-–—“"‘(]*([^\W\d_]+)')

# Danh xưng viết hoa ngay sau dấu lược: cũng không cắt (Sư dặn 12/12/2026). Có ngoặc, gạch mở lời nói thì vẫn cắt.
NEXT_TITLE = re.compile(r'\s*(?:Thế Tôn|T[ỷỳ][- ]kheo|Tôn [Gg]iả|Như Lai|Phật|Bà-la-môn|Sa-môn|Hiền giả|Gia chủ)(?!\w)')

def inside_elision(text, end):
    """True nếu chỗ cắt ở vị trí end nằm giữa một cụm lược văn."""
    if not CUT_ELL.search(text[max(0, end - 5):end]): return False
    if NEXT_NOTE.match(text, end): return True
    if text[end - 1] in '….' and NEXT_TITLE.match(text, end): return True   # "…”" đóng lời nói thì vẫn là hết câu
    m = NEXT_WORD.match(text, end)
    return bool(m) and len(m.group(1)) >= 3 and is_foreign(m.group(1))

def vi_sentences(text):
    text = re.sub(r'\s+([—–-])(?=[' + UP + '])', r' \1 ', text)
    cuts = [0] + [m.end() for m in BOUND.finditer(text) if not inside_elision(text, m.end())] + [len(text)]
    parts = [text[a:b].strip() for a, b in zip(cuts, cuts[1:]) if text[a:b].strip()]
    # gộp mảnh quá ngắn (ví dụ "Ông ấy nói:") vào câu sau để không ngắt giữa ý
    out = []
    for p in parts:
        voc = out and len(out[-1]) <= 22 and re.match(r'^[-—–“"\s]*(Bạch|Này|Thưa|Tâu|Kính)\b', out[-1])
        if out and ((len(out[-1]) < 12 and not out[-1].endswith(('.', '?', '!'))) or voc):
            out[-1] = out[-1] + ' ' + p
        else:
            out.append(p)
    return out

# ---------- dữ liệu một bài (n = mã bài SuttaCentral, ví dụ 'mn10', 'sn12.2', 'thag1.1') ----------
def sutta(n):
    P = [(k, t.strip()) for k, t in pli(n)]
    V = vi_units(n)
    A = anchors(n)
    pidx = {k: i for i, (k, _) in enumerate(P)}
    # câu Việt kèm chỉ số đoạn
    VS = []  # (unit index, sentence, is_heading)
    for i, u in enumerate(V):
        if u['tag'] in ('h1', 'h2', 'h3', 'h4'):
            VS.append((i, u['text'], True))
        else:
            for s in vi_sentences(u['text']):
                VS.append((i, s, False))
    # khối theo mốc
    pcut = [0] + [pidx[s] for _, _, s in A] + [len(P)]
    vfirst = {}
    for j, (i, _, _) in enumerate(VS):
        vfirst.setdefault(i, j)
    vcut = [0] + [vfirst[i] for _, i, _ in A] + [len(VS)]
    blocks = []
    for b in range(len(pcut) - 1):
        blocks.append((list(range(pcut[b], pcut[b + 1])), list(range(vcut[b], vcut[b + 1]))))
    return P, VS, blocks

# ---------- IBM Model 1 hai chiều ----------
def train_model1(pairs, iters=6, keep=1e-4):
    """IBM Model 1, t(chữ đích | chữ nguồn), tính bằng ma trận numpy (nhanh hơn bản từ điển nhiều lần).
    Trả về từ điển {(đích, nguồn): xác suất} chỉ gồm các giá trị ≥ keep; giá trị nhỏ hơn coi như 1e-6."""
    import numpy as np
    sv = {}; tv = {}
    for src, tgt in pairs:
        for x in src: sv.setdefault(x, len(sv))
        for w in tgt: tv.setdefault(w, len(tv))
    NUL = len(sv)
    P = [(np.array([sv[x] for x in src] + [NUL], dtype=np.int64), np.array([tv[w] for w in tgt], dtype=np.int64)) for src, tgt in pairs]
    t = np.full((len(tv), NUL + 1), 1e-3, dtype=np.float32)
    for it in range(iters):
        cnt = np.zeros_like(t)
        for s, w in P:
            sub = t[np.ix_(w, s)]
            sub /= sub.sum(1, keepdims=True)
            np.add.at(cnt, (w[:, None], s[None, :]), sub)
        tot = cnt.sum(0, keepdims=True); tot[tot == 0] = 1
        t = cnt / tot
    inv_s = {i: x for x, i in sv.items()}; inv_s[NUL] = '<null>'; inv_t = {i: w for w, i in tv.items()}
    r, c = np.nonzero(t >= keep)
    return {(inv_t[a], inv_s[b]): float(t[a, b]) for a, b in zip(r.tolist(), c.tolist())}

def training_pairs(ns, maxp=400, maxv=800):
    """Cặp huấn luyện: các khối giữa hai mốc (hoặc cả bài ngắn không có mốc)."""
    pv, LR = [], []
    for n in ns:
        P, VS, blocks = sutta(n)
        for pb, vb in blocks:
            pt = [w for i in pb for w in ptoks(P[i][1])]
            vt = [w for j in vb for w in vtoks(VS[j][1]) if not VS[j][2]]
            if 0 < len(pt) <= maxp and 0 < len(vt) <= maxv:
                pv.append((pt, vt)); LR.append((sum(len(P[i][1]) for i in pb), sum(len(VS[j][1]) for j in vb)))
    return pv, LR

def build_from_pairs(pv, LR):
    vp = [(v, p) for p, v in pv]
    t_vp = collections.defaultdict(lambda: 1e-6, train_model1(pv)); t_pv = collections.defaultdict(lambda: 1e-6, train_model1(vp))
    lr = [math.log(v / p) for p, v in LR if p > 40 and v > 40]
    mu = sum(lr) / len(lr); sd = (sum((x - mu) ** 2 for x in lr) / len(lr)) ** .5
    uv = collections.Counter(w for _, v in pv for w in v); up = collections.Counter(w for p, _ in pv for w in p)
    return dict(t_vp=t_vp, t_pv=t_pv, mu=mu, sd=sd, uv=uv, up=up, Nv=sum(uv.values()), Np=sum(up.values()))

def build_models(ns):
    return build_from_pairs(*training_pairs(ns))

# ---------- lược văn ----------
# Một cột lược ("…", "pe", "như trên") thì hai bên dài ngắn khác nhau là chuyện thường: giảm phạt độ dài,
# để đoạn lược không đẩy câu sang các đoạn lành lặn bên cạnh.
ELIDED = re.compile(r'…|\.\.\.|\bpe\b|[Nn]hư trên')
ELIDED_LEN = 0.4     # phần phạt độ dài còn giữ ở cặp có dấu lược

# ---------- điểm một cặp ----------
BEADS = [(1, 1), (1, 0), (0, 1), (2, 1), (1, 2), (3, 1), (2, 2), (4, 1), (1, 3), (5, 1), (3, 2), (6, 1), (2, 3)]
PRIOR = {(1, 1): 0, (1, 0): -4.5, (0, 1): -5.5, (2, 1): -.6, (1, 2): -1.2, (3, 1): -1.2, (2, 2): -2.2,
         (4, 1): -1.8, (1, 3): -2.6, (5, 1): -2.4, (3, 2): -2.6, (6, 1): -3.0, (2, 3): -3.4}

def assoc(M, pt, vt):
    """Lợi ích từ vựng: log t so với đường nền tần suất đơn, cộng hai chiều, chặn dưới 0 từng chữ."""
    if not pt or not vt: return 0.0
    g = 0.0
    for w in vt:
        s = sum(M['t_vp'][(w, x)] for x in pt) / (len(pt) + 1)
        base = (M['uv'][w] + 1) / M['Nv']
        g += max(-1.0, math.log((s + 1e-9) / base))   # chữ Việt không có chỗ dựa bên Pāli thì bị trừ điểm
    for x in pt:
        s = sum(M['t_pv'][(x, w)] for w in vt) / (len(vt) + 1)
        base = (M['up'][x] + 1) / M['Np']
        g += max(-1.0, math.log((s + 1e-9) / base))
    return g / 6.0

_PT = {}; _VT = {}; _CTX = {}

def _rows(M, key):
    """Chỉ mục hàng của bảng t: chữ đích -> {chữ nguồn: xác suất} (dựng một lần cho mỗi mô hình)."""
    k = '_rows_' + key
    if k not in M:
        r = collections.defaultdict(dict)
        for (w, x), p in M[key].items(): r[w][x] = p
        M[k] = r
    return M[k]

class Ctx:
    """Tính sẵn điểm từ vựng của một bài bằng numpy, để mỗi cặp ứng viên chỉ tốn vài phép cộng.
    Kết quả giống hệt assoc(): Σ_w max(-1, log(Σ_x t(w|x)/(|pt|+1) / nền(w))) hai chiều, chia 6."""
    def __init__(self, M, P, VS, lo, hi, pad=8):
        import numpy as np
        self.np = np
        pt = [ptoks(t) for _, t in P]; vt = [vtoks(x[1]) if not x[2] else [] for x in VS]
        self.cp = np.cumsum([0] + [len(x) for x in pt]); self.cv = np.cumsum([0] + [len(x) for x in vt])
        m, n = len(P), len(VS)
        # cửa sổ: cặp kết thúc ở (i, j), kích thước tối đa 6 × 6, chỉ hỏi segment [i-6, i) và câu [j-6, j)
        K = 6
        ilo = [m] * n; ihi = [0] * n
        for i in range(m + 1):
            for jj in range(max(0, lo[i] - K), min(n, hi[i])):
                if i - K < ilo[jj]: ilo[jj] = max(0, i - K)
                if i > ihi[jj]: ihi[jj] = i
        jlo = [n] * m; jhi = [0] * m
        for i in range(1, m + 1):
            for ii in range(max(0, i - K), i):
                if lo[i] - K < jlo[ii]: jlo[ii] = max(0, lo[i] - K)
                if hi[i] > jhi[ii]: jhi[ii] = min(n, hi[i])
        self.side_v = self._side(M, 't_vp', 'uv', 'Nv', vt, pt, [(ilo[j], max(ilo[j], ihi[j])) for j in range(n)])
        self.side_p = self._side(M, 't_pv', 'up', 'Np', pt, vt, [(jlo[i], max(jlo[i], jhi[i])) for i in range(m)])
    def _side(self, M, key, ukey, nkey, tgt, src, win):
        np = self.np
        rows = _rows(M, key); U = M[ukey]; N = M[nkey]
        sv = {}
        for toks in src:
            for x in toks: sv.setdefault(x, len(sv))
        cnt = np.zeros((len(sv) + 1, len(src)), dtype=np.float32)
        for i, toks in enumerate(src):
            for x in toks: cnt[sv[x], i] += 1
        tv = {}
        for toks in tgt:
            for w in toks: tv.setdefault(w, len(tv))
        T = np.full((len(tv), len(sv) + 1), 1e-6, dtype=np.float32)
        for w, a in tv.items():
            for x, p in rows.get(w, {}).items():
                b = sv.get(x)
                if b is not None: T[a, b] = p
        out = []
        for j, toks in enumerate(tgt):
            a, b = win[j]
            if not toks or b <= a:
                out.append(None); continue
            ids = np.array([tv[w] for w in toks])
            S = T[ids] @ cnt[:, a:b]                       # (số chữ của câu j) × (số đơn vị trong cửa sổ)
            C = np.concatenate([np.zeros((len(toks), 1), np.float32), np.cumsum(S, 1)], 1)
            lb = np.log(np.array([(U[w] + 1) / N for w in toks], dtype=np.float64))
            out.append((a, b, C, lb))
        return out
    def _part(self, side, units, s0, s1, ntok):
        np = self.np; g = 0.0
        for j in units:
            e = side[j]
            if e is None: continue
            a, b, C, lb = e
            if s0 < a or s1 > b: return None
            s = (C[:, s1 - a] - C[:, s0 - a]) / (ntok + 1)
            g += float(np.maximum(-1.0, np.log(s + 1e-9) - lb).sum())
        return g
    def assoc(self, p0, p1, v0, v1):
        npt = int(self.cp[p1] - self.cp[p0]); nvt = int(self.cv[v1] - self.cv[v0])
        if not npt or not nvt: return 0.0
        gv = self._part(self.side_v, range(v0, v1), p0, p1, npt)
        gp = self._part(self.side_p, range(p0, p1), v0, v1, nvt)
        if gv is None or gp is None: return None
        return (gv + gp) / 6.0
def _pt(P, i):
    k = (id(P), i)
    if k not in _PT: _PT[k] = ptoks(P[i][1])
    return _PT[k]
def _vt(VS, j):
    k = (id(VS), j)
    if k not in _VT: _VT[k] = vtoks(VS[j][1])
    return _VT[k]

def bead_score(M, P, VS, pi, vj):
    ptx = ' '.join(P[i][1] for i in pi); vtx = ' '.join(VS[j][1] for j in vj)
    k = (len(pi), len(vj))
    if k == (1, 0):  # đoạn Pāli không có câu Việt: tiêu đề, "…pe…", lời mở đầu
        key = P[pi[0]][0].split(':')[1]
        if key.startswith('0.') or key.endswith('.0') or '.0.' in key or re.fullmatch(r'[\s…pe.]+', ptx.replace('…', ' ')):
            return -0.5
        return PRIOR[k] - len(ptx) / 120
    if k == (0, 1):
        if VS[vj[0]][2]: return -0.5   # tiêu đề Việt không cần cặp
        return PRIOR[k] - len(vtx) / 90
    ishead = lambda i: (lambda k: k.startswith('0.') or k.endswith('.0') or '.0.' in k)(P[i][0].split(':')[1])
    if len(pi) > 1 and any(ishead(i) for i in pi): return -50.0   # tiêu đề Pāli không gộp với lời kinh
    if len(vj) > 1 and any(VS[j][2] for j in vj): return -50.0
    if any(VS[j][2] for j in vj):   # tiêu đề Việt chỉ ghép với tiêu đề Pāli
        ok = all(ishead(i) for i in pi)
        return (1.0 if ok else -12.0) + PRIOR.get(k, -4)
    s = PRIOR[k]
    # độ dài (Gale–Church trên log tỉ lệ)
    lp, lv = max(len(ptx), 1), max(len(vtx), 1)
    z = (math.log(lv / lp) - M['mu']) / M['sd']
    s -= 0.5 * z * z * (ELIDED_LEN if ELIDED.search(ptx) or ELIDED.search(vtx) else 1.0)
    # từ vựng
    cx = _CTX.get((id(P), id(VS)))
    g = cx.assoc(pi[0], pi[-1] + 1, vj[0], vj[-1] + 1) if cx else None
    s += g if g is not None else assoc(M, [w for i in pi for w in _pt(P, i)], [w for j in vj for w in _vt(VS, j)])
    # tên riêng / chữ Pāli giữ nguyên
    pn = {w for i in pi for w in _pt(P, i)}; vn = names_vi(vtx)
    s += 1.5 * len(pn & vn) - 0.8 * len(vn - pn)
    # số
    if set(NUM.findall(vtx)) - set(NUM.findall(ptx)) and not NUM.findall(ptx): s -= .3
    # lời nói trực tiếp: câu Việt mở bằng gạch/ngoặc ↔ đoạn Pāli mở ngoặc “ ‘
    vs0 = re.match(r'^\s*[-—–“"]', VS[vj[0]][1]) is not None
    ps0 = re.match(r'^\s*[“‘"]', P[pi[0]][1]) is not None
    s += .8 if (vs0 and ps0) else (-.4 if vs0 != ps0 else 0)
    # câu hỏi
    if ('?' in vtx) != ('?' in ptx): s -= .7
    return s

# ---------- DP + forward–backward trong một khối ----------
def align_block(M, P, VS, pb, vb, T=1.0):
    m, n = len(pb), len(vb)
    NEG = -1e18
    best = [[NEG] * (n + 1) for _ in range(m + 1)]; back = [[None] * (n + 1) for _ in range(m + 1)]
    fwd = [[NEG] * (n + 1) for _ in range(m + 1)]
    best[0][0] = 0; fwd[0][0] = 0
    sc = {}
    def S(i, j, a, b):
        key = (i, j, a, b)
        if key not in sc:
            sc[key] = bead_score(M, P, VS, pb[i - a:i], vb[j - b:j])
        return sc[key]
    def lse(a, b):
        if a < b: a, b = b, a
        return a if b <= NEG / 2 else a + math.log1p(math.exp(b - a))
    for i in range(m + 1):
        for j in range(n + 1):
            if i == j == 0: continue
            for a, b in BEADS:
                if a <= i and b <= j and best[i - a][j - b] > NEG / 2:
                    s = S(i, j, a, b)
                    v = best[i - a][j - b] + s
                    if v > best[i][j]: best[i][j] = v; back[i][j] = (a, b)
                    fwd[i][j] = lse(fwd[i][j], fwd[i - a][j - b] + s / T)
    bwd = [[NEG] * (n + 1) for _ in range(m + 1)]; bwd[m][n] = 0
    for i in range(m, -1, -1):
        for j in range(n, -1, -1):
            if i == m and j == n: continue
            for a, b in BEADS:
                if i + a <= m and j + b <= n and bwd[i + a][j + b] > NEG / 2 and (i + a, j + b, a, b) in sc:
                    bwd[i][j] = lse(bwd[i][j], sc[(i + a, j + b, a, b)] / T + bwd[i + a][j + b])
    Z = fwd[m][n]
    out = []; i, j = m, n
    while i or j:
        a, b = back[i][j]
        post = math.exp(fwd[i - a][j - b] + sc[(i, j, a, b)] / T + bwd[i][j] - Z)
        out.append((pb[i - a:i], vb[j - b:j], sc[(i, j, a, b)], post))
        i, j = i - a, j - b
    return out[::-1]

def pli_paras(n, P):
    """Chỉ số segment Pāli mở đầu mỗi đoạn (theo khuôn HTML của nguồn: <p>, <h…>, <blockquote>)."""
    from load import pli_html
    h = pli_html(n); out = [0]
    for i, (k, _) in enumerate(P):
        if i and re.search(r"<(p|h\d|blockquote|li)\b", h.get(k, "")): out.append(i)
    return out

def para_anchors(M, n, P, VS, keep=0.95):
    """Ghép thô cấp đoạn (đoạn Pāli ↔ đoạn Việt) để có thêm mốc cho bài dài không có mốc PTS.
    Chỉ giữ ranh giới máy chắc ≥ keep. Trả về list (khoá, chỉ số đoạn Việt, segid Pāli) như anchors()."""
    ps = pli_paras(n, P) + [len(P)]
    PP = [(P[ps[k]][0], ' '.join(t for _, t in P[ps[k]:ps[k + 1]])) for k in range(len(ps) - 1)]
    us = []
    for j, (u, _, _) in enumerate(VS):
        if not us or us[-1][0] != u: us.append((u, j))
    us.append((None, len(VS)))
    VV = [(us[k][0], ' '.join(VS[j][1] for j in range(us[k][1], us[k + 1][1])), VS[us[k][1]][2]) for k in range(len(us) - 1)]
    m, nv = len(PP), len(VV)
    cv = [0]
    for _, t, _ in VV: cv.append(cv[-1] + len(t))
    cp = [0]
    for _, t in PP: cp.append(cp[-1] + len(t))
    import bisect
    W = max(10, nv // 8)
    lo = [0] * (m + 1); hi = [nv] * (m + 1)
    for i in range(1, m):
        e = bisect.bisect_left(cv, cp[i] / max(1, cp[m]) * cv[nv]); lo[i] = max(0, e - W); hi[i] = min(nv, e + W)
    lo[m] = hi[m] = nv
    _PT.clear(); _VT.clear()
    try:
        res = align_band(M, PP, VV, lo, hi)
    except KeyError:
        return []
    out = []; i = j = 0
    for pi, vj, s, post, cut in res:
        i += len(pi); j += len(vj)
        if cut >= keep and i < m and j < nv and pi and vj:
            out.append(("para", VV[j][0], PP[i][0]))
    _PT.clear(); _VT.clear()
    return out

def align(M, n):
    """Quy hoạch động trên cả bài, trong dải giới hạn bởi mốc PTS; mốc được phép lệch ±1 đoạn Việt
    (bản Việt đôi khi đặt số PTS sớm/muộn một đoạn)."""
    _PT.clear(); _VT.clear()   # bộ nhớ tạm theo id() của danh sách: phải xoá giữa hai bài, kẻo id cũ bị dùng lại
    P, VS, blocks = sutta(n)
    V = vi_units(n); A = anchors(n)
    if not A and len(P) > 60:   # bài dài không có mốc chung: lấy mốc từ lượt ghép thô cấp đoạn
        A = para_anchors(M, n, P, VS)
        _PT.clear(); _VT.clear()
    pidx = {k: i for i, (k, _) in enumerate(P)}
    ustart = {}
    for j, (u, _, _) in enumerate(VS): ustart.setdefault(u, j)
    def us(u):
        while u not in ustart and u < len(V): u += 1
        return ustart.get(u, len(VS))
    # mỗi mốc: segment Pāli pi, và khoảng câu Việt cho phép [lo, hi]
    marks = [(0, 0, 0)] + [(pidx[s], us(max(u - 1, 0)), us(u + 2)) for _, u, s in A] + [(len(P), len(VS), len(VS))]
    lo = [0] * (len(P) + 1); hi = [len(VS)] * (len(P) + 1)
    for k in range(len(marks) - 1):
        a, alo, ahi = marks[k]; b, blo, bhi = marks[k + 1]
        for i in range(a, b + 1):
            lo[i] = max(lo[i] if i != a else 0, alo) if i != a else alo
            hi[i] = bhi if i != b else bhi
        lo[a] = alo; hi[a] = ahi
    lo[len(P)] = hi[len(P)] = len(VS)
    # dải chéo: trong khoảng giữa hai mốc, vị trí câu Việt dự kiến nội suy theo độ dài chữ; cho lệch ±W câu
    cp = [0]
    for _, t in P: cp.append(cp[-1] + len(t))
    cv = [0]
    for _, t, _ in VS: cv.append(cv[-1] + len(t))
    import bisect
    for k in range(len(marks) - 1):
        a, alo, _ = marks[k]; b, blo, _ = marks[k + 1]
        if b - a < 8: continue
        W = max(12, (blo - alo) // 6)
        for i in range(a + 1, b):
            f = (cp[i] - cp[a]) / max(1, cp[b] - cp[a])
            target = cv[alo] + f * (cv[blo] - cv[alo])
            e = bisect.bisect_left(cv, target)
            lo[i] = max(lo[i], e - W); hi[i] = min(hi[i], e + W)
    try:
        rows = align_band(M, P, VS, lo, hi)
    except KeyError:   # dải quá hẹp, không có đường đi tới cuối bài: nới dải gấp ba rồi bỏ hẳn dải nếu vẫn không được
        try:
            lo2 = [max(0, x - 3 * (h - x) - 24) for x, h in zip(lo, hi)]; hi2 = [min(len(VS), h + 3 * (h - x) + 24) for x, h in zip(lo, hi)]
            lo2[0] = 0; lo2[-1] = hi2[-1] = len(VS)
            rows = align_band(M, P, VS, lo2, hi2)
        except KeyError:
            rows = align_band(M, P, VS, [0] * len(P) + [len(VS)], [len(VS)] * (len(P) + 1))
    return P, VS, rows

def align_band(M, P, VS, lo, hi, T=1.0):
    _CTX.clear(); _CTX[(id(P), id(VS))] = Ctx(M, P, VS, lo, hi)
    try:
        return _align_band(M, P, VS, lo, hi, T)
    finally:
        _CTX.clear()

def _align_band(M, P, VS, lo, hi, T=1.0):
    m, n = len(P), len(VS)
    NEG = -1e18
    best = [dict() for _ in range(m + 1)]; back = [dict() for _ in range(m + 1)]; fwd = [dict() for _ in range(m + 1)]
    best[0][0] = 0.0; fwd[0][0] = 0.0
    sc = {}
    def lse(a, b):
        if a < b: a, b = b, a
        return a if b <= NEG / 2 else a + math.log1p(math.exp(b - a))
    for i in range(m + 1):
        for j in range(lo[i], hi[i] + 1):
            if i == j == 0: continue
            bv = NEG; bk = None; fv = NEG
            for a, b in BEADS:
                if a > i or b > j: continue
                pv = best[i - a].get(j - b)
                if pv is None: continue
                key = (i, j, a, b)
                s = sc.get(key)
                if s is None:
                    s = sc[key] = bead_score(M, P, VS, list(range(i - a, i)), list(range(j - b, j)))
                if pv + s > bv: bv = pv + s; bk = (a, b)
                fv = lse(fv, fwd[i - a][j - b] + s / T)
            if bk: best[i][j] = bv; back[i][j] = bk; fwd[i][j] = fv
    bwd = [dict() for _ in range(m + 1)]; bwd[m][n] = 0.0
    for i in range(m, -1, -1):
        for j in sorted(fwd[i], reverse=True):
            if i == m and j == n: continue
            v = NEG
            for a, b in BEADS:
                key = (i + a, j + b, a, b)
                if key in sc and (j + b) in bwd[i + a]:
                    v = lse(v, sc[key] / T + bwd[i + a][j + b])
            if v > NEG / 2: bwd[i][j] = v
    Z = fwd[m][n]
    out = []; i, j = m, n
    while i or j:
        a, b = back[i][j]
        post = math.exp(min(0.0, fwd[i - a][j - b] + sc[(i, j, a, b)] / T + bwd[i][j] - Z))
        cut = math.exp(min(0.0, fwd[i][j] + bwd[i][j] - Z))   # xác suất có ranh giới đúng tại (i, j)
        out.append((list(range(i - a, i)), list(range(j - b, j)), sc[(i, j, a, b)], post, cut))
        i, j = i - a, j - b
    return out[::-1]
