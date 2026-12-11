const fs=require('fs');const {JOBS2:JOBS}=require('./strategies.js');
const S='/workspace/quint-repo/src/';const candles=require(S+'lab/lib/candles.js');
const [wi,nw]=process.argv.slice(2).map(Number);
const cache={};const load=(n)=>cache[n]||(cache[n]=JSON.parse(fs.readFileSync(__dirname+'/frames/'+n+'.json')).map(a=>({t:a[0],o:a[1],h:a[2],l:a[3],c:a[4],v:a[5]})));
const daily=candles.read(S+'lab/data/mnq_1d.csv');
const out=[];
JOBS.forEach((j,i)=>{ if(i%nw!==wi)return; const t0=Date.now(); let tr;
  try{ tr=j.run(load(j.data),j.params,daily);}catch(e){out.push({i,id:j.id,key:j.key,error:String(e)});return;}
  out.push({i,id:j.id,group:j.group,key:j.key,isBase:j.isBase,trades:tr.map(t=>[t.day,+t.usd.toFixed(2)]),sec:(Date.now()-t0)/1000});
  if(out.length%10===0)console.log(wi,out.length,j.id);
});
fs.writeFileSync(__dirname+'/out/part-'+(wi+4)+'.json',JSON.stringify(out));console.log('worker',wi,'done',out.length);
