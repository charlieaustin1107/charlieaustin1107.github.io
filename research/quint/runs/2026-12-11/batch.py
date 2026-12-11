"""Quint batch 2026-12-11 - PAPER/RESEARCH ONLY. No orders, no broker/live connectivity.
Costs: 1 tick (0.25pt) adverse slippage on every fill + $0.74/side => $2.48/round turn, 1 contract, $2/pt.
Part A: MNQ=F 5m, frozen IS 2026-10-01..11-17 / OOS 11-18..12-09, new untouched FORWARD = complete sessions after 12-09.
Part B: ^NDX 1h (09:30-based, cash index, ~2y) OR60 mapped to first hourly candle; stop-first when stop+target in same bar.
Part C: neighborhood + adaptive wild-day filter (rolling pct of PAST ATRs only). Part D: overnight drift (study.md, complete rule text)."""
import pandas as pd, numpy as np, itertools
PT=2.0; SLIP=0.25; COMM=0.74; EXTRA=2.5
NY='America/New_York'
def load(p,rth=True):
    d=pd.read_csv(p,index_col=0,parse_dates=True); d.index=pd.to_datetime(d.index,utc=True).tz_convert(NY); return d[~d.index.duplicated()].sort_index()
# ---- 5m MNQ: old file for <10-02, refreshed file after
old=load('../../mnq_5m.csv'); new=load('data/MNQ_5m_new.csv')
m5=pd.concat([old[old.index<pd.Timestamp('2026-10-02',tz=NY)],new]).sort_index()
m5=m5[(m5.index.minute%5==0)&(m5.index.second==0)].between_time('09:30','15:55')
LAST_COMPLETE=pd.Timestamp('2026-12-10',tz=NY)       # 12-11 session still open at run time -> excluded
m5=m5[m5.index.normalize()<=LAST_COMPLETE]
def daydict(df,minbars,start='09:30'):
    D={d:g for d,g in df.groupby(df.index.normalize())}
    return {d:g for d,g in D.items() if len(g)>=minbars and g.index[0].strftime('%H:%M')==start}
D5=daydict(m5,30)   # keep half-days like earlier batches
dl5=sorted(D5)
IS5=[d for d in dl5 if d<=pd.Timestamp('2026-11-17',tz=NY)]; OOS5=[d for d in dl5 if pd.Timestamp('2026-11-18',tz=NY)<=d<=pd.Timestamp('2026-12-09',tz=NY)]; FWD5=[d for d in dl5 if d>pd.Timestamp('2026-12-09',tz=NY)]
# ---- hourly NDX
nd=load('data/NDX_1h.csv').between_time('09:30','15:30'); nd=nd[nd.index.normalize()<=LAST_COMPLETE]
nd=nd[nd.index.minute==30]   # drop stray partial/live bars
DH=daydict(nd,6); dlh=sorted(DH)
# ---- daily ATR features (known before session)
def daily_feat(path,pct):
    d=load(path); d.index=d.index.normalize(); d=d[~d.index.duplicated()].dropna(subset=['close'])
    tr=pd.concat([d.high-d.low,(d.high-d.close.shift()).abs(),(d.low-d.close.shift()).abs()],axis=1).max(axis=1)
    a=(tr.rolling(14).mean()/d.close)    # ATR14 as % of price, using completed days only
    thr=a.shift(1).rolling(250,min_periods=120).quantile(pct)   # percentile of PRIOR atrs only
    return a,thr
FEAT={}
def wild(kind,date,pct):
    k=(kind,pct)
    if k not in FEAT: FEAT[k]=daily_feat('data/MNQ_1d.csv' if kind=='mnq' else 'data/NDX_1d.csv',pct)
    a,thr=FEAT[k]; p=a[a.index<date]; t=thr[thr.index<date]
    if not len(p) or np.isnan(t.iloc[-1]): return None   # not enough history -> unknown (treated as not wild)
    return bool(p.iloc[-1]>t.iloc[-1])

def sim(g,i,side,e,stop,tgt,exit_t):
    o,h,l,c=g.open.values,g.high.values,g.low.values,g.close.values; t=[x.strftime('%H:%M') for x in g.index]; first=True
    for j in range(i,len(g)):
        if t[j]>=exit_t: return (o[j]-side*SLIP-e)*side,'time'
        if not first and ((side==1 and o[j]<=stop) or (side==-1 and o[j]>=stop)): return (o[j]-side*SLIP-e)*side,'stop'
        if (side==1 and l[j]<=stop) or (side==-1 and h[j]>=stop): return (stop-side*SLIP-e)*side,'stop'   # stop checked BEFORE target (conservative)
        if tgt is not None and ((side==1 and h[j]>=tgt) or (side==-1 and l[j]<=tgt)): return (tgt-side*SLIP-e)*side,'target'
        first=False
    return (c[-1]-side*SLIP-e)*side,'time'
def orb(g,orm,bar,R=2.0,cut='11:30',exit_t='16:00',only=0):
    nb=orm//bar; h,l,c,o=g.high.values,g.low.values,g.close.values,g.open.values; t=[x.strftime('%H:%M') for x in g.index]
    orh,orl=h[:nb].max(),l[:nb].min(); cutbar=(pd.Timestamp('2000-01-01 '+cut)-pd.Timedelta(minutes=bar)).strftime('%H:%M')
    for i in range(nb,len(g)-1):
        if t[i]>cutbar: break
        side=1 if c[i]>orh else (-1 if c[i]<orl else 0)
        if not side: continue
        if only and side!=only: return None
        e=o[i+1]+side*SLIP; stop=orl if side==1 else orh; risk=(e-stop)*side
        if risk<=0: return None
        gp,why=sim(g,i+1,side,e,stop,e+side*R*risk,exit_t); return side,gp-2*COMM/PT,why
    return None
def stats(tr):   # tr: list of (date, net_pts_after_all_costs)
    if not tr: return dict(n=0,net=0,pf=np.nan,mdd=0,win=np.nan,net_ex_best=0,net_x2=0)
    p=np.array([x[1] for x in tr])*PT; eq=np.cumsum(p); mdd=(np.maximum.accumulate(np.r_[0,eq])[1:]-eq).max(); w,ls=p[p>0].sum(),-p[p<0].sum()
    return dict(n=len(p),net=round(p.sum()),pf=round(w/ls,2) if ls>0 else np.inf,mdd=round(mdd),win=round((p>0).mean()*100),net_ex_best=round(p.sum()-p.max()),net_x2=round(p.sum()-EXTRA*len(p)))
ALLT=[]; ROWS=[]
def run(vid,desc,fn,D,sets,tag):
    """sets: dict name->list of dates. fn(d,g)->(side,net_pts,why)|None"""
    row=dict(id=vid,data=tag,desc=desc)
    for nm,ds in sets.items():
        tr=[]
        for d in ds:
            r=fn(d,D[d])
            if r: tr.append((d,r[1])); ALLT.append((vid,nm,str(d.date()),r[0],round(r[1]*PT,2),r[2]))
        row.update({f'{nm}_{k}':v for k,v in stats(tr).items()})
    ROWS.append(row)
# ===== PART A: survivors on 5m, frozen split + forward
SETS5={'IS':IS5,'OOS':OOS5,'FWD':FWD5}
def orb5(orm,R,cut='11:30',exit_t='16:00',only=0,wp=None):
    def f(d,g):
        if wp and wild('mnq',d,wp): return None
        return orb(g,orm,5,R,cut,exit_t,only)
    return f
run('A1','5m OR60 2R cut12 flat16 (survivor)',orb5(60,2,'12:00'),D5,SETS5,'MNQ5m')
run('A2','5m OR30 1.5R cut11:30 flat16 (survivor)',orb5(30,1.5),D5,SETS5,'MNQ5m')
run('A3','5m OR35 2R cut11:30 flat16 (survivor)',orb5(35,2),D5,SETS5,'MNQ5m')
# ===== PART C on 5m: OR60 neighborhood
for R,ex,only in itertools.product([1.5,2,2.5],['12:00','16:00'],[0,1]):
    run(f'C5_{R}_{ex}_{"L" if only else "B"}',f'5m OR60 {R}R exit{ex} {"long-only" if only else "both"}',orb5(60,R,'12:00',ex,only),D5,SETS5,'MNQ5m')
for p in (0.7,0.8,0.9): run(f'W5_{int(p*100)}',f'5m OR60 2R skip prior-ATR>rolling p{int(p*100)} (past only)',orb5(60,2,'12:00',wp=p),D5,SETS5,'MNQ5m')
# ===== PART B: NDX hourly OR60, long history. windows
qs=pd.period_range(dlh[0].tz_localize(None),dlh[-1].tz_localize(None),freq='Q')
def per(d): return d.tz_localize(None).to_period('Q')
SETSH={'ALL':dlh,'H1':[d for d in dlh if d<pd.Timestamp('2025-12-11',tz=NY)],'H2':[d for d in dlh if d>=pd.Timestamp('2025-12-11',tz=NY)]}
SETSH.update({f'Q{q}':[d for d in dlh if per(d)==q] for q in qs})
def orbh(R=2.0,ex='16:00',only=0,wp=None):
    def f(d,g):
        if wp and wild('ndx',d,wp): return None
        return orb(g,60,60,R,'12:00',ex,only)
    return f
run('H1','NDX1h OR60 2R both flat16 (stop-first)',orbh(),DH,SETSH,'NDX1h')
for R,ex,only in itertools.product([1.5,2,2.5],['12:30','16:00'],[0,1]):
    if (R,ex,only)==(2,'16:00',0): continue
    run(f'CH_{R}_{ex}_{"L" if only else "B"}',f'NDX1h OR60 {R}R exit{ex} {"long-only" if only else "both"}',orbh(R,ex,only),DH,SETSH,'NDX1h')
for p in (0.7,0.8,0.9): run(f'WH_{int(p*100)}',f'NDX1h OR60 2R skip prior-ATR>rolling p{int(p*100)}',orbh(wp=p),DH,SETSH,'NDX1h')
# ===== walk-forward on NDX hourly: each quarter, pick best config (by net) over the trailing 4 quarters, trade next quarter
cfgs=[(R,ex,only) for R in (1.5,2,2.5) for ex in ('12:30','16:00') for only in (0,1)]
cache={}
def trades(cfg,ds):
    out=[]
    for d in ds:
        k=(cfg,d)
        if k not in cache: cache[k]=orb(DH[d],60,60,cfg[0],'12:00',cfg[1],cfg[2])
        if cache[k]: out.append((d,cache[k][1]))
    return out
wf=[];wfrows=[]
for qi in range(4,len(qs)):
    train=[d for d in dlh if qs[qi-4]<=per(d)<qs[qi]]; test=[d for d in dlh if per(d)==qs[qi]]
    best=max(cfgs,key=lambda c:stats(trades(c,train))['net']); tt=trades(best,test); wf+=tt
    wfrows.append((str(qs[qi]),best,stats(tt)['n'],stats(tt)['net']))
    for d,v in tt: ALLT.append(('WFH','WF'+str(qs[qi]),str(d.date()),0,round(v*PT,2),'wf'))
row=dict(id='WFH',data='NDX1h',desc='walk-forward: best of 12 OR60 cfgs on trailing 4Q, traded next Q'); row.update({f'ALL_{k}':v for k,v in stats(wf).items()}); ROWS.append(row)
# ===== PART D: hourly overnight drift after down day (study.md rule, complete), MNQ=F 1h, stop 0.5% below entry
mh=load('data/MNQ_1h.csv'); days=sorted(set(mh.index.normalize())); dd=[]
for d in days:
    try:
        c16=mh.loc[d+pd.Timedelta(hours=15)].close   # 15:00 candle close = 16:00 close
        dd.append((d,c16))
    except KeyError: pass
c16=pd.Series(dict(dd)); dr=[]
for d in c16.index[1:]:
    prev=c16[c16.index<d]
    if not len(prev) or c16[d]>=prev.iloc[-1]: continue    # not a down day
    # buy at open of 02:00 on the NEXT calendar day (overnight after the down day), sell at 03:00 open
    n=d+pd.Timedelta(days=1)
    if n.dayofweek>=5 or n>LAST_COMPLETE+pd.Timedelta(days=1): continue
    try: b=mh.loc[n+pd.Timedelta(hours=2)]; s=mh.loc[n+pd.Timedelta(hours=3)]
    except KeyError: continue
    e=b.open+SLIP; stop=e*0.995
    if b.low<=stop: x=stop-SLIP
    else: x=s.open-SLIP
    dr.append((n,(x-e)-2*COMM/PT)); ALLT.append(('D1','ALL',str(n.date()),1,round(((x-e)-2*COMM/PT)*PT,2),'drift'))
dsplit=pd.Timestamp('2025-12-11',tz=NY)
for nm,sub in (('ALL',dr),('H1',[x for x in dr if x[0]<dsplit]),('H2',[x for x in dr if x[0]>=dsplit])):
    pass
row=dict(id='D1',data='MNQ1h',desc='hourly overnight drift after down day 02:00->03:00, stop 0.5%')
for nm,sub in (('ALL',dr),('H1',[x for x in dr if x[0]<dsplit]),('H2',[x for x in dr if x[0]>=dsplit])): row.update({f'{nm}_{k}':v for k,v in stats(sub).items()})
ROWS.append(row)
R=pd.DataFrame(ROWS); R.to_csv('results.csv',index=False); pd.DataFrame(ALLT,columns=['id','set','date','side','net_usd','exit']).to_csv('trades.csv',index=False)
pd.set_option('display.width',300); pd.set_option('display.max_columns',60)
print('5m sets: IS',IS5[0].date(),IS5[-1].date(),len(IS5),'OOS',OOS5[0].date(),OOS5[-1].date(),len(OOS5),'FWD',[str(d.date()) for d in FWD5])
print('NDX1h days',len(dlh),dlh[0].date(),dlh[-1].date())
print(R[R.data=='MNQ5m'][['id','desc']+[f'{s}_{k}' for s in ('IS','OOS','FWD') for k in ('n','net','pf','mdd','net_ex_best')]].to_string(index=False))
print(R[R.data=='NDX1h'][['id','desc']+[f'{s}_{k}' for s in ('ALL','H1','H2') for k in ('n','net','pf','mdd','net_ex_best')]].to_string(index=False))
print('QUARTERS for H1 (OR60 2R both):'); r=R[R.id=='H1'].iloc[0]
for q in qs: print(q,r[f'Q{q}_n'],r[f'Q{q}_net'],r[f'Q{q}_pf'])
print('quarters positive:',sum(r[f'Q{q}_net']>0 for q in qs),'of',len(qs))
print('WF picks:'); [print(x) for x in wfrows]; print(row if False else R[R.id=='WFH'].iloc[0].dropna().to_dict()); print(R[R.id=='D1'].iloc[0].dropna().to_dict())
