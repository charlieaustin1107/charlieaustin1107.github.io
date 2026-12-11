'use strict';
// Day-level context built from the 5-year candles (no look-ahead: every value for day D uses only data before D's 9:30, except where noted).
const fs=require('fs');
const {nyTime}=require('/workspace/quint-repo/src/quint-control/proof/noise_momentum.js');
const F=__dirname+'/frames/';
const load=(n)=>JSON.parse(fs.readFileSync(F+n+'.json')).map(a=>({t:a[0],o:a[1],h:a[2],l:a[3],c:a[4],v:a[5]}));
let C=null;
function ctx(){ if(C) return C;
  const b5=load('5m'); const day={}; // per RTH day
  const nextDay=(t)=>nyTime(t+6*3600).day;
  for(const b of b5){ const {day:d,min}=nyTime(b.t);
    if(min>=570&&min+5<=960){ const x=day[d]||(day[d]={}); if(x.o===undefined){x.o=b.o;x.t0=b.t;} x.h=Math.max(x.h??-Infinity,b.h); x.l=Math.min(x.l??Infinity,b.l); x.c=b.c; }
    // overnight 18:00 (previous evening) to 09:30
    const od = min>=1080? nextDay(b.t) : (min<570? d : null);
    if(od){ const x=day[od]||(day[od]={}); x.onh=Math.max(x.onh??-Infinity,b.h); x.onl=Math.min(x.onl??Infinity,b.l); }
    if(min>=510&&min<570){ const x=day[d]||(day[d]={}); x.pmh=Math.max(x.pmh??-Infinity,b.h); x.pml=Math.min(x.pml??Infinity,b.l); }
  }
  const days=Object.keys(day).filter(d=>day[d].c!==undefined).sort();
  const closes=[];const trend={};const prev={};const avgRange={};const rng=[];
  for(const d of days){ const x=day[d];
    const sma=(n)=>closes.length>=n?closes.slice(-n).reduce((a,y)=>a+y,0)/n:null;
    const pc=closes.length?closes[closes.length-1]:null;
    trend[d]={sma20: sma(20)===null?0:Math.sign(pc-sma(20)), sma50: sma(50)===null?0:Math.sign(pc-sma(50)), sma200: sma(200)===null?0:Math.sign(pc-sma(200))};
    avgRange[d]=rng.length>=10?rng.slice(-20).reduce((a,y)=>a+y,0)/Math.min(20,rng.length):null;
    prev[d]=C_prev; var C_prev; 
    closes.push(x.c); rng.push(x.h-x.l);
  }
  // previous two RTH days per day
  const p1={},p2={}; for(let i=0;i<days.length;i++){ p1[days[i]]=i>0?day[days[i-1]]:null; p2[days[i]]=i>1?day[days[i-2]]:null; }
  // hourly SMA200 of hourly closes (full session), keyed by hour start; lookup = last completed hour
  const h1=load('1h'); const hs=new Map(); const hc=[]; for(const b of h1){ hc.push(b.c); if(hc.length>200)hc.shift(); if(hc.length===200) hs.set(b.t+3600, {c:b.c, sma:hc.reduce((a,y)=>a+y,0)/200}); }
  const hourTrend=(t)=>{ const k=Math.floor(t/3600)*3600; const v=hs.get(k); return v? Math.sign(v.c-v.sma):0; };
  C={day,days,trend,avgRange,p1,p2,hourTrend}; return C; }
module.exports={ctx,load};
