const fs=require('fs');const S='/workspace/quint-repo/src/';const candles=require(S+'lab/lib/candles.js');
const which=process.argv[2];const [wi,nw]=process.argv.slice(3).map(Number);
const JOBS=which==='video'?require('./video.js').V:require('./strategies.js').J;
const cache={};const load=(n)=>cache[n]||(cache[n]=JSON.parse(fs.readFileSync(__dirname+'/frames/'+n+'.json')).map(a=>({t:a[0],o:a[1],h:a[2],l:a[3],c:a[4],v:a[5]})));
const daily=candles.read(S+'lab/data/mnq_1d.csv');const out=[];
JOBS.forEach((j,i)=>{ if(i%nw!==wi)return; const t0=Date.now(); let tr;
  try{ tr=j.run(load(j.data),j.params,daily);}catch(e){out.push({i,id:j.id,key:j.key,error:String(e.stack).slice(0,300)});return;}
  out.push({i,id:j.id,group:j.group,key:j.key,isBase:j.isBase,trades:tr.map(t=>[t.day,+t.usd.toFixed(2)]),sec:(Date.now()-t0)/1000});
});
fs.mkdirSync(__dirname+'/out',{recursive:true});fs.writeFileSync(__dirname+'/out/'+which+'-'+wi+'.json',JSON.stringify(out));console.log('worker',which,wi,'done',out.length);
