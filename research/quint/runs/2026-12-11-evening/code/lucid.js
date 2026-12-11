const fs=require('fs');const prop=require('/workspace/quint-repo/src/lab/lib/prop.js');
const days=JSON.parse(fs.readFileSync(__dirname+'/res/days.json'));const C=JSON.parse(fs.readFileSync(process.argv[2]||__dirname+'/res/candidates.json'));
const out=[];for(const c of C){ const run=(d0)=>{const ds=days.filter(d=>d>=d0);const m=new Map(ds.map(d=>[d,0]));for(const [d,u] of c.trades)if(m.has(d))m.set(d,m.get(d)+u);const r=prop.chronological([...m.values()]);return {pass:+(r.pPass??r.passRate).toFixed(2),fail:+(r.pFail??r.failRate).toFixed(2)};};
 out.push({id:c.id,key:c.key,lucid2y:run('2024-11-28'),lucid5y:run('2021-11-28')});}
fs.writeFileSync(process.argv[3]||__dirname+'/res/lucid50k.json',JSON.stringify(out,null,1));out.forEach(o=>console.log(o.id,o.key.slice(0,50),JSON.stringify(o.lucid2y),JSON.stringify(o.lucid5y)));
