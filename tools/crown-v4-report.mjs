import {readFileSync,writeFileSync} from 'node:fs'
const dir='docs/crownpine-v4/'
const read=name=>JSON.parse(readFileSync(dir+name+'.json'))
const b=read('bench')
const ms=arr=>arr.map(v=>v==null?'—':v.toFixed(2)).join(' / ')
const initial=read('baseline/bench')
const previous=read('previous/bench')
const before=read('previous/coverage').rows
const now=read('coverage').rows
const pct=(a,b)=>(100*(a/b-1)).toFixed(1)+'%'
const summary=[]
for(const count of [1,25,100,500,1000]){
 const get=(source,species)=>{
   const rows=source.rows.filter(r=>r.count===count&&r.shadows&&r.species===species)
   if(rows.length!==2||rows.some(r=>r.fragments!==rows[0].fragments||r.cut.fragments!==rows[0].cut.fragments||r.cut.covered!==rows[0].cut.covered))throw Error('Inconsistent layers at '+count)
   return rows[0]
 }
 const first=get(initial,'v4')
 const v3=get(b,'v3'),old=get(previous,'v4'),next=get(b,'v4')
 if([v3,first,old].some(r=>String(r.groups)!==String(next.groups)))throw Error('Unmatched LOD distributions')
 const layers=r=>ms([r.overdraw,r.cut.overdraw])
 summary.push([count,layers(v3),layers(first),layers(old),layers(next),pct(next.overdraw,old.overdraw),pct(next.cut.overdraw,old.cut.overdraw),pct(next.cut.covered,old.cut.covered)].join(' | '))
}
const lines=[
 '# Crownpine V4 rendering trials','',
 b.backend+' · '+b.adapter,'',
 'Each block runs V3, V4, V4, V3. Times are milliseconds at p50 / p95 / p99 per run. Browser pacing affects frame time. GPU queries include only available samples. A dash means unavailable. Setup covers batch construction and excludes shader compilation and texture loading.','',
 '## Overlap and coverage','',
 'Raw / masked layers per covered pixel, measured without depth rejection. Changes compare optimized V4 with the archived [previous V4 runs](previous/bench.json). Each pair agrees on fragment counts. The final column measures occupied pixels in the whole stand, including trunks.','',
 '| Trees | V3 | Initial V4 | Previous V4 | Optimized V4 | Raw change | Masked change | Occupied area change |',
 '|---:|---:|---:|---:|---:|---:|---:|---:|',...summary,'',
 'Foliage alone, averaged over eight fixed orthographic views. Both atlases finish loading before sampling. The previous V4 figures use the same eight angles and seed.','',
 '| Level | V3 pixels | Previous V4 pixels | Optimized V4 pixels | Change vs previous V4 | Change vs V3 |',
 '|---:|---:|---:|---:|---:|---:|',
 ...now.filter(r=>r.version===4).map(r=>{
   const v3=now.find(x=>x.version===3&&x.level===r.level).mean
   const old=before.find(x=>x.version===4&&x.level===r.level).mean
   return [r.level,...[v3,old,r.mean].map(n=>n.toFixed(1)),pct(r.mean,old),pct(r.mean,v3)].join(' | ')
 }),'',
 '## Instanced stand','',
 'Camera at (0, 6, 0) facing (0, 4, −42), 55° vertical field, 800 × 450. Identical transforms, seed 66, directional light and sky. One 1024² shadow map when enabled. Two near levels cast. Each row uses 15 warmup and 80 sampled frames. The overlap proxy counts front faces per covered pixel with depth rejection disabled, before and after alpha masking. It saturates at 255 layers and does not measure actual GPU shader invocations.','',
 '| Trees | Tree | Shadows | Calls | Triangles | CPU | GPU | Frame | Layers raw / masked | Setup ms |',
 '|---:|---|---|---:|---:|---|---|---|---|---:|',
 ...b.rows.map(r=>[r.count,r.species,r.shadows?'on':'off',r.calls,r.triangles,ms(r.cpu),ms(r.gpu),ms(r.frame),ms([r.overdraw,r.cut.overdraw]),r.load.toFixed(2)].join(' | ')),
 '','## Map trials','',
 'Paused high-quality WebGL2 review scenes use a fixed morning sky, clear weather and 62° lens. Only conifer meshes and materials change in the review session. The camera, transforms, visibility groups and shadow settings persist across the four passes. Each pass warms up for 20 frames and samples 60. Submitted counts include entire batches intersecting the frustum. Calls include the scene.','',
 '| Map | Tree | Trees | Conifers | Submitted conifers | Calls | Triangles | CPU | GPU | Frame |',
 '|---|---|---:|---:|---:|---:|---:|---|---|---|',
 ...['map','mapbriarwood'].flatMap(name=>read(name).rows.map(r=>[name==='map'?'Valley':'Briarwood',r.type,r.trees,r.firs,r.submittedFirs,r.calls,r.triangles,ms(r.cpu),ms(r.gpu),ms(r.frame)].join(' | '))),
 '','These are desktop rendering tests. They exclude live multiplayer simulation and physical mobile performance. Two runs per version cannot establish a speedup.',''
]
writeFileSync(dir+'benchmarks.md',lines.join('\n'))
