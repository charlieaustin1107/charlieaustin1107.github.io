'use strict';
// Strand A: strategies extracted from tonight's transcripts, coded as runBot bots (fill on the next candle's open, stop first,
// $0.50 a side + 1 tick, flat by 15:59). Mechanical interpretations of anything ambiguous are written next to each bot.
const {ctx}=require('./ctx.js');
const {family,rb}=require('./strategies.js');
const TICK=0.25;
// V1 JFX "3-step": sweep of HTF lows/highs, then a 1- or 3-minute inverted FVG; stop past the sweep extreme; target R or the opposite day extreme.
function jfx(p){ const C=ctx(); let w,sw,used,lvL,lvH,gapDn,gapUp;
  return {name:'JFX sweep+IFVG',tf:p.tf,maxTrades:2,
  day(d){ w=[];sw={L:false,H:false};used={L:false,H:false};gapDn=null;gapUp=null; const x=C.day[d.day]||{};
    const L=[],H=[]; if(p.lv!=='on'&&d.prevLow!==null){L.push(d.prevLow);H.push(d.prevHigh);} if(p.lv!=='pd'&&x.onl!==undefined){L.push(x.onl);H.push(x.onh);}
    lvL=L.length?Math.min(...L):null; lvH=H.length?Math.max(...H):null; }, // "stacked lows": the lowest marked low must be taken (all of them swept)
  bar(d,b,pos){ w.push(b); if(w.length>3)w.shift();
    if(lvL!==null&&b.l<lvL)sw.L=true; if(lvH!==null&&b.h>lvH)sw.H=true;
    let sig=null; const bias=p.bias==='trend'?((C.trend[d.day]||{}).sma20||0):0;
    if(w.length===3){ if(sw.L&&w[2].h<w[0].l) gapDn={top:w[0].l}; if(sw.H&&w[2].l>w[0].h) gapUp={bot:w[0].h}; }
    if(!pos&&b.m<=p.win){
      if(gapDn&&!used.L&&b.c>gapDn.top&&bias>=0){ const stop=d.low-TICK,r=b.c-stop; const tgt=p.tgt==='dh'?d.high:b.c+p.tgt*r;
        used.L=true; gapDn=null; if(r>0&&tgt-b.c>=r*(p.tgt==='dh'?1:0)) sig={dir:1,stop,target:tgt}; }
      else if(gapUp&&!used.H&&b.c<gapUp.bot&&bias<=0){ const stop=d.high+TICK,r=stop-b.c; const tgt=p.tgt==='dh'?d.low:b.c-p.tgt*r;
        used.H=true; gapUp=null; if(r>0&&b.c-tgt>=r*(p.tgt==='dh'?1:0)) sig={dir:-1,stop,target:tgt}; } }
    return sig; }}; }
// V2 cemarketsolutions "NQ model": 08:30-09:30 range split at 50%; first 3-min candle after 9:30 closes above -> long at next open, below -> short;
// stop at the other side of the range; trail to each confirmed 15-minute swing (3-candle fractal); hold to the close.
function ce(p){ const C=ctx(); let hi,lo,c15,cur,stop; return {name:'CE 8:30 range model',tf:p.tf,maxTrades:1,
  day(d){ const x=C.day[d.day]||{}; hi=p.rng==='pm'?x.pmh:x.onh; lo=p.rng==='pm'?x.pml:x.onl; c15=[];cur=null;stop=null; },
  bar(d,b,pos,info){ if(!cur)cur={h:b.h,l:b.l}; cur.h=Math.max(cur.h,b.h);cur.l=Math.min(cur.l,b.l);
    let out=null;
    if(b.m%15===0){ c15.push(cur);cur=null; if(pos&&p.trail&&c15.length>=3){ const [a,m,z]=c15.slice(-3);
        if(pos>0&&m.l<a.l&&m.l<z.l) out={stopTo:m.l-TICK}; if(pos<0&&m.h>a.h&&m.h>z.h) out={stopTo:m.h+TICK}; } }
    if(out) return out;
    if(b.m===p.tf&&!pos&&hi!==undefined&&hi>lo){ const mid=(hi+lo)/2; if(b.c>mid&&b.c>lo) return {dir:1,stop:lo-TICK,target:null}; if(b.c<mid&&b.c<hi) return {dir:-1,stop:hi+TICK,target:null}; }
    return null; }}; }
// V3 rithvikrishna "3 lines": overnight high/low, open in upper half -> long bias toward the overnight high (lower half mirror);
// 5-minute opening range; break toward the level, come back (retest), enter; stop back inside the range; target the overnight level.
function onLevels(p){ const C=ctx(); let x,bias,orh,orl,broke,done; return {name:'ON level + 5m OR retest',tf:1,maxTrades:1,
  day(d){ x=C.day[d.day]||{}; bias=0; broke=false; done=false; orh=-Infinity; orl=Infinity;
    if(x.onh!==undefined){ const mid=(x.onh+x.onl)/2; if(d.open>mid&&d.open<x.onh)bias=1; else if(d.open<mid&&d.open>x.onl)bias=-1; } },
  bar(d,b,pos){ if(b.m<=5){orh=Math.max(orh,b.h);orl=Math.min(orl,b.l);return null;} if(pos||done||!bias||b.m>p.cut)return null;
    const tgt=bias>0?x.onh:x.onl; if(bias>0?d.high>=tgt:d.low<=tgt){done=true;return null;}
    const stop=bias>0?(p.stop==='or'?orl-TICK:(orh+orl)/2):(p.stop==='or'?orh+TICK:(orh+orl)/2);
    let go=false; if(bias>0){ if(!broke&&b.c>orh){broke=true; if(p.mode==='break')go=true;} else if(broke&&p.mode==='retest'&&b.l<=orh&&b.c>orh)go=true; }
    else { if(!broke&&b.c<orl){broke=true; if(p.mode==='break')go=true;} else if(broke&&p.mode==='retest'&&b.h>=orl&&b.c<orl)go=true; }
    if(!go)return null; const r=Math.abs(b.c-stop); if(!(r>0)||Math.abs(tgt-b.c)<p.minR*r)return null; done=true;
    return {dir:bias,stop,target:tgt}; }}; }
// V4 Nullius previous-day sweep (NY morning part only; the London 02:00-05:00 window is outside the RTH engine): price runs through
// yesterday's high/low and a 5-min candle closes back inside -> trade the other way, stop past the sweep extreme, no target, hold to 16:00;
// only with the 1-hour trend (200 hourly closes).
function pdSweep(p){ const C=ctx(); return {name:'Previous-day sweep',tf:5,maxTrades:p.maxTrades,
  bar(d,b,pos){ if(pos||b.m>p.win||d.prevHigh===null)return null; const ht=C.hourTrend((C.day[d.day]||{}).t0+b.m*60);
    if(d.high>d.prevHigh&&b.c<d.prevHigh&&(!p.trend||ht<0)) return {dir:-1,stop:d.high+TICK,target:null};
    if(d.low<d.prevLow&&b.c>d.prevLow&&(!p.trend||ht>0)) return {dir:1,stop:d.low-TICK,target:null};
    return null; }}; }
// V5 TraderBrain BB/EMA long (1m): close above EMA200 and a close crossing below the lower Bollinger band (20, sd) -> long next open; fixed stop/target in points.
function bbEma(p){ let e=null; const cl=[]; let pc=null,plb=null; return {name:'BB EMA long',tf:1,maxTrades:20,
  bar(d,b,pos){ e=e===null?b.c:e+2/201*(b.c-e); cl.push(b.c); if(cl.length>20)cl.shift(); if(cl.length<20)return null;
    const m=cl.reduce((a,x)=>a+x,0)/20, sd=Math.sqrt(cl.reduce((a,x)=>a+(x-m)*(x-m),0)/20), lb=m-p.sd*sd; let s=null;
    if(!pos&&pc!==null&&pc>=plb&&b.c<lb&&b.c>e) s={dir:1,stop:b.c-p.stop,target:b.c+p.tgt}; pc=b.c;plb=lb; return s; }}; }
const V=[];
V.push(...family('vid-jfx-sweep-ifvg-1m','video',{lv:['pd','on','pd+on'],tf:[1,3],tgt:[2,3,'dh'],win:[120,330],bias:['both','trend']},'1m_rth',(B,p)=>rb(B,jfx(p)),{lv:'pd+on',tf:3,tgt:'dh',win:120,bias:'both'}));
V.push(...family('vid-ce-0830-range-3m','video',{rng:['pm','on'],tf:[3,5],trail:[true,false]},'1m_rth',(B,p)=>rb(B,ce(p)),{rng:'pm',tf:3,trail:true}));
V.push(...family('vid-on-level-or-retest-1m','video',{mode:['retest','break'],stop:['or','mid'],minR:[0,1],cut:[60,120]},'1m_rth',(B,p)=>rb(B,onLevels(p)),{mode:'retest',stop:'mid',minR:0,cut:120}));
V.push(...family('vid-pd-sweep-5m','video',{trend:[true,false],win:[90,60],maxTrades:[1,2]},'5m_rth',(B,p)=>rb(B,pdSweep(p)),{trend:true,win:90,maxTrades:1}));
V.push(...family('vid-bb-ema-long-1m','video',{sd:[2,2.5],stop:[10,20],tgt:[10,20]},'1m_rth',(B,p)=>rb(B,bbEma(p)),{sd:2,stop:10,tgt:10}));
module.exports={V,jfx,ce,onLevels,pdSweep,bbEma};
