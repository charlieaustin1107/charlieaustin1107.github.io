'use strict';
// Stage one, step 1: precompute per-day features once from the 5-year candles (5-minute RTH bars + day context). Output stays on the box (market data, never commit).
const fs=require('fs');const {ctx,load}=require('/workspace/quint-research/sessions/2026-12-11-evening/code/ctx.js');
const {nyTime}=require('/workspace/quint-repo/src/quint-control/proof/noise_momentum.js');
const C=ctx();const b5=load('5m_rth');const days=new Map();
for(const b of b5){const {day,min}=nyTime(b.t);if(!days.has(day))days.set(day,[]);days.get(day).push([min,b.o,b.h,b.l,b.c]);}
const out=[];let prev=null;
for(const [day,bars] of days){ if(bars[0][0]!==570||bars.length<70){prev=null;continue;} const x=C.day[day]||{};const t=C.trend[day]||{};
  const pr=prev?Math.max(...prev.map(b=>b[2]))-Math.min(...prev.map(b=>b[3])):null;
  out.push({day,bars,pr,pc:prev?prev[prev.length-1][4]:null,avg:C.avgRange[day],t20:t.sma20||0,t50:t.sma50||0,onh:x.onh??null,onl:x.onl??null}); prev=bars; }
fs.writeFileSync(__dirname+'/features.json',JSON.stringify(out));console.log('days',out.length);
