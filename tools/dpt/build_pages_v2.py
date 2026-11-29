# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
# DhammaPāṭha — dựng lại cột kinh của 34 trang Trường Bộ từ kết quả ghép đoạn v2 (aligned_v2.json).
# Giữ nguyên khuôn trang đang có (đầu trang, cây, tiêu đề, phân trang); chỉ thay phần các đoạn kinh.
# Một hàng = một đoạn của chính bản dịch HT Thích Minh Châu (ngắt theo người dịch, không ngắt tuỳ tiện);
# phần Pāli của hàng = các segment đã ghép với các câu trong đoạn ấy. Mỗi câu/segment mang data-b
# để rê chuột vào câu bên này thì câu tương ứng bên kia sáng lên.
import json, re, html, sys
WEB = sys.argv[1]; ALN = sys.argv[2]; VER = sys.argv[3] if len(sys.argv) > 3 else "20261129a"
SRCMAN = json.load(open(sys.argv[4])) if len(sys.argv) > 4 else {}   # sources.json do dpt_fetch.py ghi
TH = 0.5
esc = lambda s: html.escape(str(s), quote=True)
D = json.load(open(ALN))

def ishead(k):
    k = k.split(':')[1]; return k.startswith('0.') or k.endswith('.0') or '.0.' in k

CUT = 0.6   # chỉ ngắt giữa hai cặp khi máy chắc ≥ 60% rằng ranh giới ở đúng chỗ; không chắc thì gộp lại

def units(beads):
    """Gộp các cặp liền nhau khi ranh giới giữa chúng không chắc chắn."""
    out = []
    for r in beads:
        if out and out[-1]['cut'] < CUT:
            u = out[-1]
            u['p'] = u['p'] + r['p']; u['pali_parts'] = u['pali_parts'] + r['pali_parts']; u['vi_parts'] = u['vi_parts'] + r['vi_parts']; u['pali'] = (u['pali'] + ' ' + r['pali']).strip(); u['vi'] = (u['vi'] + ' ' + r['vi']).strip()
            u['vu'] = sorted(set(u['vu']) | set(r['vu'])); u['n'] += 1; u['cut'] = r['cut']
            u['post'] = min(u['post'], r['post']) if r['pali'] and r['vi'] else u['post']
            u['merged'] = True
        else:
            out.append(dict(r, n=1, merged=False))
    for u in out:
        # sau khi gộp, xác suất của cả cụm = xác suất hai ranh giới ngoài đều đúng
        u['conf'] = u['cut']
    return out

for n in range(1, 35):
    rows = units(D[str(n)])
    # gom các cặp thành hàng theo đoạn Việt; cặp không có câu Việt đi theo hàng kế cận
    groups = []
    for b, r in enumerate(rows):
        r['b'] = b
        vu = r['vu']
        glen = sum(len(x['vi']) + len(x['pali']) for x in groups[-1]['beads']) if groups else 0
        if groups and glen > 1400 and groups[-1]['beads'][-1]['cut'] >= 0.9:
            groups.append({'vu': list(vu), 'beads': [r]}); continue   # đoạn Việt quá dài: xuống hàng ở ranh giới chắc chắn
        if groups and vu and set(vu) & set(groups[-1]['vu']):
            groups[-1]['beads'].append(r); groups[-1]['vu'] = sorted(set(groups[-1]['vu']) | set(vu)); continue
        if groups and not vu and r['p'] and not all(ishead(k) for k in r['p']) and groups[-1]['vu']:
            groups[-1]['beads'].append(r); continue   # đoạn Pāli lẻ (ví dụ …pe…) theo đoạn trước
        groups.append({'vu': list(vu), 'beads': [r]})
    out = []
    for g in groups:
        ps = [k for r in g['beads'] for k in r['p']]
        lab = (ps[0].split(':')[1] + ('–' + ps[-1].split(':')[1] if len(ps) > 1 else '')) if ps else '—'
        pal, vi, flags = [], [], set()
        for r in g['beads']:
            big = len(r['p']) > 8 or len(r['vi']) > 900
            weak = r['score'] < 1.0 and len(r['pali']) > 25 and not r['merged']   # từ vựng hai bên ít khớp
            low = bool(r['pali'] and r['vi']) and (big or weak or (r['post'] < TH and not r['merged']))
            cls = 's low' if low else 's'
            tip = f' title="Máy chưa chắc ranh giới câu ở cụm này"' if low else ''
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
        out.append(f'<p class="para pali" lang="pi"><span class="n">{esc(lab)}</span>{" ".join(pal)}</p>\n'
                   f'<p class="para" lang="vi"><span class="n">{esc(lab)}</span>{" ".join(vi)}</p>\n'
                   f'<p class="para"><span class="ph">{st}</span></p>')
    f = f'{WEB}/dpt/dn{n}/index.html'
    p = open(f).read()
    p, k = re.subn(r'(<div class="col-h ok">.*?</div>\n).*?(\n</div>\n\n<nav class="pager")',
                   lambda m: m.group(1) + '\n'.join(out) + m.group(2), p, count=1, flags=re.S)
    assert k == 1
    m = SRCMAN.get(f'dn{n}')
    if m:
        L = m['label']; pub = m['public']
        src = (f'<p class="src">Nguồn Pāli: <a href="{esc(pub["pli_page"])}" rel="noopener">{esc(L["pli"]["vi"])}</a>. '
               f'Nguồn Việt: <a href="{esc(pub["vi_page"])}" rel="noopener">{esc(L["vi"]["vi"])}</a>. '
               f'Cả hai được máy lấy tự động từ kho dữ liệu của nguồn; mã bài và mã đoạn theo SuttaCentral.</p>')
        p, k2 = re.subn(r'<p class="src">.*?</p>', lambda _m: src, p, count=1, flags=re.S)
        assert k2 == 1
    p = re.sub(r'/assets/dpt\.css\?v=\w+', f'/assets/dpt.css?v={VER}', p)
    if 'dpt.js' not in p:
        p = p.replace('</body>', f'<script src="/assets/dpt.js?v={VER}" defer></script>\n</body>', 1)
    else:
        p = re.sub(r'/assets/dpt\.js\?v=\w+', f'/assets/dpt.js?v={VER}', p)
    open(f, 'w').write(p)
    nl = sum(1 for g in out if 'cần xem' in g)
    print(n, len(rows), 'cặp', len(out), 'hàng', nl, 'hàng cần xem')
