import json,itertools,statistics as st,csv,collections,os
J=[];[J.extend(json.load(open(f'out/part-{i}.json'))) for i in range(5)]
HO='2025-11-28'; YB=['2021-11-28','2022-11-28','2023-11-28','2024-11-28','2025-11-28','2026-12-31']
def year(d):
    for k in range(5):
        if YB[k]<=d<YB[k+1]: return k
def M(tr):
    n=len(tr); net=sum(u for _,u in tr)
    gw=sum(u for _,u in tr if u>0); gl=-sum(u for _,u in tr if u<0)
    daily=collections.defaultdict(float)
    for d,u in tr: daily[d]+=u
    eq=pk=dd=0
    for d in sorted(daily): eq+=daily[d]; pk=max(pk,eq); dd=max(dd,pk-eq)
    best=max(daily.values()) if daily else 0
    yrs=[0.0]*5; yn=[0]*5
    for d,u in tr: k=year(d); yrs[k]+=u; yn[k]+=1
    pre=[(d,u) for d,u in tr if d<HO]; ho=[(d,u) for d,u in tr if d>=HO]
    return dict(n=n,net=round(net),pf=round(gw/gl,2) if gl else 99,maxdd=round(dd),stress=round(net-2.5*n),nobest=round(net-best),
        pre_n=len(pre),pre_net=round(sum(u for _,u in pre)),ho_n=len(ho),ho_net=round(sum(u for _,u in ho)),
        years=[round(y) for y in yrs],years_pos=sum(1 for y,c in zip(yrs,yn) if y>0),worstday=round(min(daily.values())) if daily else 0)
def parse(key): return dict(kv.split('=') for kv in key.split(';'))
fams=collections.defaultdict(list)
for j in J: j['m']=M(j['trades']); fams[j['id']].append(j)
def neighbours(j,rows):
    p=parse(j['key']); out=[]
    grid=collections.defaultdict(list)
    for r in rows:
        for k,v in parse(r['key']).items():
            if v not in grid[k]: grid[k].append(v)
    def num(v):
        try: return float(v)
        except: return v
    for k in grid: grid[k].sort(key=lambda v:(isinstance(num(v),str),num(v) if not isinstance(num(v),str) else 0, str(v)))
    by={r['key']:r for r in rows}
    for k,vals in grid.items():
        i=vals.index(p[k])
        for jx in (i-1,i+1):
            if 0<=jx<len(vals):
                q=dict(p); q[k]=vals[jx]; kk=';'.join(f'{a}={b}' for a,b in q.items())
                if kk in by: out.append(by[kk])
    return out
def pbo(rows,blocks=8):
    days=sorted({d for r in rows for d,_ in r['trades']})
    if len(rows)<2 or not days: return None
    bo={d:min(blocks-1,i*blocks//len(days)) for i,d in enumerate(days)}
    mat=[[0.0]*blocks for _ in rows]
    for i,r in enumerate(rows):
        for d,u in r['trades']: mat[i][bo[d]]+=u
    below=0; combos=list(itertools.combinations(range(blocks),blocks//2))
    for c in combos:
        s=set(c); isv=[sum(x for j,x in enumerate(row) if j in s) for row in mat]; os_=[sum(x for j,x in enumerate(row) if j not in s) for row in mat]
        b=max(range(len(rows)),key=lambda i:isv[i]); v=os_[b]
        lower=sum(1 for x in os_ if x<v); same=sum(1 for x in os_ if x==v)
        if (lower+0.5*same)/len(os_)<0.5: below+=1
    return below/len(combos)
def wf(rows):
    tot=0; seg=[]
    for k in range(1,5):
        prior=lambda r: sum(r['m']['years'][:k])
        best=max(rows,key=prior); seg.append(best['m']['years'][k]); tot+=best['m']['years'][k]
    return round(tot),[round(s) for s in seg]
def checks(m):
    r=[]
    if m['n']<100: r.append(f"only {m['n']} trades")
    if m['net']<=0: r.append(f"loses over 5 years ({m['net']:+,})")
    elif m['stress']<=0: r.append(f"gone with +$2.50/trade extra costs ({m['stress']:+,})")
    if m['ho_net']<=0: r.append(f"held-out year negative ({m['ho_net']:+,} over {m['ho_n']})")
    if m['nobest']<=0: r.append("negative without its best day")
    if m['years_pos']<3: r.append(f"only {m['years_pos']}/5 years positive")
    return r
rows_out=[];summary=[]
for fid,rows in fams.items():
    grp=rows[0]['group']
    for r in rows:
        m=r['m']; rows_out.append(dict(strategy=fid,group=grp,settings=r['key'],base=r['isBase'],**{k:(v if k!='years' else '|'.join(map(str,v))) for k,v in m.items()}))
    base=[r for r in rows if r['isBase']][0]
    if grp=='variation':
        cand=[r for r in rows if r['m']['pre_n']>=80] or rows
        sel=max(cand,key=lambda r:r['m']['pre_net'])
    else: sel=base
    nb=neighbours(sel,rows) if len(rows)>1 else []
    reasons=checks(sel['m'])
    nbho=st.median([x['m']['ho_net'] for x in nb]) if nb else None
    nbnet=st.median([x['m']['net'] for x in nb]) if nb else None
    P=pbo(rows) if len(rows)>1 else None
    W=wf(rows) if len(rows)>1 else (None,None)
    if nb and (nbho<=0 or nbnet<=0): reasons.append(f"neighbours weak (median held-out {nbho:+,.0f}, 5-yr {nbnet:+,.0f})")
    if not nb and grp=='video' and not reasons: reasons.append("needs a neighbour grid before it can pass")
    if P is not None and P>0.5: reasons.append(f"PBO {P:.0%}")
    if W[0] is not None and W[0]<=0: reasons.append(f"yearly walk-forward of the best-so-far setting lost {W[0]:+,}")
    hop=sum(1 for r in rows if r['m']['ho_net']>0)
    summary.append(dict(strategy=fid,group=grp,variations=len(rows),selected=sel['key'],sel_n=sel['m']['n'],sel_net=sel['m']['net'],sel_pf=sel['m']['pf'],sel_ho_net=sel['m']['ho_net'],sel_ho_n=sel['m']['ho_n'],sel_nobest=sel['m']['nobest'],sel_maxdd=sel['m']['maxdd'],sel_years='|'.join(map(str,sel['m']['years'])),
        base_net=base['m']['net'],base_ho=base['m']['ho_net'],base_n=base['m']['n'],grid_ho_positive=f"{hop}/{len(rows)}",nb_med_ho=nbho,nb_med_net=nbnet,pbo=None if P is None else round(P,2),wf_net=W[0],wf_years='|'.join(map(str,W[1])) if W[1] else '',
        verdict='PASS' if not reasons else 'DISCARD',reason='; '.join(reasons)))
os.makedirs('res',exist_ok=True)
for name,data in [('all_variations.csv',rows_out),('strategy_summary.csv',summary)]:
    with open('res/'+name,'w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(data[0].keys())); w.writeheader(); w.writerows(data)
for s in summary: print(json.dumps(s))
