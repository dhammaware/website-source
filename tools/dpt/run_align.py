# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
import pickle, collections, json, sys
import align as A
M=pickle.load(open('/home/claude/dpt/model1.pkl','rb'))
M['t_vp']=collections.defaultdict(lambda:1e-6,M['t_vp']); M['t_pv']=collections.defaultdict(lambda:1e-6,M['t_pv'])
ns=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else range(1,35)
allr={}
for n in ns:
    P,VS,res=A.align(M,n)
    rows=[]
    for pi,vj,s,post,cut in res:
        rows.append({'p':[P[i][0] for i in pi],'pali':' '.join(P[i][1] for i in pi),'vi':' '.join(VS[j][1] for j in vj),
                     'pali_parts':[P[i][1] for i in pi],'vi_parts':[VS[j][1] for j in vj],'vu':sorted({VS[j][0] for j in vj}),'score':round(s,2),'post':round(post,3),'cut':round(cut,3)})
    allr[n]=rows
    json.dump(allr,open('/home/claude/dpt/aligned_v2.json','w'),ensure_ascii=False)
    low=sum(1 for r in rows if r['post']<.6 and r['pali'] and r['vi'])
    print(n,len(rows),'low',low, file=sys.stderr)
json.dump(allr,open('/home/claude/dpt/aligned_v2.json','w'),ensure_ascii=False)
