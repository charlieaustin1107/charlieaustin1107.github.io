import sys; sys.path.insert(0,'.')
from analyze import *
imp=json.load(open('out/improve.json'))
rows=[]
for r in imp:
    t=r['trades']; q=eqstats(win(t,P0,P1),PDAYS); q5=eqstats(t,DAYS); m=M(win(t,P0,P1)); h=M(win(t,HO,P1))
    rows.append(dict(bot=r['id'].replace('improve-',''),change=r['key'],n_2y=m['n'],net_2y=m['net'],ho6=h['net'],maxdd_2y=q['maxdd'],gate=('yes' if q['maxdd']<2000 else 'no'),net_dd=round(q['net']/max(1,q['maxdd']),2),r2=q['r2'],sharpe=q['sharpe'],flat=q['flat_days'],posm=q['pos_months'],net_5y=q5['net'],maxdd_5y=q5['maxdd'],older3=M(win(t,OLD0,P0))['net']))
keys=list(rows[0].keys())
with open('res/bot_improvements.csv','w',newline='') as f: w=csv.DictWriter(f,fieldnames=keys); w.writeheader(); w.writerows(rows)
for r in rows: print(r['bot'],'|',r['change'][:45].ljust(45),r['n_2y'],r['net_2y'],r['ho6'],r['maxdd_2y'],r['gate'],r['net_dd'],r['r2'],r['sharpe'],r['posm'],r['net_5y'],r['maxdd_5y'])
# integrity table
I=json.load(open('res/integrity_raw.json')); bad={f['day'] for f in I['flagged']}
C={(c['id'],c['key']):c['trades'] for c in json.load(open('res/candidates.json'))}
imp_by={(r['id'],r['key']):r['trades'] for r in imp}
def net2(t): return M(win(t,P0,P1))['net']
tests=[('idea-vol-breakout-open','k=0.5;stopK=0.75;lastEntry=810;side=both;targetR=none',imp_by[('improve-vol','delay 1 candle')],imp_by[('improve-vol','2-tick slippage')]),
       ('idea-open-45min-momentum-15m','stopAtr=2;targetR=3;atrN=20',imp_by[('improve-o45','delay 1 candle')],imp_by[('improve-o45','2-tick slippage')]),
       ('ddfix-20-candle','n=20;stopAtr=1.5;targetR=4;side=both;maxTrades=2;trend=sma50;dayLoss=500',I['delay']['ddfix-20-candle delay1'],None),
       ('ddfix-or60','rangeMin=45;cutoffMin=180;stop=mid;targetR=2;side=both;trend=sma50;riskCap=250',I['delay']['ddfix-or60 delay1'],None)]
integ=[]
for fid,key,dl,s2 in tests:
    t=C[(fid,key)]; base=net2(t); n=M(win(t,P0,P1))['n']
    s2n=net2(s2) if s2 else base-1.0*n
    nob=net2([(d,u) for d,u in t if d not in bad])
    topdays=sorted(collections.Counter({d:0 for d,_ in t}).keys())
    dd=collections.defaultdict(float)
    for d,u in win(t,P0,P1): dd[d]+=u
    best10=sorted(dd,key=lambda d:-dd[d])[:10]; hit=sum(1 for d in best10 if d in bad)
    integ.append(dict(strategy=fid,settings=key,net_2y=base,delay1_net_2y=net2(dl),delay_keeps=round(net2(dl)/base,2) if base else None,slip2_net_2y=round(s2n),badprint_removed_net_2y=nob,badprint_change=round((nob-base)/abs(base),3) if base else None,best10_days_with_flagged_bar=hit))
with open('res/integrity.csv','w',newline='') as f: w=csv.DictWriter(f,fieldnames=list(integ[0].keys())); w.writeheader(); w.writerows(integ)
for r in integ: print(r)
print('flagged',len(I['flagged']),'bars on',len(bad),'days; in primary window',sum(1 for d in bad if P0<=d<P1))
print(sorted(I['flagged'],key=lambda f:-f['range']/f['med'])[:5])
