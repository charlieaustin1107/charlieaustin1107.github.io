# Evening analysis: primary 2-year window (Charlie, 11 Dec 2026), decay checks, equity-curve quality, PBO + deflated Sharpe.
import json,itertools,statistics as st,csv,collections,os,math,glob,sys
from statistics import NormalDist
ND=NormalDist()
P0,HO,P1='2024-11-28','2026-05-28','2026-11-28'   # primary window, held-out start, end (exclusive)
OLD0='2021-11-28'
YB=['2021-11-28','2022-11-28','2023-11-28','2024-11-28','2025-11-28','2026-12-31']
DAYS=json.load(open('res/days.json'))            # every RTH session (days with no trade count as $0)
PDAYS=[d for d in DAYS if P0<=d<P1]
def win(tr,a,b): return [(d,u) for d,u in tr if a<=d<b]
def daily(tr,days):
    m=dict.fromkeys(days,0.0)
    for d,u in tr:
        if d in m: m[d]+=u
    return [m[d] for d in days]
def eqstats(tr,days):
    x=daily(tr,days); eq=[];s=0
    for v in x: s+=v; eq.append(s)
    pk=-1e18;dd=0;flat=0;longest=0;pkd=0
    for i,e in enumerate(eq):
        if e>pk: pk=e; pkd=i
        dd=max(dd,pk-e); longest=max(longest,i-pkd)
    n=len(eq)
    if n>2 and st.pstdev(eq)>0:
        xs=list(range(n)); mx=(n-1)/2; my=sum(eq)/n
        sxy=sum((a-mx)*(b-my) for a,b in zip(xs,eq)); sxx=sum((a-mx)**2 for a in xs); syy=sum((b-my)**2 for b in eq)
        r2=(sxy*sxy/(sxx*syy)) if syy>0 else 0; r2=r2 if sxy>0 else -r2
    else: r2=0
    sd=st.pstdev(x) if n>1 else 0; sh=(st.mean(x)/sd*math.sqrt(252)) if sd>0 else 0
    mon=collections.defaultdict(float)
    for d,v in zip(days,x): mon[d[:7]]+=v
    mp=sum(1 for v in mon.values() if v>0)/len(mon) if mon else 0
    return dict(maxdd=round(dd),r2=round(r2,3),sharpe=round(sh,2),flat_days=longest,pos_months=round(mp,2),net=round(s))
def M(tr):
    n=len(tr); net=sum(u for _,u in tr)
    gw=sum(u for _,u in tr if u>0); gl=-sum(u for _,u in tr if u<0)
    dd_=collections.defaultdict(float)
    for d,u in tr: dd_[d]+=u
    best=max(dd_.values()) if dd_ else 0
    top=sorted((u for _,u in tr),reverse=True)[:max(1,n//100)] if n else [0]
    return dict(n=n,net=round(net),pf=round(gw/gl,2) if gl else 99,nobest=round(net-best),notop1=round(net-sum(top)),stress=round(net-2.5*n),slip2=round(net-1.0*n))
def ym(tr):
    yrs=[0.0]*5
    for d,u in tr:
        for k in range(5):
            if YB[k]<=d<YB[k+1]: yrs[k]+=u
    return [round(y) for y in yrs]
def parse(key): return dict(kv.split('=',1) for kv in key.split(';'))
def neighbours(j,rows):
    p=parse(j['key']); grid=collections.defaultdict(list)
    for r in rows:
        for k,v in parse(r['key']).items():
            if v not in grid[k]: grid[k].append(v)
    def num(v):
        try: return (0,float(v),'')
        except: return (1,0,v)
    for k in grid: grid[k].sort(key=num)
    by={r['key']:r for r in rows}; out=[]
    for k,vals in grid.items():
        i=vals.index(p[k])
        for jx in (i-1,i+1):
            if 0<=jx<len(vals):
                q=dict(p); q[k]=vals[jx]; kk=';'.join(f'{a}={b}' for a,b in q.items())
                if kk in by: out.append(by[kk])
    return out
def pbo(rows,blocks=8):
    if len(rows)<2: return None
    bo={d:min(blocks-1,i*blocks//len(PDAYS)) for i,d in enumerate(PDAYS)}
    mat=[[0.0]*blocks for _ in rows]
    for i,r in enumerate(rows):
        for d,u in r['trades']:
            if d in bo: mat[i][bo[d]]+=u
    below=0; combos=list(itertools.combinations(range(blocks),blocks//2))
    for c in combos:
        s=set(c); isv=[sum(x for j,x in enumerate(row) if j in s) for row in mat]; os_=[sum(x for j,x in enumerate(row) if j not in s) for row in mat]
        b=max(range(len(rows)),key=lambda i:isv[i]); v=os_[b]
        lower=sum(1 for x in os_ if x<v); same=sum(1 for x in os_ if x==v)-1
        if (lower+0.5*same)/max(1,len(os_)-1)<0.5: below+=1
    return below/len(combos)
WF=[('2024-11-28','2025-05-28','2025-08-28'),('2025-02-28','2025-08-28','2025-11-28'),('2025-05-28','2025-11-28','2026-02-28'),
    ('2025-08-28','2026-02-28','2026-05-28'),('2025-11-28','2026-05-28','2026-08-28'),('2026-02-28','2026-08-28','2026-11-28')]
def wf(rows):
    tot=0; seg=[]
    for a,b,c in WF:
        best=max(rows,key=lambda r: sum(u for d,u in r['trades'] if a<=d<b))
        v=sum(u for d,u in best['trades'] if b<=d<c); seg.append(round(v)); tot+=v
    return round(tot),seg
def dsr(sel,rows,N):
    # deflated Sharpe (Bailey & Lopez de Prado 2014) on daily P&L over the primary window; N = number of settings tried
    x=daily(sel['trades'],PDAYS); T=len(x); sd=st.pstdev(x)
    if sd==0 or T<30: return 0.0,0.0
    sr=st.mean(x)/sd; m=st.mean(x)
    sk=sum(((v-m)/sd)**3 for v in x)/T; ku=sum(((v-m)/sd)**4 for v in x)/T
    srs=[]
    for r in rows:
        y=daily(r['trades'],PDAYS); s=st.pstdev(y); srs.append(st.mean(y)/s if s>0 else 0)
    vs=st.pvariance(srs) if len(srs)>1 else (1/T)
    vs=max(vs,1e-12); g=0.5772156649
    if N<2: sr0=0
    else: sr0=math.sqrt(vs)*((1-g)*ND.inv_cdf(1-1/N)+g*ND.inv_cdf(1-1/(N*math.e)))
    den=math.sqrt(max(1e-9,1-sk*sr+(ku-1)/4*sr*sr))
    return round(ND.cdf((sr-sr0)*math.sqrt(T-1)/den),3), round(sr*math.sqrt(252),2)
def decay(tr):
    end='2026-11-28'
    def seg(a,b):
        t=win(tr,a,b); m=M(t); e=eqstats(t,[d for d in DAYS if a<=d<b]); return dict(net=m['net'],pf=m['pf'],n=m['n'],maxdd=e['maxdd'])
    out=dict(m3=seg('2026-08-28',end),m6=seg('2026-05-28',end),m12=seg('2025-11-28',end),all=seg(OLD0,end))
    roll=[]; starts=['2024-11-28','2025-02-28','2025-05-28','2025-08-28','2025-11-28','2026-02-28','2026-05-28']
    ends=['2025-05-28','2025-08-28','2025-11-28','2026-02-28','2026-05-28','2026-08-28','2026-11-28']
    for a,b in zip(starts,ends): roll.append(seg(a,b)['net'])
    out['roll6']=roll
    yrdd=[seg(YB[k],YB[k+1])['maxdd'] for k in range(4)]
    reasons=[]
    if out['m6']['net']<0: reasons.append(f"last 6 months negative ({out['m6']['net']:+,})")
    if out['m12']['net']<0: reasons.append(f"last 12 months negative ({out['m12']['net']:+,})")
    if out['all']['pf']>0 and out['m12']['pf']<0.8*out['all']['pf'] and out['m12']['pf']<1.1: reasons.append(f"profit factor falling ({out['all']['pf']} over 5y -> {out['m12']['pf']} last 12m)")
    if out['m12']['maxdd']>max(yrdd): reasons.append(f"last-12m drawdown ${out['m12']['maxdd']:,} beyond any earlier year (max ${max(yrdd):,})")
    if out['m12']['net']<0 and out['m6']['net']<0: status='retire-candidate'
    elif reasons: status='degrading'
    else: status='ok'
    out['status']=status; out['reasons']='; '.join(reasons)
    return out
def load(globs):
    J=[]
    for g in globs:
        for f in sorted(glob.glob(g)): J.extend(x for x in json.load(open(f)) if 'trades' in x)
    return J
def evaluate(rows,fixed_key=None,N=None):
    base=[r for r in rows if r.get('isBase')] or rows[:1]; base=base[0]
    for r in rows:
        if 'mp' not in r:
            r['mp']=M(win(r['trades'],P0,P1)); r['ms']=M(win(r['trades'],P0,HO)); r['mh']=M(win(r['trades'],HO,P1)); r['m5']=M(r['trades']); r['mo']=M(win(r['trades'],OLD0,P0))
    if fixed_key: sel=[r for r in rows if r['key']==fixed_key][0]
    else:
        cand=[r for r in rows if r['ms']['n']>=60] or rows
        sel=max(cand,key=lambda r:r['ms']['net'])
    nb=neighbours(sel,rows) if len(rows)>1 else []
    nbho=st.median([x['mh']['net'] for x in nb]) if nb else None
    nbp=st.median([x['mp']['net'] for x in nb]) if nb else None
    P=pbo(rows); W=wf(rows) if len(rows)>1 else (None,None)
    D,SR=dsr(sel,rows,N or len(rows))
    mp,mh,mo=sel['mp'],sel['mh'],sel['mo']
    r=[]
    if mp['n']<80: r.append(f"only {mp['n']} trades in 2y")
    if mh['n']<20: r.append(f"only {mh['n']} held-out trades")
    if mp['net']<=0: r.append(f"2-year net negative ({mp['net']:+,})")
    elif mp['slip2']<=0: r.append(f"gone at 2 ticks slippage ({mp['slip2']:+,})")
    if mh['net']<=0: r.append(f"held-out 6 months negative ({mh['net']:+,} over {mh['n']})")
    if mp['nobest']<=0: r.append("2y negative without best day")
    if mp['notop1']<=0: r.append("2y negative without best 1% of trades")
    if nb and (nbho<=0 or nbp<=0): r.append(f"neighbours weak (median held-out {nbho:+,.0f}, 2y {nbp:+,.0f})")
    if not nb: r.append("no neighbour grid")
    if P is not None and P>=0.5: r.append(f"PBO {P:.0%}")
    if W[0] is not None and W[0]<=0: r.append(f"walk-forward (6m choose / 3m test) lost {W[0]:+,}")
    if D<0.95: r.append(f"deflated Sharpe {D:.2f} < 0.95 after {N or len(rows)} trials")
    if mo['net']<0 and mo['n']>0: r.append(f"older 3 years broken ({mo['net']:+,})")
    return sel,dict(nb=len(nb),nbho=nbho,nbp=nbp,pbo=P,wf=W,dsr=D,sr=SR,reasons=r)
