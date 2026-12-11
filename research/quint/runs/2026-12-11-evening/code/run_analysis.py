import sys; sys.path.insert(0,'.')
from analyze import *
MORN='/workspace/quint-repo/work/out/part-*.json'
morning=load([MORN]); tonight=load(['out/b-*.json','out/video-*.json'])
morn_sel={}  # this morning's selected settings and verdicts
for r in csv.DictReader(open('/workspace/quint-research/sessions/2026-12-11/strategy_summary.csv')): morn_sel[r['strategy']]=(r['selected'],r['verdict'])
fams=collections.OrderedDict()
for j in morning: fams.setdefault(('morning',j['id']),[]).append(j)
for j in tonight: fams.setdefault(('tonight',j['id']),[]).append(j)
TOTAL=sum(len(v) for v in fams.values())
summary=[];allrows=[];cands={}
for (src,fid),rows in fams.items():
    grp=rows[0].get('group','')
    sel,info=evaluate(rows)
    for r in rows:
        allrows.append(dict(source=src,strategy=fid,group=grp,settings=r['key'],base=r.get('isBase'),
            p2y_n=r['mp']['n'],p2y_net=r['mp']['net'],p2y_pf=r['mp']['pf'],sel18_net=r['ms']['net'],ho6_n=r['mh']['n'],ho6_net=r['mh']['net'],y5_n=r['m5']['n'],y5_net=r['m5']['net'],older3_net=r['mo']['net']))
    q=eqstats(win(sel['trades'],P0,P1),PDAYS)
    row=dict(source=src,strategy=fid,group=grp,variations=len(rows),selected=sel['key'],p2y_n=sel['mp']['n'],p2y_net=sel['mp']['net'],ho6_n=sel['mh']['n'],ho6_net=sel['mh']['net'],
        slip2_2y=sel['mp']['slip2'],nobest_2y=sel['mp']['nobest'],notop1_2y=sel['mp']['notop1'],older3_net=sel['mo']['net'],y5_net=sel['m5']['net'],years='|'.join(map(str,ym(sel['trades']))),
        maxdd_2y=q['maxdd'],nb=info['nb'],nb_med_ho=info['nbho'],nb_med_2y=info['nbp'],pbo=None if info['pbo'] is None else round(info['pbo'],2),wf=info['wf'][0],wf_segs='|'.join(map(str,info['wf'][1] or [])),
        dsr=info['dsr'],sharpe_2y=info['sr'],verdict='PASS' if not info['reasons'] else 'DISCARD',reason='; '.join(info['reasons']))
    if src=='morning':
        mk,mv=morn_sel.get(fid,('',''))
        row['morning_setting']=mk; row['morning_verdict']=mv
        if mk and any(r['key']==mk for r in rows):
            s2,i2=evaluate(rows,fixed_key=mk)
            row['morning_setting_now']='PASS' if not i2['reasons'] else 'DISCARD: '+'; '.join(i2['reasons'])
            if mv=='PASS': cands[(fid,mk)]=dict(src='morning pass',trades=s2['trades'],rows=rows)
    summary.append(row)
    if row['verdict']=='PASS': cands[(fid,sel['key'])]=dict(src=src+' pass (2y rule)',trades=sel['trades'],rows=rows)
# best drawdown-fix settings are reported even if they fail, for the $2k gate question
for (src,fid),rows in fams.items():
    if fid.startswith('ddfix'):
        for r in rows: r['q']=eqstats(win(r['trades'],P0,P1),PDAYS)
        ok=[r for r in rows if r['mp']['net']>0 and r['mh']['net']>0]
        if ok:
            b=max(ok,key=lambda r:r['mp']['net']/max(1,r['q']['maxdd']))
            cands.setdefault((fid,b['key']),dict(src='ddfix best net/DD (2y)',trades=b['trades'],rows=rows))
os.makedirs('res',exist_ok=True)
def wcsv(name,data):
    keys=[];[keys.append(k) for d in data for k in d if k not in keys]
    with open('res/'+name,'w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=keys); w.writeheader(); w.writerows(data)
wcsv('strategy_summary.csv',summary); wcsv('all_variations.csv',allrows)
# candidates: quality, decay, replacements
qual=[];watch=[];repl=[]
for (fid,key),c in cands.items():
    t=c['trades']; q2=eqstats(win(t,P0,P1),PDAYS); q5=eqstats(t,DAYS); dc=decay(t)
    qual.append(dict(strategy=fid,settings=key,why=c['src'],net_2y=q2['net'],maxdd_2y=q2['maxdd'],gate_2y='yes' if q2['maxdd']<2000 else 'no',net_dd_2y=round(q2['net']/max(1,q2['maxdd']),2),r2_2y=q2['r2'],sharpe_2y=q2['sharpe'],flat_days_2y=q2['flat_days'],pos_months_2y=q2['pos_months'],
        net_5y=q5['net'],maxdd_5y=q5['maxdd'],gate_5y='yes' if q5['maxdd']<2000 else 'no',net_dd_5y=round(q5['net']/max(1,q5['maxdd']),2),r2_5y=q5['r2'],sharpe_5y=q5['sharpe'],flat_days_5y=q5['flat_days'],pos_months_5y=q5['pos_months'],
        m3=dc['m3']['net'],m6=dc['m6']['net'],m12=dc['m12']['net'],pf12=dc['m12']['pf'],pf5y=dc['all']['pf'],roll6='|'.join(map(str,dc['roll6'])),decay=dc['status'],decay_reason=dc['reasons']))
    watch.append(dict(strategy=fid,settings=key,status=dc['status'],reason=dc['reasons'] or 'recent windows in line with the 5-year record',date='2026-12-11'))
    if dc['status']!='ok' and len(c['rows'])>1:
        rows=c['rows']
        for r in rows: r['mr']=M(win(r['trades'],'2025-05-28',HO))
        b=max([r for r in rows if r['mr']['n']>=30] or rows,key=lambda r:r['mr']['net'])
        qb=eqstats(win(b['trades'],P0,P1),PDAYS)
        repl.append(dict(strategy=fid,degrading_setting=key,replacement=b['key'],fit_12m_net=b['mr']['net'],ho6_n=b['mh']['n'],ho6_net=b['mh']['net'],p2y_net=b['mp']['net'],y5_net=b['m5']['net'],older3_net=b['mo']['net'],maxdd_2y=qb['maxdd'],
            verdict='candidate' if b['mh']['net']>0 and b['mo']['net']>0 and b['mh']['n']>=20 else 'reject',
            note='fitted on 28 May 2025-27 May 2026 (12 months before the held-out 6), then read on the held-out 6 months and 5 years'))
qual.sort(key=lambda r:(-(r['r2_2y']>0)*r['net_dd_2y']*max(0,r['r2_2y'])))
wcsv('candidates_quality.csv',qual); wcsv('replacements.csv',repl)
with open('res/candidates.json','w') as f: json.dump([dict(id=f,key=k,trades=c['trades']) for (f,k),c in cands.items()],f)
with open('/workspace/quint-research/sessions/watchlist.csv','w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=['strategy','settings','status','reason','date']); w.writeheader(); w.writerows(watch)
print('TOTAL variants analysed',TOTAL)
for s in summary: print(s['source'],s['strategy'],s['variations'],s['verdict'],s['p2y_net'],s['ho6_net'],s.get('morning_setting_now',''),'|',s['reason'][:150])
print('--- quality'); [print(q['strategy'],q['settings'][:60],q['net_2y'],q['maxdd_2y'],q['r2_2y'],q['decay']) for q in qual]
print('--- repl'); [print(r) for r in repl]
