'use strict';
// Grok Bot research session 2026-12-11 evening: jobs on Quint's own engines (botlab.runBot, intraday, factory makers, volBreak).
// Rules and grids were written before any result of this session. Paper research only.
const S='/workspace/quint-repo/src/';
const botlab=require(S+'quint-control/botlab/botlab.js');
const fam=require(S+'lab/factory/families.js');
const intraday=require(S+'lab/bots/intraday.js');
const {volBreak}=require(S+'lab/factory/volbreak.js');
const {expand,keyOf}=require(S+'lab/factory/engine.js');
const {ocb}=require(S+'lab/factory/tv/ocb.js');
const {triModel}=require(S+'lab/factory/tv/triModel.js');
const SL=require(S+'lab/factory/sessionLevels.js');
const {ctx}=require('./ctx.js');
const M=fam.makers;
const rb=(bars,bot)=>botlab.runBot(bars,bot,{}).trades;
const TICK=0.25;
// ---- wrappers: trend filter, risk cap, daily loss limit on any runBot bot ----
function wrap(bot,p){ const C=ctx(); const w=Object.assign({},bot);
  if(p.dayLoss!==undefined&&p.dayLoss!=='none') w.dayLoss=p.dayLoss;
  if(p.maxTrades!==undefined) w.maxTrades=p.maxTrades;
  w.bar=(d,b,pos,info)=>{ const s=bot.bar(d,b,pos,info); if(!s||!s.dir) return s;
    if(p.trend&&p.trend!=='none'){ const t=(C.trend[d.day]||{})[p.trend]||0; if(t!==s.dir) return null; }
    if(p.riskCap&&p.riskCap!=='none'&&Math.abs(b.c-s.stop)*2>p.riskCap) return null;
    return s; };
  return w; }
const trendOk=(day,dir,tr)=>{ if(!tr||tr==='none')return true; const t=(ctx().trend[day]||{})[tr]||0; return t===dir; };

// ---- Strand B: drawdown-reduction grids on this morning's best candidates ----
// vol breakout: a copy of lab/factory/volbreak.js with a trend filter and a stop cap in points (verified identical at defaults, see sanity.js)
const {ny,rthDays}=intraday;
const up=(x)=>Math.ceil(x/TICK-1e-9)*TICK,down=(x)=>Math.floor(x/TICK+1e-9)*TICK;
function volBreakX(bars,o){ o={k:0.6,stopK:0.5,lastEntry:720,side:'both',closeMin:955,trend:'none',stopCap:'none',...o};
  const days=rthDays(bars.map(b=>Object.assign({},b,ny(b.t)))),trades=[];
  for(let n=1;n<days.length;n++){ const prev=days[n-1].bars,today=days[n].bars;
    if(prev[0].min!==570||prev[prev.length-1].min<o.closeMin||today[0].min!==570)continue;
    const range=Math.max(...prev.map(b=>b.h))-Math.min(...prev.map(b=>b.l)); if(!(range>0))continue;
    const day=days[n].day; const t=(ctx().trend[day]||{})[o.trend]||0;
    const longOk=o.side!=='short'&&(o.trend==='none'||t>0), shortOk=o.side!=='long'&&(o.trend==='none'||t<0);
    const open=today[0].o,buyAt=up(open+o.k*range),sellAt=down(open-o.k*range);
    const sd=o.stopCap==='none'?o.stopK*range:Math.min(o.stopK*range,o.stopCap);
    let pos=null;const close=(b,px,why)=>{trades.push({day,dir:pos.dir,entry:pos.entry,exit:px,usd:+((px-pos.entry)*pos.dir*2-1).toFixed(2),why});pos=null;};
    for(const b of today){
      if(!pos){ if(b.min>=o.lastEntry)break; const hu=longOk&&b.h>=buyAt,hd=shortOk&&b.l<=sellAt; if(!hu&&!hd)continue;
        const dir=hu?1:-1; const entry=dir>0?Math.max(b.o,buyAt)+TICK:Math.min(b.o,sellAt)-TICK;
        const stop=dir>0?down(entry-sd):up(entry+sd); pos={dir,entry,stop};
        if(dir>0?b.l<=stop:b.h>=stop){close(b,stop-dir*TICK,'stop');break;}
        if(b.min>=o.closeMin){close(b,b.c-dir*TICK,'close');break;} continue; }
      if(pos.dir>0?b.l<=pos.stop:b.h>=pos.stop){close(b,(pos.dir>0?Math.min(b.o,pos.stop):Math.max(b.o,pos.stop))-pos.dir*TICK,'stop');break;}
      if(b.min>=o.closeMin){close(b,b.c-pos.dir*TICK,'close');break;} }
    if(pos){const l=today[today.length-1];close(l,l.c-pos.dir*TICK,'close');} }
  return {trades}; }
const J=[];
function family(id,group,grid,data,run,base){return expand(grid).map(p=>({id,group,key:keyOf(p),params:p,data,run,isBase:base?keyOf(p)===keyOf(base):false}));}
J.push(...family('ddfix-vol-breakout','ddfix',{k:[0.5,0.6],stopK:[0.5,0.75],lastEntry:[720,810],trend:['none','sma20','sma50'],stopCap:['none',40,60,90]},'5m_rth',(B,p)=>volBreakX(B,p).trades,{k:0.5,stopK:0.75,lastEntry:810,trend:'none',stopCap:'none'}));
J.push(...family('ddfix-open45','ddfix',{stopAtr:[1,1.5,2],targetR:[2,3],atrN:[20],trend:['none','sma20','sma50'],riskCap:['none',150,250]},'15m',(B,p)=>intraday.BOTS.open45Momentum15m.run(B,{stopAtr:p.stopAtr,targetR:p.targetR,atrN:p.atrN}).trades.filter(t=>trendOk(t.day,t.dir,p.trend)&&(p.riskCap==='none'||Math.abs(t.entry-t.stop)*2<=p.riskCap)),{stopAtr:2,targetR:3,atrN:20,trend:'none',riskCap:'none'}));
J.push(...family('ddfix-20-candle','ddfix',{n:[15,20],stopAtr:[1,1.5],targetR:[4],side:['both'],maxTrades:[1,2],trend:['none','sma20','sma50'],dayLoss:[500,200]},'15m_rth',(B,p)=>rb(B,wrap(M.breakout(p),p)),{n:15,stopAtr:1.5,targetR:4,side:'both',maxTrades:2,trend:'none',dayLoss:500}));
J.push(...family('ddfix-or60','ddfix',{rangeMin:[45,60],cutoffMin:[180],stop:['range','mid'],targetR:[2],side:['both'],trend:['none','sma20','sma50'],riskCap:['none',150,250]},'5m_rth',(B,p)=>rb(B,wrap(M.orb(p),p)),{rangeMin:60,cutoffMin:180,stop:'range',targetR:2,side:'both',trend:'none',riskCap:'none'}));
// ---- Strand B: Best-17 families not varied this morning (grids = the factory's own grids in families.js) ----
const full=(B)=>({bars:B});
J.push(...family('tv-ocb','variation',{minBody:[0,0.5],tpR:[2,5,10,'close'],side:['both','long','short']},'5m',(B,p)=>rb(B,ocb(p,full(B))),{minBody:0.5,tpR:10,side:'both'}));
J.push(...family('lab-ib','variation',{ibMin:[60,30],mode:['break','fail'],target:[1,0.5],side:['both']},'5m_rth',(B,p)=>rb(B,SL.ib(p)),{ibMin:60,mode:'break',target:1,side:'both'}));
J.push(...family('lab-overnight','variation',{mode:['sweep','break'],targetR:[2,1.5,3],cutoff:[90,60],side:['both']},'5m',(B,p)=>rb(B,SL.overnight(p,full(B))),{mode:'sweep',targetR:2,cutoff:90,side:'both'}));
J.push(...family('tv-tri-model','variation',{model:['A','B','C'],side:['both','long','short']},'5m',(B,p)=>rb(B,triModel(p,full(B))),{model:'A',side:'both'}));
J.push(...family('idea-bull-regime-orb-long','variation',{n:[100,200],rr:[1.5,2,3],lastMin:[655,685,745]},'5m_rth',(B,p,D)=>intraday.regimeOrb(B,{regime:'above',dir:1,daily:D,...p}).trades,{n:200,rr:2,lastMin:685}));
J.push(...family('idea-bear-regime-orb-short','variation',{n:[100,200],rr:[1.5,2,3],lastMin:[655,685,745]},'5m_rth',(B,p,D)=>intraday.regimeOrb(B,{regime:'below',dir:-1,daily:D,...p}).trades,{n:200,rr:2,lastMin:685}));
module.exports={J,family,wrap,volBreakX,rb,trendOk,up,down};
