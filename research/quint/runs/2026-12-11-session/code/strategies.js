'use strict';
// Grok Bot research session 2026-12-11: strategy jobs on Quint's own engines (botlab.runBot, lab/bots/intraday, factory makers).
const S='/workspace/quint-repo/src/';
const botlab=require(S+'quint-control/botlab/botlab.js');
const noise=require(S+'quint-control/proof/noise_momentum.js');
const fam=require(S+'lab/factory/families.js');
const intraday=require(S+'lab/bots/intraday.js');
const {volBreak}=require(S+'lab/factory/volbreak.js');
const {expand,keyOf}=require(S+'lab/factory/engine.js');
const M=fam.makers;
const rb=(bars,bot)=>botlab.runBot(bars,bot,{}).trades;

// ---------- new bots (pre-registered rules, written before results) ----------
function turtle(p){ // Algovibes Turtle: NY-hours hourly candles, close > 20-candle high and > 200 MA; stop 2 ATR; exit on break of 20-candle low. Intraday-flat (engine).
  const H=[],L=[],C=[];let atr=null,n=0,pc=null;
  return {name:'Turtle hourly',tf:60,maxTrades:2,bar(d,b,pos){
    const tr=pc===null?b.h-b.l:Math.max(b.h-b.l,Math.abs(b.h-pc),Math.abs(b.l-pc));n++;atr=atr===null?tr:atr+(tr-atr)/Math.min(n,p.atrN);pc=b.c;
    let sig=null;
    if(H.length>=p.n&&C.length>=p.ma){
      const hh=Math.max(...H.slice(-p.n)),ll=Math.min(...L.slice(-p.n)),xl=Math.min(...L.slice(-p.exitN)),xh=Math.max(...H.slice(-p.exitN));
      const ma=C.slice(-p.ma).reduce((a,x)=>a+x,0)/p.ma;
      if(pos>0&&b.c<xl) sig={exit:'channel'}; else if(pos<0&&b.c>xh) sig={exit:'channel'};
      else if(!pos){ if(b.c>hh&&b.c>ma&&p.side!=='short') sig={dir:1,stop:b.c-p.stopAtr*atr,target:null};
        else if(b.c<ll&&b.c<ma&&p.side!=='long') sig={dir:-1,stop:b.c+p.stopAtr*atr,target:null}; }
    }
    H.push(b.h);L.push(b.l);C.push(b.c);if(C.length>400){H.shift();L.shift();C.shift();}
    return sig;}};
}
function judas(p){ // mechanical Judas Swing, 5m: false move in the first `win` minutes then reversal
  let oh,ol,done; // first candle range
  return {name:'Judas swing',tf:5,maxTrades:1,day(){oh=null;done=false;},bar(d,b,pos){
    if(b.m===5){oh=b.h;ol=b.l;return null;}
    if(pos||done||oh===null||b.m>p.win) return null;
    const mk=(dir,stop)=>{const r=Math.abs(b.c-stop);if(!(r>0))return null;done=true;return {dir,stop,target:b.c+dir*p.targetR*r};};
    if(p.mode==='cisd'){ // went one way first, then closes beyond the opening candle's other end
      if(d.high>oh&&b.c<ol) return mk(-1,d.high+d.tick);
      if(d.low<ol&&b.c>oh) return mk(1,d.low-d.tick);
    } else { // sweep of yesterday's high/low then close back inside
      if(d.prevHigh!==null&&d.high>d.prevHigh&&b.c<d.prevHigh) return mk(-1,d.high+d.tick);
      if(d.prevLow!==null&&d.low<d.prevLow&&b.c>d.prevLow) return mk(1,d.low-d.tick);
    }
    return null;}};
}
// ---- video strand bots ----
const ema=(n)=>{let v=null;return (x)=>(v=v===null?x:v+2/(n+1)*(x-v));};
function emaCross(p){const f=ema(9),s=ema(21);let pf=null,ps=null;return {name:'9/21 EMA cross',tf:5,maxTrades:20,bar(d,b,pos){
  const a=f(b.c),c=s(b.c);let sig=null;if(pf!==null&&!pos){if(pf<=ps&&a>c)sig={dir:1,stop:b.c-p.stop,target:b.c+p.tgt};else if(pf>=ps&&a<c)sig={dir:-1,stop:b.c+p.stop,target:b.c-p.tgt};}pf=a;ps=c;return sig;}};}
function rsiRev(p){let ag=null,al=null,pc=null,pr=null,k=0;return {name:'RSI reversal',tf:5,maxTrades:20,bar(d,b,pos){
  let r=null;if(pc!==null){const ch=b.c-pc,g=Math.max(ch,0),l=Math.max(-ch,0);k++;if(ag===null){ag=g;al=l;}else{ag=(ag*13+g)/14;al=(al*13+l)/14;}if(k>=14)r=al===0?100:100-100/(1+ag/al);}pc=b.c;
  let sig=null;if(r!==null&&pr!==null&&!pos){if(pr<30&&r>=30)sig={dir:1,stop:b.c-p.stop,target:b.c+p.tgt};else if(pr>70&&r<=70)sig={dir:-1,stop:b.c+p.stop,target:b.c-p.tgt};}pr=r;return sig;}};}
function macdX(p){const f=ema(12),s=ema(26),g=ema(9);let pm=null,pg=null;return {name:'MACD cross',tf:5,maxTrades:20,bar(d,b,pos){
  const m=f(b.c)-s(b.c),sg=g(m);let sig=null;if(pm!==null&&!pos){if(pm<=pg&&m>sg)sig={dir:1,stop:b.c-p.stop,target:b.c+p.tgt};else if(pm>=pg&&m<sg)sig={dir:-1,stop:b.c+p.stop,target:b.c-p.tgt};}pm=m;pg=sg;return sig;}};}
function firstHour(p){return {name:'First-hour direction',tf:5,maxTrades:1,bar(d,b,pos){
  if(b.m!==p.at||pos)return null;if(b.c>d.open)return {dir:1,stop:d.low-d.tick,target:null};if(b.c<d.open)return {dir:-1,stop:d.high+d.tick,target:null};return null;}};}
function gapDayOrb(p){const ranges=[];let today=null;return {name:'Gap-day opening candle',tf:5,maxTrades:1,day(d){if(today!==null){ranges.push(today);if(ranges.length>14)ranges.shift();}today=null;},bar(d,b,pos){
  today=d.high-d.low; if(b.m!==5||pos||!d.prevClose||ranges.length<10)return null;const avg=ranges.reduce((a,x)=>a+x,0)/ranges.length;
  if(Math.abs(d.open-d.prevClose)<p.gapShare*avg)return null;
  if(b.c>b.o&&b.c-b.l>=1)return {dir:1,stop:b.l,target:b.c+p.tpR*(b.c-b.l)};if(b.c<b.o&&b.h-b.c>=1)return {dir:-1,stop:b.h,target:b.c-p.tpR*(b.h-b.c)};return null;}};}
function vwapPull(p){let away=0;return {name:'VWAP pullback',tf:5,maxTrades:p.maxTrades,day(){away=0;},bar(d,b,pos){
  let sig=null;const v=d.vwap;
  if(!pos&&b.m>=30&&b.m<=330){ if(away>0&&b.l<=v&&b.c>v-p.stop&&d.high>b.c+1)sig={dir:1,stop:v-p.stop,target:d.high}; else if(away<0&&b.h>=v&&b.c<v+p.stop&&d.low<b.c-1)sig={dir:-1,stop:v+p.stop,target:d.low}; if(sig)away=0;}
  if(b.l<=v&&b.h>=v&&!sig)away=0; if(b.c-v>=p.dist)away=1; else if(v-b.c>=p.dist)away=-1; return sig;}};}
function emaFirstPull(p){const f=ema(9),s=ema(21);let state=0,pl=null,ph=null;return {name:'9/21 EMA first pullback',tf:5,maxTrades:2,day(){state=0;},bar(d,b,pos){
  const a=f(b.c),c=s(b.c);if(pos&&b.m>=210)return {exit:'time'};let sig=null;
  if(b.m>=30&&b.m<=150&&!pos){
    if(a>c){ if(b.c<a){state=state===1?1:1;pl=pl===null||state!==1?b.l:Math.min(pl,b.l);} else if(state===1&&b.c>a&&d.high>b.c+1){sig={dir:1,stop:pl-d.tick,target:d.high};state=2;} }
    else { if(b.c>a){if(state!==-1)ph=b.h;state=-1;ph=Math.max(ph,b.h);} else if(state===-1&&b.c<a&&d.low<b.c-1){sig={dir:-1,stop:ph+d.tick,target:d.low};state=-2;} }
  }
  if(a>c&&state<0)state=0; if(a<c&&state>0&&state!==2)state=0; return sig;}};}
function fvgCont1m(p){const w=[];return {name:'Opening FVG continuation 1m',tf:1,maxTrades:1,day(){w.length=0;},bar(d,b,pos){
  w.push(b);if(w.length>3)w.shift();if(pos||w.length<3||b.m>45)return null;
  if(w[2].l>w[0].h)return {dir:1,stop:b.c-p.stop,target:b.c+p.tgt};if(w[2].h<w[0].l)return {dir:-1,stop:b.c+p.stop,target:b.c-p.tgt};return null;}};}
function trendFvg15(p){const e50=ema(50),e100=ema(100);const w=[],bodies=[];return {name:'Trend FVG 15m long',tf:15,maxTrades:2,bar(d,b,pos){
  const a=e50(b.c),c=e100(b.c);w.push(b);if(w.length>3)w.shift();bodies.push(Math.abs(b.c-b.o));if(bodies.length>20)bodies.shift();
  if(pos||w.length<3||bodies.length<20)return null;const avg=bodies.reduce((x,y)=>x+y,0)/bodies.length;
  if(a>c&&w[2].l>w[0].h&&Math.abs(w[1].c-w[1].o)>=p.disp*avg&&w[1].c>w[1].o){const stop=w[0].l-d.tick;return {dir:1,stop,target:b.c+p.tpR*(b.c-stop)};}return null;}};}
function rumers(p){const f=ema(9);let pa=null,pc=null,crossed=0,ext=null;const lows=[],highs=[];return {name:'Rumers 9 EMA retest',tf:5,maxTrades:4,bar(d,b,pos){
  const a=f(b.c);lows.push(b.l);highs.push(b.h);if(lows.length>p.look){lows.shift();highs.shift();}let sig=null;
  if(pos>0&&b.c<a)sig={exit:'ema'};else if(pos<0&&b.c>a)sig={exit:'ema'};
  else if(!pos&&pa!==null){ if(pc<=pa&&b.c>a){crossed=1;ext=Math.min(...lows);} else if(pc>=pa&&b.c<a){crossed=-1;ext=Math.max(...highs);}
    else if(crossed===1&&b.l<=a&&b.c>a&&b.c>ext){sig={dir:1,stop:ext-d.tick,target:null};crossed=0;}
    else if(crossed===-1&&b.h>=a&&b.c<a&&b.c<ext){sig={dir:-1,stop:ext+d.tick,target:null};crossed=0;} }
  pa=a;pc=b.c;return sig;}};}

// ---------- job list ----------
function family(id,group,grid,data,run,base){return expand(grid).map(p=>({id,group,key:keyOf(p),params:p,grid,data,run,isBase:base?keyOf(p)===keyOf(base):false}));}
function single(id,group,p,data,run){return [{id,group,key:keyOf(p),params:p,grid:null,data,run,isBase:true}];}
const J=[];
// Step 2: retests (stated rules = base; the small grid around each gives the neighbours)
for(const [id,rm,cut,tr] of [['or30-1.5r',30,120,1.5],['or35-2r',35,120,2],['or60-2r',60,180,2]])
  J.push(...family(id,'retest',{rangeMin:[rm],cutoffMin:[cut-60,cut,cut+60],stop:['range','mid'],targetR:[tr-0.5,tr,tr+0.5],side:['both']},'5m_rth',(B,p)=>rb(B,M.orb(p)),{rangeMin:rm,cutoffMin:cut,stop:'range',targetR:tr,side:'both'}));
J.push(...family('turtle-1h','retest',{n:[15,20,30],exitN:[10,20],stopAtr:[1.5,2,3],ma:[200],atrN:[14],side:['both','long']},'5m_rth',(B,p)=>rb(B,turtle(p)),{n:20,exitN:20,stopAtr:2,ma:200,atrN:14,side:'both'}));
J.push(...family('judas-swing','retest',{mode:['cisd','sweep'],win:[15,30,45,60],targetR:[1,1.5,2,3]},'5m_rth',(B,p)=>rb(B,judas(p)),{mode:'cisd',win:15,targetR:2}));
// Step 3: variations on the strongest strategies
J.push(...family('app-ny-open-breakout','variation',{rangeMin:[10,15,20],cutoffMin:[90,120,180],stop:['range','mid'],targetR:[1.5,2,3],side:['both']},'5m_rth',(B,p)=>rb(B,M.orb(p)),{rangeMin:15,cutoffMin:120,stop:'range',targetR:2,side:'both'}));
J.push(...family('idea-vol-breakout-open','variation',{k:[0.5,0.6,0.7],stopK:[0.35,0.5,0.75],lastEntry:[660,720,810],side:['both'],targetR:['none',2]},'5m_rth',(B,p)=>volBreak(B,p).trades,{k:0.6,stopK:0.5,lastEntry:720,side:'both',targetR:'none'}));
J.push(...family('botlab-12','variation',{lookbackDays:[10,14,21],volatilityMultiplier:[0.8,1,1.2,1.5],checkEvery:[30,60]},'15m_rth',(B,p)=>noise.run(B,p).trades,{lookbackDays:14,volatilityMultiplier:1,checkEvery:30}));
J.push(...family('app-20-candle-breakout','variation',{n:[15,20,30],stopAtr:[1.5,2,2.5],targetR:[2,3,4],side:['both','long'],maxTrades:[2]},'15m_rth',(B,p)=>rb(B,M.breakout(p)),{n:20,stopAtr:2,targetR:3,side:'both',maxTrades:2}));
J.push(...family('idea-atr-band-trend-overlay-5m','variation',{k:[0.3,0.4,0.5,0.6,0.7],atrN:[10,14,20],overlay:[true,false],closeMin:[925,955]},'5m_rth',(B,p,D)=>intraday.BOTS.atrBandTrend5m.run(B,{...p,daily:D}).trades,{k:0.5,atrN:14,overlay:true,closeMin:955}));
J.push(...family('idea-open-45min-momentum-15m','variation',{stopAtr:[1,1.25,1.5,2,2.5],targetR:[1,1.5,2,3],atrN:[10,14,20]},'15m',(B,p)=>intraday.BOTS.open45Momentum15m.run(B,p).trades,{stopAtr:1.5,targetR:2,atrN:14}));
J.push(...family('tv-orb-retest','variation',{stopShare:[0.35,0.5,0.75,1],targetR:[1,1.25,1.5,2,2.5],side:['both','long','short']},'5m_rth',(B,p)=>rb(B,M.orbRetest(p,{})),{stopShare:0.5,targetR:1.5,side:'both'}));
// Step 4: video strand (stated rules only)
J.push(...single('idea-vid-ema-9-21-cross-5m','video',{stop:20,tgt:40},'5m_rth',(B,p)=>rb(B,emaCross(p))));
J.push(...single('idea-vid-rsi-reversal-5m','video',{stop:20,tgt:40},'5m_rth',(B,p)=>rb(B,rsiRev(p))));
J.push(...single('idea-vid-macd-cross-5m','video',{stop:20,tgt:40},'5m_rth',(B,p)=>rb(B,macdX(p))));
J.push(...single('idea-vid-first-hour-direction-15m','video',{at:60},'5m_rth',(B,p)=>rb(B,firstHour(p))));
J.push(...single('idea-vid-gap-day-orb-5m','video',{gapShare:1/3,tpR:10},'5m_rth',(B,p)=>rb(B,gapDayOrb(p))));
J.push(...single('idea-vid-vwap-pullback-5m','video',{dist:20,stop:5,maxTrades:3},'5m_rth',(B,p)=>rb(B,vwapPull(p))));
J.push(...single('idea-vid-ema-9-21-first-pullback-5m','video',{x:1},'5m_rth',(B,p)=>rb(B,emaFirstPull(p))));
J.push(...single('idea-vid-fvg-continuation-1m','video',{stop:20,tgt:20},'1m_rth',(B,p)=>rb(B,fvgCont1m(p))));
J.push(...single('idea-vid-trend-fvg-15m','video',{disp:1.5,tpR:3},'15m_rth',(B,p)=>rb(B,trendFvg15(p))));
J.push(...single('idea-vid-rumers-9ema-retest-5m','video',{look:10},'5m_rth',(B,p)=>rb(B,rumers(p))));
module.exports={JOBS:J,makers:{turtle,judas,emaCross,rsiRev,macdX,firstHour,gapDayOrb,vwapPull,emaFirstPull,fvgCont1m,trendFvg15,rumers}};
// neighbour grids for the two video strategies whose stated rules cleared the single-setting checks (added after the first pass; labelled as such)
function firstHour2(p){return {name:'First-hour direction',tf:5,maxTrades:1,bar(d,b,pos){
  if(b.m!==p.at||pos)return null;const r=d.high-d.low;const lo=p.stop==='range'?d.low-d.tick:b.c-p.stop*r*0.5,hi=p.stop==='range'?d.high+d.tick:b.c+p.stop*r*0.5;
  if(b.c>d.open)return {dir:1,stop:lo,target:null};if(b.c<d.open)return {dir:-1,stop:hi,target:null};return null;}};}
module.exports.JOBS2=[
 ...expand({at:[45,60,75,90],stop:['range',1]}).map(p=>({id:'idea-vid-first-hour-direction-15m',group:'video',key:keyOf(p),params:p,data:'5m_rth',run:(B,q)=>rb(B,firstHour2(q)),isBase:p.at===60&&p.stop==='range'})),
 ...expand({disp:[1,1.5,2],tpR:[2,3,4]}).map(p=>({id:'idea-vid-trend-fvg-15m',group:'video',key:keyOf(p),params:p,data:'15m_rth',run:(B,q)=>rb(B,trendFvg15(q)),isBase:p.disp===1.5&&p.tpR===3})),
];
