'use strict';
// Bot-improvement research (beyond parameter tweaks) on the two best candidates: vol breakout (k 0.5, stopK 0.75, last entry 13:30)
// and open-45 momentum (2 x hourly ATR(20) stop, 3R). One simulator, 5-minute RTH candles, Quint's fill rules:
// stop-entries fill at the level or the open if the candle opened past it, +1 tick; market orders at the next candle's open +1 tick;
// stop first when a candle could hit stop and target; stop fills at the open on a gap through it; $0.50 a side per contract; flat 15:55 close.
const fs=require('fs');const {ctx,load}=require('./ctx.js');const {nyTime}=require('/workspace/quint-repo/src/quint-control/proof/noise_momentum.js');
const TICK=0.25,PT=2,COMM=0.5;const up=x=>Math.ceil(x/TICK-1e-9)*TICK,down=x=>Math.floor(x/TICK+1e-9)*TICK;
// FOMC statement days and first-Friday payrolls: written from memory, NOT verified against an official calendar (flagged in the report).
const FOMC=new Set(['2022-01-26','2022-03-16','2022-05-04','2022-06-15','2022-07-27','2022-09-21','2022-11-02','2022-12-14','2023-02-01','2023-03-22','2023-05-03','2023-06-14','2023-07-26','2023-09-20','2023-11-01','2023-12-13','2024-01-31','2024-03-20','2024-05-01','2024-06-12','2024-07-31','2024-09-18','2024-11-07','2024-12-18','2025-01-29','2025-03-19','2025-05-07','2025-06-18','2025-07-30','2025-09-17','2025-10-29','2025-12-10','2026-01-28','2026-03-18','2026-04-29','2026-06-17','2026-07-29','2026-09-16','2026-10-28']);
const firstFri=d=>{const dt=new Date(d+'T12:00:00Z');return dt.getUTCDay()===5&&dt.getUTCDate()<=7;};
let D=null;
function prep(){ if(D)return D; const C=ctx(); const b5=load('5m_rth'); const days=new Map();
  for(const b of b5){const {day,min}=nyTime(b.t); if(!days.has(day))days.set(day,[]); days.get(day).push({...b,min});}
  const list=[...days.entries()].map(([day,bars])=>({day,bars})).filter(d=>d.bars[0].min===570);
  // hourly ATR(n) up to the 09:00 clock-hour candle (closes 10:00, known at the 10:00 decision)
  const h1=load('1h'); const hIdx=new Map(); h1.forEach((h,i)=>hIdx.set(h.t,i));
  const atrAt=(t930,n)=>{const k=Math.floor(t930/3600)*3600;const i=hIdx.get(k);if(i===undefined||i<n+1)return null;let s=0;for(let j=i-n+1;j<=i;j++){const h=h1[j],pc=h1[j-1].c;s+=Math.max(h.h-h.l,Math.abs(h.h-pc),Math.abs(h.l-pc));}return s/n;};
  const onr=[];const onq={};for(const d of list){const x=C.day[d.day]||{};const r=x.onh!==undefined?x.onh-x.onl:null;onq[d.day]=onr.length>=40&&r!==null?r/[...onr.slice(-60)].sort((a,b)=>a-b)[Math.floor(0.9*Math.min(60,onr.length))-1]:null;if(r!==null)onr.push(r);}
  D={C,list,atrAt,onq}; return D; }
function run(strat,o){ const {C,list,atrAt,onq}=prep(); o={maxTrades:1,dayLoss:null,dayLock:null,be:false,exit:'base',trailR:1,size:'fixed',budget:200,skipNews:false,skipON:false,timeStop:null,regime:'none',delay:0,slipTicks:1,...o};
  const trades=[]; const SL=o.slipTicks*TICK;
  for(let n=1;n<list.length;n++){ const day=list[n].day,today=list[n].bars,prev=list[n-1].bars; const x=C.day[day]||{};
    if(o.skipNews&&(FOMC.has(day)||firstFri(day)))continue;
    if(o.skipON&&onq[day]!==null&&onq[day]>1)continue;
    const tr=(C.trend[day]||{}).sma20||0; const pr=prev[prev.length-1].min>=955?Math.max(...prev.map(b=>b.h))-Math.min(...prev.map(b=>b.l)):null;
    const avg=C.avgRange[day];
    if(o.regime==='expansion'&&!(pr&&avg&&pr>avg))continue; if(o.regime==='contraction'&&!(pr&&avg&&pr<avg))continue;
    let pnl=0,count=0;
    // entry generator
    let plan; // {dir, entryIdx, entry(level or 'open'), stopDist, target R}
    if(strat==='vol'){ if(!pr)continue; const open=today[0].o; plan={buy:up(open+0.5*pr),sell:down(open-0.5*pr),sd:0.75*pr,tR:null,last:810}; }
    else { const c1000=today.find(b=>b.min===610),c1015i=today.findIndex(b=>b.min===615+5*o.delay*3); if(!c1000||c1015i<0)continue; const atr=atrAt(today[0].t,20); if(!atr)continue;
      const dir=c1000.c>today[0].o?1:c1000.c<today[0].o?-1:0; if(!dir)continue; plan={dir,idx:c1015i,sd:2*atr,tR:3,last:615}; }
    let pos=null,i0=0;
    const close=(px,why)=>{const u=pos.parts.reduce((a,q)=>a+q.qty*((q.exit??px)-pos.entry)*pos.dir*PT,0)-2*COMM*pos.qty;trades.push({day,dir:pos.dir,usd:+(u/(o.exit==='scale'?2:1)).toFixed(2),qty:pos.qty,why});pnl+=u;pos=null;};
    for(let i=0;i<today.length;i++){ const b=today[i];
      if(!pos){ if(count>=o.maxTrades)break; if(o.dayLoss!==null&&pnl<=-o.dayLoss)break; if(o.dayLock!==null&&pnl>=o.dayLock)break;
        let dir=0,entry=null;
        if(strat==='vol'){ if(b.min>=plan.last)break; const lo=o.regime!=='trend'||tr>0, so=o.regime!=='trend'||tr<0;
          const dly=o.delay&&i>0?today[i-1]:null;
          if(!o.delay){ const hu=lo&&b.h>=plan.buy,hd=so&&b.l<=plan.sell; if(hu){dir=1;entry=Math.max(b.o,plan.buy)+SL;} else if(hd){dir=-1;entry=Math.min(b.o,plan.sell)-SL;} }
          else if(dly){ const hu=lo&&dly.h>=plan.buy,hd=so&&dly.l<=plan.sell; if(hu){dir=1;entry=b.o+SL;} else if(hd){dir=-1;entry=b.o-SL;} } // one-candle-late market entry
        } else { if(i!==plan.idx||count)continue; if(o.regime==='trend'&&tr!==plan.dir)break; dir=plan.dir; entry=b.o+dir*SL; }
        if(!dir)continue;
        const sd=plan.sd; const stop=dir>0?down(entry-sd):up(entry+sd); const risk=Math.abs(entry-stop);
        let qty=1; if(o.size==='volrisk'){qty=Math.min(4,Math.floor(o.budget/(risk*PT)));if(qty<1){count++;continue;}}
        if(o.exit==='scale')qty=2;
        const tR=o.exit==='base'?plan.tR:(o.exit==='target2'?2:null);
        pos={dir,entry,stop,risk,qty,best:entry,beDone:false,target:tR?entry+dir*tR*risk:null,parts:[{qty,exit:null}],half:false}; count++;
        if(strat==='vol'&&!o.delay){ if(dir>0?b.l<=stop:b.h>=stop){close(stop-dir*SL,'stop');continue;} }
        continue; }
      // manage open position on this candle
      if(pos.dir>0?b.l<=pos.stop:b.h>=pos.stop){close((pos.dir>0?Math.min(b.o,pos.stop):Math.max(b.o,pos.stop))-pos.dir*SL,'stop');continue;}
      if(o.exit==='scale'&&!pos.half&&(pos.dir>0?b.h>=pos.entry+pos.risk:b.l<=pos.entry-pos.risk)){pos.parts=[{qty:1,exit:pos.entry+pos.dir*pos.risk},{qty:1,exit:null}];pos.half=true;}
      if(pos.target!==null&&(pos.dir>0?b.h>=pos.target:b.l<=pos.target)){close(pos.dir>0?Math.max(b.o,pos.target):Math.min(b.o,pos.target),'target');continue;}
      if(b.min>=955||(o.timeStop&&b.min>=o.timeStop)){close(b.c-pos.dir*SL,'time');continue;}
      // updates known at this candle's close, used from the next candle
      pos.best=pos.dir>0?Math.max(pos.best,b.c):Math.min(pos.best,b.c);
      if((o.be||o.exit==='scale')&&!pos.beDone&&(pos.dir>0?b.c>=pos.entry+pos.risk:b.c<=pos.entry-pos.risk)){pos.stop=pos.dir>0?Math.max(pos.stop,pos.entry+TICK):Math.min(pos.stop,pos.entry-TICK);pos.beDone=true;}
      if(o.exit==='trail'){const s=pos.best-pos.dir*o.trailR*pos.risk; if(pos.dir>0?s>pos.stop:s<pos.stop)pos.stop=pos.dir>0?down(s):up(s);}
    }
    if(pos){const l=today[today.length-1];close(l.c-pos.dir*SL,'close');}
  }
  return trades; }
module.exports={run,prep};
if(require.main===module){
  const V=[['baseline',{}],['delay 1 candle',{delay:1}],['2-tick slippage',{slipTicks:2}],
   ['up to 2 trades/day',{maxTrades:2}],['up to 3 trades/day + $300 daily loss cap',{maxTrades:3,dayLoss:300}],['up to 3 trades/day + $300 cap + $400 profit lock',{maxTrades:3,dayLoss:300,dayLock:400}],
   ['breakeven after 1R',{be:true}],['trail 1R (chandelier on closes)',{exit:'trail',trailR:1}],['trail 1.5R',{exit:'trail',trailR:1.5}],['fixed 2R target',{exit:'target2'}],['scale out: half at 1R, rest breakeven',{exit:'scale'}],
   ['vol sizing: $200 risk budget',{size:'volrisk',budget:200}],['vol sizing: $150 risk budget',{size:'volrisk',budget:150}],['vol sizing: $300 risk budget',{size:'volrisk',budget:300}],
   ['skip FOMC + payroll Fridays',{skipNews:true}],['skip extreme overnight range (top 10% of last 60)',{skipON:true}],
   ['time stop 12:00',{timeStop:720}],['time stop 14:00',{timeStop:840}],['regime: with 20-day trend only',{regime:'trend'}],['regime: after expansion days',{regime:'expansion'}],['regime: after contraction days',{regime:'contraction'}],
   ['combo: trend + vol sizing $200 + BE 1R',{regime:'trend',size:'volrisk',budget:200,be:true}],['combo: trend + vol sizing $150',{regime:'trend',size:'volrisk',budget:150}],['combo: skip ON extreme + vol sizing $200 + trail 1.5R',{skipON:true,size:'volrisk',budget:200,exit:'trail',trailR:1.5}],
   ['combo: trend + skip news + vol sizing $200',{regime:'trend',skipNews:true,size:'volrisk',budget:200}]];
  const out=[];for(const s of ['vol','o45'])for(const [name,o] of V){ if(s==='o45'&&/trades\/day/.test(name))continue; const t=run(s,o); out.push({id:'improve-'+s,key:name,isBase:name==='baseline',trades:t.map(x=>[x.day,x.usd])}); }
  fs.writeFileSync(__dirname+'/out/improve.json',JSON.stringify(out)); console.log('improve',out.length);
}
