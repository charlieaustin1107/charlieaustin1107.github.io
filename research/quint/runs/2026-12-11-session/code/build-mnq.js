// MNQ-only build using Quint's own lab/history/build.js functions (ES sources not downloaded). Checks the manifest hash/count.
const path=require('path'),fs=require('fs'),zlib=require('zlib');
const B=require('/workspace/quint-repo/src/lab/history/build.js');
const m=JSON.parse(fs.readFileSync('/workspace/quint-repo/src/lab/history/manifest.json','utf8'));
B.setSourceDir('/workspace/quint-repo/data/local-sources');
const s=m.sources.mnq_tradingview_export;
for(const f of s.files){ const p=path.join('/workspace/quint-repo/data/local-sources',s.repo,f.path); const h=B.sha256(fs.readFileSync(p)); if(h!==f.sha256) throw new Error('sha mismatch '+f.path); }
const bars=B.buildMnq(s,m.outputs.mnq.from);
const text=B.csv(bars),d=B.sha256(Buffer.from(text));
console.log(bars.length,d, d===m.outputs.mnq.sha256?'SHA OK':'SHA MISMATCH', bars.length===m.outputs.mnq.candles?'COUNT OK':'COUNT MISMATCH');
const cache=process.env.QUINT_HISTORY_CACHE; fs.mkdirSync(cache,{recursive:true});
fs.writeFileSync(path.join(cache,'mnq_1m.csv.gz'),zlib.gzipSync(text,{level:6}));
