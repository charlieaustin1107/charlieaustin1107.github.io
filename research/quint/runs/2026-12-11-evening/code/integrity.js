// Integrity checks: one-candle-late entry for runBot candidates, and a bad-print scan of the 1-minute data.
const fs=require('fs');const {wrap,rb}=require('./strategies.js');const fam=require('/workspace/quint-repo/src/lab/factory/families.js');
const {nyTime}=require('/workspace/quint-repo/src/quint-control/proof/noise_momentum.js');
const load=n=>JSON.parse(fs.readFileSync(__dirname+'/frames/'+n+'.json')).map(a=>({t:a[0],o:a[1],h:a[2],l:a[3],c:a[4],v:a[5]}));
function delayed(bot){ let q=null; const w=Object.assign({},bot); w.bar=(d,b,pos,info)=>{ const s=bot.bar(d,b,pos,info); const out=q&&!pos&&(q.dir>0?q.stop<b.c:q.stop>b.c)?q:null; q=s&&s.dir?s:null; return s&&!s.dir?s:out; }; return w; }
const out={};
const p20={n:20,stopAtr:1.5,targetR:4,side:'both',maxTrades:2,trend:'sma50',dayLoss:500};
const por={rangeMin:45,cutoffMin:180,stop:'mid',targetR:2,side:'both',trend:'sma50',riskCap:250};
const B15=load('15m_rth'),B5=load('5m_rth');
out['ddfix-20-candle delay1']=rb(B15,delayed(wrap(fam.makers.breakout(p20),p20))).map(t=>[t.day,t.usd]);
out['ddfix-or60 delay1']=rb(B5,delayed(wrap(fam.makers.orb(por),por))).map(t=>[t.day,t.usd]);
// bad prints: 1-minute RTH bars whose range is > 8x the median of the previous 20 bars' ranges (BACKTEST-INTEGRITY.md rule)
const B1=load('1m_rth');const flagged=[];const r=[];
for(const b of B1){ const x=b.h-b.l; if(r.length>=20){const m=[...r].sort((a,c)=>a-c)[10]; if(m>0&&x>8*m&&x>=20) flagged.push({day:nyTime(b.t).day,min:nyTime(b.t).min,range:x,med:m});} r.push(x); if(r.length>20)r.shift(); }
fs.writeFileSync(__dirname+'/res/integrity_raw.json',JSON.stringify({delay:out,flagged}));
console.log('flagged bars',flagged.length,'days',new Set(flagged.map(f=>f.day)).size);
