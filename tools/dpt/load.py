# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
import json, re, html as H
SRC='/home/claude/dpt/src'
def pli(n):
    d=json.load(open(f'{SRC}/pli/dn{n}.json')); return list(d.items())
def en(n):
    try: return json.load(open(f'{SRC}/en/dn{n}.json'))
    except: return {}
def vi(n):
    """Trả về list (sc_para:int|None, text, pts) theo đoạn <p> của bản HT Minh Châu."""
    h=open(f'{SRC}/vi/dn{n}.html').read()
    out=[]
    for m in re.finditer(r'<(p|h2|h3|blockquote)[^>]*>(.*?)</\1>',h,re.S):
        tag,body=m.groups()
        sc=re.findall(r"id='sc(\d+)'",body)
        txt=re.sub(r'<a class=.ref[^>]*>.*?</a>','',body)
        txt=H.unescape(re.sub(r'<[^>]+>','',txt)).strip()
        txt=re.sub(r'\s+',' ',txt)
        if not txt: continue
        out.append({'tag':tag,'sc':[int(x) for x in sc],'text':txt})
    return out
def para_of(segid):
    k=segid.split(':')[1]; return int(k.split('.')[0])

def vi_units(n):
    """Đoạn Việt theo thứ tự, mỗi đoạn kèm mốc PTS (khoá dạng bilara: 'c.a' hoặc 'a') nếu có."""
    h=open(f'{SRC}/vi/dn{n}.html').read()
    h=re.sub(r'<footer>.*?</footer>','',h,flags=re.S)   # lời ghi của người số hoá (không phải lời kinh) — bỏ
    three = any('.' in v for v in pli_pts(n).values())
    out=[]; ch=0; prev=10**9; title=None
    for m in re.finditer(r'<(p|h1|h2|h3|blockquote)[^>]*>(.*?)</\1>',h,re.S):
        tag,body=m.groups()
        pts=re.findall(r"id='pts-cs(\d+)(?:~(\d+))?'",body)
        keys=[]
        for a,b in pts:
            a=int(a)
            if a<prev: ch+=1
            prev=a
            keys.append(f'{ch}.{a}' if three else f'{a}')
        txt=re.sub(r'<a class=.ref[^>]*>.*?</a>','',body)
        txt=H.unescape(re.sub(r'<[^>]+>','',txt)).strip(); txt=re.sub(r'\s+',' ',txt)
        if not txt: continue
        out.append({'tag':tag,'pts':keys,'sc':[int(x) for x in re.findall(r"id='sc(\d+)'",body)],'text':txt})
    return out
def pli_pts(n):
    """segid -> khoá PTS (dạng '1.1' hoặc '1') ở segment mở đầu đoạn."""
    d=json.load(open(f'{SRC}/ref/dn{n}.json')); o={}
    for k,v in d.items():
        m=re.search(r'pts-cs([\d.]+)',v)
        if m: o[k]=m.group(1)
    return o

def anchors(n):
    """Cặp mốc PTS chung, giữ thứ tự (dãy con tăng dài nhất): list (khoá, chỉ số đoạn Việt, segid Pāli)."""
    V=vi_units(n); P=pli(n); idx={k:i for i,(k,_) in enumerate(P)}
    pp={v:k for k,v in pli_pts(n).items()}
    cand=[(k,i,pp[k]) for i,u in enumerate(V) for k in u['pts'] if k in pp]
    # LIS theo vị trí segment Pāli
    import bisect
    seq=[idx[s] for _,_,s in cand]; tails=[]; ti=[]; prev=[-1]*len(seq)
    for j,x in enumerate(seq):
        p=bisect.bisect_left(tails,x)
        if p==len(tails): tails.append(x); ti.append(j)
        else: tails[p]=x; ti[p]=j
        prev[j]=ti[p-1] if p else -1
    out=[]; j=ti[-1] if ti else -1
    while j>=0: out.append(cand[j]); j=prev[j]
    return out[::-1]
