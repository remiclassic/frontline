import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
const dir=process.env.DEST||'output/field-perf/'
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length
const pct=(a,q)=>a.slice().sort((x,y)=>x-y)[Math.ceil(q*a.length)-1]
const fixed=n=>Number.isFinite(n)?n.toFixed(1):'–'
const rank=s=>s.startsWith('valley')?0:s.startsWith('oakheart')?1:s.startsWith('silt')?2:3
let rows='',body=''
for(const file of readdirSync(dir).filter(f=>f.endsWith('.json')).sort((a,b)=>rank(a)-rank(b))){
 const key=file.slice(0,-5), d=JSON.parse(readFileSync(dir+file))
 const stats=[0,1].map(mode=>{
  const frames=d.runs.filter(r=>r.mode===mode).flatMap(r=>r.frames)
  const t=frames.map(f=>f[0])
  return [1000/avg(t),pct(t,.95),pct(t,.99),avg(frames.map(f=>f[2])),avg(frames.map(f=>f[1]))/1000,Math.max(...frames.map(f=>f[3]))/1048576,pct(frames.map(f=>f[4]??NaN),.99)]
 })
 const pairs=[]
 for(let i=0;i<d.runs.length;i+=2){
  const [a,b]=d.runs.slice(i,i+2).sort((a,b)=>a.mode-b.mode).map(r=>avg(r.frames.map(f=>f[0])))
  pairs.push(100*(a-b)/a)
 }
 const cells=stats[0].map((v,i)=>fixed(v)+' → '+fixed(stats[1][i]))
 console.log(key,cells.join(' | '),pairs.filter(p=>p>0).length,d.max)
 rows+='<tr><td><a href="#'+key+'">'+d.map+'</a><br><small>'+d.api+' · '+d.quality+'</small></td><td>'+cells.join('</td><td>')+'</td><td>'+pairs.filter(p=>p>0).length+'/'+pairs.length+'</td></tr>'
 body+='<section id="'+key+'"><h2>'+key+'</h2>'+[0,1].map(i=>'<a href="'+key+'-'+i+'.jpg"><img loading="lazy" src="'+key+'-'+i+'.jpg"></a>').join('')+'<p>Paired frame-time savings (%) '+pairs.map(fixed).join(' / ')+' · <a href="'+file+'">Raw samples</a></p><small>Changed pixels between repeated baseline captures, across modes and between repeated optimized captures respectively — '+[d.control.changes,d.changes,d.repeat.changes].join(' / ')+'. Counts use uncompressed frames before JPEG export.</small></section>'
}
writeFileSync(dir+'index.html',`<!doctype html><meta charset=utf-8><title>Woodland • render comparison</title>
<style>body{max-width:1300px;margin:4% auto;padding:0 3%;background:#132223;color:#eee7d7;font:16px/1.55 system-ui}a,h2{color:#c9df98}table{font-size:14px;width:100%;border-collapse:collapse}td,th{text-align:right;padding:9px;border-bottom:1px solid #465657}td:first-child{text-align:left}img{width:49.8%}section{margin-top:50px}small{color:#c4cfc8}</style>
<h1>Woodland Bark V2.1 • field performance</h1>
<p>Local review only · RTX 4070 Laptop · Chrome · 1600 × 900 desktop or 960 × 420 touch emulation. Both paths use sculpted trees. Left is the unfiltered candidate, right filters offscreen instances for the main camera. Select either image for full size.</p>
<p>One loaded scene per route, seeded placement, fixed quality, frozen simulation, no dynamic resolution. A 14 m walk with a camera sweep. Two warm-up passes followed by cycles of AB BA BA AB, 32 frames per pass. Each frame includes scenery update, rendering and a GPU wait. FPS is throughput under synchronization. These are rendering tests without live multiplayer or network load. Compare within rows only.</p>
<table><tr><th>Route</th><th>FPS</th><th>p95 ms</th><th>p99 ms</th><th>Calls</th><th>Triangles (k)</th><th>Peak MiB¹</th><th>Scenery p99 ms</th><th>Pairs faster</th></tr>${rows}</table>
<p>¹ Renderer-tracked memory, excluding driver allocations. Frame arrays contain milliseconds, triangles, calls, bytes and scenery CPU milliseconds when recorded. Consecutive renders can vary even without changing mode. Small differences and tail percentiles from short runs are indicative.</p>${body}`)
