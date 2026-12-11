process.env.QUINT_HISTORY_CACHE='/workspace/quint-repo/history-cache';
const fs=require('fs');const h=require('/workspace/quint-repo/src/lab/lib/history.js');
const {nyTime}=require('/workspace/quint-repo/src/quint-control/proof/noise_momentum.js');
const f=h.frames({data:'/nonexistent'}); // pure 5-year build, no nightly-saved candles
const rth=(bars,m)=>bars.filter(b=>{const x=nyTime(b.t).min;return x>=570&&x+m<=960;});
const w=(n,b)=>fs.writeFileSync('/workspace/quint-repo/work/frames/'+n+'.json',JSON.stringify(b.map(x=>[x.t,x.o,x.h,x.l,x.c,x.v])));
for(const k of ['5m','15m','1h']) {w(k,f[k]); console.log(k,f[k].length);}
w('5m_rth',rth(f['5m'],5)); w('15m_rth',rth(f['15m'],15)); w('1m_rth',rth(f['1m'],1));
console.log('done');
