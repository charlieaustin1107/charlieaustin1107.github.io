const fs=require('fs');const prop=require('/workspace/quint-repo/src/lab/lib/prop.js');
const {nyTime}=require('/workspace/quint-repo/src/quint-control/proof/noise_momentum.js');
const b=JSON.parse(fs.readFileSync('frames/15m_rth.json'));const days=[...new Set(b.map(x=>nyTime(x[0]).day))];
let J=[];for(let i=0;i<5;i++)J=J.concat(JSON.parse(fs.readFileSync('out/part-'+i+'.json')));
const S=require('fs').readFileSync('res/strategy_summary.csv','utf8').trim().split('\n').slice(1).map(l=>l.split(','));
const out=[];
for(const s of S){ if(!/PASS/.test(s.join(',')))continue; const id=s[0],key=s[3];const j=J.find(x=>x.id===id&&x.key===key);
 const m=new Map(days.map(d=>[d,0]));for(const [d,u] of j.trades)m.set(d,(m.get(d)||0)+u);
 const r=prop.simulate([...m.values()],{runs:5000});const c=prop.chronological?prop.chronological([...m.values()]):null;
 out.push({id,key,mc_pass:r.pPass,mc_fail:r.pFail,chrono:c&&{pass:c.pPass??c.passRate,fail:c.pFail??c.failRate}});}
console.log(JSON.stringify(out,null,0));fs.writeFileSync('res/lucid50k.json',JSON.stringify(out,null,1));
