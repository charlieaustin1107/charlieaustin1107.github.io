"""Quint batch 2026-12-10 - PAPER/RESEARCH ONLY. No orders, no broker/live connectivity.
Data: ../../mnq_5m.csv (Yahoo MNQ=F 5m, same file/split as batch 1) + mnq_1d_raw.json (Yahoo MNQ=F 1d, 2y) for regime/ATR filters.
Costs: 1 tick (0.25pt) adverse slippage on every fill + $0.74/side commission+fees => $2.48 per round turn per 1 MNQ ($2/pt).
Stress: also reports OOS net with +$2.50 extra per trade (artifact's 'doubled costs' style check)."""
import pandas as pd, numpy as np, json
PT=2.0; SLIP=0.25; COMM=0.74; EXTRA=2.50
df=pd.read_csv('../../mnq_5m.csv',index_col=0,parse_dates=True)
df.index=pd.to_datetime(df.index,utc=True).tz_convert('America/New_York'); df=df[~df.index.duplicated()]
full=df.copy()
# 5m Wilder ATR14 on the full (incl. overnight) series, for tv-ocb
tr=pd.concat([full.high-full.low,(full.high-full.close.shift()).abs(),(full.low-full.close.shift()).abs()],axis=1).max(axis=1)
full['atr5']=tr.ewm(alpha=1/14,adjust=False).mean()
rth=full.between_time('09:30','15:55')
rth=rth[rth.index.normalize()<pd.Timestamp('2026-12-10',tz='America/New_York')]
days={d:g for d,g in rth.groupby(rth.index.normalize())}
dl=[d for d in sorted(days) if len(days[d])>=30 and days[d].index[0].strftime('%H:%M')=='09:30']
n_is=int(round(len(dl)*0.7)); IS=set(dl[:n_is]); OOS=set(dl[n_is:])   # same split as batch 1: IS 10-01..11-17, OOS 11-18..12-09
# daily (Globex day) data -> features known before each session open
j=json.load(open('mnq_1d_raw.json'))['chart']['result'][0]
dd=pd.DataFrame(j['indicators']['quote'][0],index=pd.to_datetime(j['timestamp'],unit='s',utc=True).tz_convert('America/New_York').normalize()).dropna()
dd=dd[~dd.index.duplicated()]
trd=pd.concat([dd.high-dd.low,(dd.high-dd.close.shift()).abs(),(dd.low-dd.close.shift()).abs()],axis=1).max(axis=1)
dd['sma200']=dd.close.rolling(200).mean(); dd['atrW']=trd.ewm(alpha=1/14,adjust=False).mean(); dd['atrS']=trd.rolling(14).mean()
dd['wild_thr']=dd.atrS.shift(1).rolling(250,min_periods=120).quantile(0.8)   # 80th pct of prior ATRs (no lookahead)
def feat(d):
    p=dd[dd.index<d].iloc[-1]   # latest completed daily candle before the session
    return dict(above=p.close>p.sma200, wild=p.atrS>p.wild_thr, atrW=p.atrW)
F={d:feat(d) for d in dl}
prev_rng={dl[i]:days[dl[i-1]].high.max()-days[dl[i-1]].low.min() for i in range(1,len(dl))}

def sim(g,i,side,e,stop,tgt,exit_t='16:00',same_bar=False):
    """Enter at price e (already incl. slippage) in bar i (same_bar=True: stop-entry fill inside bar i) or at bar i's open."""
    o,h,l,c=g.open.values,g.high.values,g.low.values,g.close.values; t=[x.strftime('%H:%M') for x in g.index]
    if same_bar and stop is not None and ((side==1 and l[i]<=stop) or (side==-1 and h[i]>=stop)):
        return (stop-side*SLIP-e)*side,'stop'          # against-us rule: assume stop hit inside the entry candle
    j=i+1 if same_bar else i
    first=True
    while j<len(g):
        if t[j]>=exit_t: return (o[j]-side*SLIP-e)*side,'time'
        if stop is not None:
            if not (first and not same_bar):
                if (side==1 and o[j]<=stop) or (side==-1 and o[j]>=stop): return (o[j]-side*SLIP-e)*side,'stop'
            if (side==1 and l[j]<=stop) or (side==-1 and h[j]>=stop): return (stop-side*SLIP-e)*side,'stop'
        if tgt is not None and ((side==1 and h[j]>=tgt) or (side==-1 and l[j]<=tgt)): return (tgt-side*SLIP-e)*side,'target'
        first=False; j+=1
    return (c[-1]-side*SLIP-e)*side,'time'

def orb(d,g,orm=30,R=2.0,cut='11:30',exit_t='16:00',stopmode='other',regime=None,skipwild=False,only=0):
    f=F[d]
    if skipwild and f['wild']: return None
    nb=orm//5; h,l,c,o=g.high.values,g.low.values,g.close.values,g.open.values; t=[x.strftime('%H:%M') for x in g.index]
    orh,orl=h[:nb].max(),l[:nb].min()
    cutbar=(pd.Timestamp('2000-01-01 '+cut)-pd.Timedelta('5min')).strftime('%H:%M')
    for i in range(nb,len(g)-1):
        if t[i]>cutbar: break
        side=1 if c[i]>orh else (-1 if c[i]<orl else 0)
        if not side: continue
        if only and side!=only: return None
        if regime=='with' and side!=(1 if f['above'] else -1): return None
        e=o[i+1]+side*SLIP; stop={'other':orl if side==1 else orh,'mid':(orh+orl)/2}[stopmode]
        risk=(e-stop)*side
        if risk<=0: return None
        return (side,)+sim(g,i+1,side,e,stop,None if R is None else e+side*R*risk,exit_t)
    return None

def ocb(d,g,mode='body'):   # tv-ocb (mode body) and botlab-2 (mode dir)
    o0,h0,l0,c0=g.open.iloc[0],g.high.iloc[0],g.low.iloc[0],g.close.iloc[0]; a=g.atr5.iloc[0]
    side=1 if c0>o0 else (-1 if c0<o0 else 0)
    if not side: return None
    if mode=='body':
        if abs(c0-o0)<0.5*a: return None
        e=g.open.iloc[1]+side*SLIP; dist=min(max((e-(l0 if side==1 else h0))*side,0.1*a),2*a); stop=e-side*dist; tgt=e+side*10*dist
    else:
        if (c0-l0 if side==1 else h0-c0)<1: return None
        e=g.open.iloc[1]+side*SLIP; stop=l0 if side==1 else h0
        if (e-stop)*side<=0: return None
        tgt=c0+side*10*abs(c0-stop)
    return (side,)+sim(g,1,side,e,stop,tgt)

def volbreak(d,g,k=0.6,sk=0.5,last='12:00'):
    if d not in prev_rng: return None
    R=prev_rng[d]; O=g.open.iloc[0]; up,dn=O+k*R,O-k*R; t=[x.strftime('%H:%M') for x in g.index]
    for i in range(len(g)):
        if t[i]>=last: return None
        hu,hd=g.high.iloc[i]>=up,g.low.iloc[i]<=dn
        if hu and hd: return None                        # ambiguous bar: skip (conservative)
        if hu or hd:
            side=1 if hu else -1; lvl=up if hu else dn
            e=(max(lvl,g.open.iloc[i]) if side==1 else min(lvl,g.open.iloc[i]))+side*SLIP
            return (side,)+sim(g,i,side,e,lvl-side*sk*R,None,'16:00',same_bar=True)
    return None

def retest(d,g):   # tv-orb-retest, full recorded rules
    h,l,c,o=g.high.values,g.low.values,g.close.values,g.open.values; t=[x.strftime('%H:%M') for x in g.index]
    orh,orl=h[:3].max(),l[:3].min(); rng=orh-orl; armed=None
    for i in range(3,len(g)-1):
        if armed is None and '09:45'<=t[i]<='10:25':
            if c[i]>orh: armed=(1,i)
            elif c[i]<orl: armed=(-1,i)
            continue
        if armed:
            s,ai=armed
            if i-ai>6: return None
            if '09:55'<=t[i]<='10:05':
                if (s==1 and l[i]<=orh and c[i]>orh) or (s==-1 and h[i]>=orl and c[i]<orl):
                    e=o[i+1]+s*SLIP; sd=0.5*rng
                    return (s,)+sim(g,i+1,s,e,e-s*sd,e+s*1.5*sd,'12:00')
        if t[i]>'10:30': return None
    return None

def open45(d,g):   # idea-open-45min-momentum-15m: 10:15 price vs 09:30 open; exit/stop text clipped -> assumed flat at close, no stop
    t=list(g.index.strftime('%H:%M'))
    if '10:10' not in t or '10:15' not in t: return None
    i=t.index('10:15'); side=np.sign(g.close.iloc[i-1]-g.open.iloc[0])
    if not side: return None
    side=int(side); e=g.open.iloc[i]+side*SLIP
    return (side,)+sim(g,i,side,e,None,None)

def atrband(d,g):  # idea-atr-band-trend-overlay-5m, SIMPLIFIED (counter-move entry clipped): first 15-min close outside O+-0.5 dailyATR, enter next open, flat 15:55 close
    a=F[d]['atrW']; O=g.open.iloc[0]; t=list(g.index.strftime('%H:%M'))
    for i in range(len(g)-1):
        if t[i]>'14:25': return None
        if (int(t[i][3:])+5)%15==0 and t[i]>='09:40':
            c=g.close.iloc[i]; side=1 if c>O+0.5*a else (-1 if c<O-0.5*a else 0)
            if side: e=g.open.iloc[i+1]+side*SLIP; return (side,)+sim(g,i+1,side,e,None,None)
    return None

V=[ # id, family, description, fn
('A01','ORB30','OR30 2R flat16 (batch-1 V16 ref)',lambda d,g:orb(d,g)),
('A02','ORB30','OR30 time-only flat16 (V18 ref)',lambda d,g:orb(d,g,R=None)),
('A03','ORB30','OR30 1.5R flat16',lambda d,g:orb(d,g,R=1.5)),
('A04','ORB30','OR30 3R flat16',lambda d,g:orb(d,g,R=3.0)),
('A05','ORB30','OR25 2R flat16',lambda d,g:orb(d,g,orm=25)),
('A06','ORB30','OR35 2R flat16',lambda d,g:orb(d,g,orm=35)),
('A07','ORB30','OR45 2R flat16',lambda d,g:orb(d,g,orm=45)),
('A08','ORB30','OR60 2R flat16',lambda d,g:orb(d,g,orm=60,cut='12:00')),
('A09','ORB30','OR30 2R entries<=11:00',lambda d,g:orb(d,g,cut='11:00')),
('A10','ORB30','OR30 2R entries<=13:00',lambda d,g:orb(d,g,cut='13:00')),
('A11','ORB30','OR30 2R stop=OR mid',lambda d,g:orb(d,g,stopmode='mid')),
('A12','ORB30','OR30 2R with 200d-SMA regime',lambda d,g:orb(d,g,regime='with')),
('A13','ORB30','OR30 2R skip wildest 20%',lambda d,g:orb(d,g,skipwild=True)),
('A14','ORB30','OR30 time-only skip wildest 20%',lambda d,g:orb(d,g,R=None,skipwild=True)),
('B01','recorded','NY open breakout OR15 2R <=11:30 flat16 (control)',lambda d,g:orb(d,g,orm=15)),
('B02','recorded','Bull mode calm: OR15 long>200d skip wild 2R',lambda d,g:orb(d,g,orm=15,only=1,regime='with',skipwild=True)),
('B03','recorded','Crash mode: OR15 short<200d 2R',lambda d,g:orb(d,g,orm=15,only=-1,regime='with')),
('B04','recorded','Opening candle breakout tv-ocb',lambda d,g:ocb(d,g,'body')),
('B05','recorded','Opening candle direction botlab-2',lambda d,g:ocb(d,g,'dir')),
('B06','recorded','Vol breakout k0.6 stop0.5 flat16*',lambda d,g:volbreak(d,g)),
('B07','recorded','Vol breakout k0.4 stop0.5 flat16*',lambda d,g:volbreak(d,g,k=0.4)),
('B08','recorded','ORB retest tv-orb-retest',retest),
('B09','recorded','Open-45min direction in 10:15 flat close*',open45),
('B10','recorded','Open +-0.5 daily ATR band, simplified*',atrband),
]
def stats(p):
    if not len(p): return dict(n=0,win=np.nan,net=0.0,pf=np.nan,mdd=0.0,net_x2=0.0)
    p=np.array(p)*PT; eq=np.cumsum(p); mdd=(np.maximum.accumulate(np.r_[0,eq])[1:]-eq).max()
    w,ls=p[p>0].sum(),-p[p<0].sum()
    return dict(n=len(p),win=round((p>0).mean()*100),net=round(p.sum()),pf=round(w/ls,2) if ls>0 else np.inf,mdd=round(mdd),net_x2=round(p.sum()-EXTRA*len(p)))
rows=[]; trades=[]
for vid,fam,desc,fn in V:
    res={'IS':[],'OOS':[]}
    for d in dl:
        r=fn(d,days[d])
        if r: s,gp,why=r; net=gp-2*COMM/PT; res['IS' if d in IS else 'OOS'].append(net); trades.append((vid,str(d.date()),s,round(net*PT,2),why))
    a,b=stats(res['IS']),stats(res['OOS'])
    ok=a['net']>0 and b['net']>0 and (b['pf']>=1.2) and b['net_x2']>0
    # verdict: held = IS>0, OOS>0, OOS PF>=1.2, OOS still >0 with +$2.50/trade, and >=8 OOS trades; thin = same but <8 OOS trades
    rows.append(dict(id=vid,family=fam,desc=desc,**{f'is_{k}':v for k,v in a.items() if k!='net_x2'},**{f'oos_{k}':v for k,v in b.items()},verdict=('held' if b['n']>=8 else 'thin') if ok else (('IS-fail' if a['net']<=0 else 'weak-OOS') if b['net']>0 else ('no-OOS-trades' if b['n']==0 else 'OOS-fail'))))
R=pd.DataFrame(rows); R.to_csv('results.csv',index=False)
pd.DataFrame(trades,columns=['id','date','side','net_usd','exit']).to_csv('trades.csv',index=False)
pd.set_option('display.width',250); print(R.drop(columns='family').to_string(index=False))
print('IS',min(IS).date(),max(IS).date(),len(IS),'OOS',min(OOS).date(),max(OOS).date(),len(OOS))
print('regime above200 days:',sum(F[d]['above'] for d in dl),'wild days:',sum(bool(F[d]['wild']) for d in dl),'of',len(dl))
print('rank corr IS vs OOS net:',round(R.is_net.rank().corr(R.oos_net.rank()),2))
