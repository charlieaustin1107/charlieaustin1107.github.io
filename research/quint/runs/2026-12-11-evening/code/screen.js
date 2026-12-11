'use strict';
// Stage one, step 2: screen random combinations of entry x filter x stop x exit x window on the per-day features, one trade a day,
// Quint's fill rules (stop-entries at the level or the gap open +1 tick; stop first; $0.50 a side; flat 15:55). Scored on the 2-year window.
// usage: node screen.js N seed  -> screen-<seed>.json (key + per-period stats only)
const fs=require('fs');const F=JSON.parse(fs.readFileSync(__dirname+'/features.json'));const T=0.25;
const [N,seed]=process.argv.slice(2).map(Number);let s=seed>>>0;const rnd=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};
const pick=a=>a[Math.floor(rnd()*a.length)];
const SPACE={entry:['orb','vol','opendir'],orMin:[5,15,30,45,60],k:[0.2,0.3,0.4,0.5,0.6,0.7],at:[15,30,45,60],side:['both','long','short'],
  filter:['none','t20','t50','expansion','contraction','gapup','gapdn','inON'],stop:['range','mid','prk'],stopK:[0.25,0.5,0.75,1],
  tR:['none',1,1.5,2,3],last:[660,720,810,900],tstop:[0,720,840]};
function gen(){const p={};for(const k in SPACE)p[k]=pick(SPACE[k]);return p;}
function sim(p){ const tr=[];
  for(const d of F){ if(d.pr===null)continue;
    if(p.filter==='t20'||p.filter==='t50'){} else if(p.filter==='expansion'&&!(d.avg&&d.pr>d.avg))continue; else if(p.filter==='contraction'&&!(d.avg&&d.pr<d.avg))continue;
    const o=d.bars[0][1]; if(p.filter==='gapup'&&!(o>d.pc))continue; if(p.filter==='gapdn'&&!(o<d.pc))continue; if(p.filter==='inON'&&!(d.onh!==null&&o<d.onh&&o>d.onl))continue;
    const tdir=p.filter==='t20'?d.t20:p.filter==='t50'?d.t50:0;
    const lo=p.side!=='short'&&tdir>=0, so=p.side!=='long'&&tdir<=0;
    let buy=null,sell=null,hi=-1e9,low=1e9,start=0,mk=null;
    if(p.entry==='vol'){buy=Math.ceil((o+p.k*d.pr)/T)*T;sell=Math.floor((o-p.k*d.pr)/T)*T;}
    else { const m=p.entry==='orb'?p.orMin:p.at; for(;start<d.bars.length&&d.bars[start][0]<570+m;start++){hi=Math.max(hi,d.bars[start][2]);low=Math.min(low,d.bars[start][3]);}
      if(p.entry==='orb'){buy=hi+T;sell=low-T;} else { const c=d.bars[start-1][4]; mk=c>o?1:c<o?-1:0; if(!mk)continue; } }
    let pos=null;
    for(let i=start;i<d.bars.length;i++){ const [min,bo,bh,bl,bc]=d.bars[i];
      if(!pos){ if(min>=p.last)break; let dir=0,e=0;
        if(mk){ if(i!==start)break; if((mk>0&&!lo)||(mk<0&&!so))break; dir=mk;e=bo+dir*T; }
        else if(lo&&bh>=buy){dir=1;e=Math.max(bo,buy)+T;} else if(so&&bl<=sell){dir=-1;e=Math.min(bo,sell)-T;}
        if(!dir)continue;
        let sd=p.stop==='prk'?p.stopK*d.pr:(p.entry==='vol'?p.stopK*d.pr:(p.stop==='range'?(hi-low):(hi-low)/2)); if(!(sd>0))sd=p.stopK*d.pr;
        const st=dir>0?Math.floor((e-sd)/T)*T:Math.ceil((e+sd)/T)*T;
        pos={dir,e,st,tg:p.tR==='none'?null:e+dir*p.tR*Math.abs(e-st)};
        if(!mk&&(dir>0?bl<=st:bh>=st)){tr.push([d.day,(st-dir*T-e)*dir*2-1]);pos=null;break;} continue; }
      if(pos.dir>0?bl<=pos.st:bh>=pos.st){const px=(pos.dir>0?Math.min(bo,pos.st):Math.max(bo,pos.st))-pos.dir*T;tr.push([d.day,(px-pos.e)*pos.dir*2-1]);pos=null;break;}
      if(pos.tg!==null&&(pos.dir>0?bh>=pos.tg:bl<=pos.tg)){const px=pos.dir>0?Math.max(bo,pos.tg):Math.min(bo,pos.tg);tr.push([d.day,(px-pos.e)*pos.dir*2-1]);pos=null;break;}
      if(min>=955||(p.tstop&&min>=p.tstop)){tr.push([d.day,(bc-pos.dir*T-pos.e)*pos.dir*2-1]);pos=null;break;} }
    if(pos){const b=d.bars[d.bars.length-1];tr.push([d.day,(b[4]-pos.dir*T-pos.e)*pos.dir*2-1]);} }
  return tr; }
function stats(tr){ const P0='2024-11-28',HO='2026-05-28',P1='2026-11-28',O0='2021-11-28';const g=(a,b)=>tr.filter(t=>t[0]>=a&&t[0]<b);
  const f=(x)=>{let n=x.length,net=0,eq=0,pk=0,dd=0;for(const [,u] of x){net+=u;eq+=u;pk=Math.max(pk,eq);dd=Math.max(dd,pk-eq);}return {n,net:Math.round(net),dd:Math.round(dd)};};
  return {sel:f(g(P0,HO)),ho:f(g(HO,P1)),p2:f(g(P0,P1)),old:f(g(O0,P0))}; }
const out=[];const seen=new Set();const t0=Date.now();
while(out.length<N){const p=gen();const key=JSON.stringify(p);if(seen.has(key))continue;seen.add(key);const tr=sim(p);out.push({p,s:stats(tr)});}
fs.writeFileSync(__dirname+'/screen-'+seed+'.json',JSON.stringify(out));console.log('seed',seed,'variants',out.length,'sec',(Date.now()-t0)/1000);
