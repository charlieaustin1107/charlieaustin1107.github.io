import json,glob,collections
R=[]
for f in sorted(glob.glob('screen-1[1-8].json')): R+=json.load(open(f))
def norm(p):
    q=dict(p)
    if q['entry']!='vol': q.pop('k')
    if q['entry']!='orb': q.pop('orMin')
    if q['entry']!='opendir': q.pop('at')
    if q['entry']=='vol' or q['stop']!='prk' and q['entry']!='vol': pass
    if q['stop']!='prk' and q['entry']!='vol': q.pop('stopK')
    if q['entry']=='vol': q.pop('stop')
    return json.dumps(q,sort_keys=True)
U={}
for r in R: U.setdefault(norm(r['p']),r)
U=list(U.values())
ok=[r for r in U if r['s']['sel']['n']>=60]
top=sorted(ok,key=lambda r:-(r['s']['sel']['net']/max(200,r['s']['sel']['dd'])))[:200]
hop=sum(1 for r in top if r['s']['ho']['net']>0); allhop=sum(1 for r in ok if r['s']['ho']['net']>0)
surv=[r for r in top if r['s']['ho']['net']>0 and r['s']['ho']['n']>=20 and r['s']['p2']['n']>=80 and r['s']['old']['net']>0]
gate=[r for r in surv if r['s']['p2']['dd']<2000]
print('raw',len(R),'distinct',len(U),'eligible',len(ok),'top200 held-out positive',hop,'/200 vs all eligible',round(allhop/len(ok),2))
print('stage-2 survivors (held-out>0, n ok, older 3y>0):',len(surv),' of which 2y DD<$2k:',len(gate))
cnt=collections.Counter(r['p']['entry']+'/'+r['p']['filter'] for r in surv)
print(cnt.most_common(10))
for r in sorted(gate,key=lambda r:-r['s']['p2']['net'])[:10]: print(norm(r['p']),r['s'])
json.dump(dict(raw=len(R),distinct=len(U),eligible=len(ok),top200_ho_pos=hop,eligible_ho_pos_rate=allhop/len(ok),survivors=surv,gate=gate),open('stage2.json','w'))
