const fs=require('fs');const {nyTime}=require('/workspace/quint-repo/src/quint-control/proof/noise_momentum.js');
const b=JSON.parse(fs.readFileSync(__dirname+'/frames/15m_rth.json'));fs.mkdirSync(__dirname+'/res',{recursive:true});
fs.writeFileSync(__dirname+'/res/days.json',JSON.stringify([...new Set(b.map(x=>nyTime(x[0]).day))]));
