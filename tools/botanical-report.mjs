import {readFileSync,writeFileSync} from 'node:fs'
const dir='docs/ironwild-botanical/'
const read=name=>JSON.parse(readFileSync(dir+name+'.json','utf8'))
const {backend,adapter,rows}=read('bench')
const arch=read('pass4/bench').rows
const {stats,habits,ids}=read('final/metrics')
const ms=a=>a.map(x=>x==null?'—':x.toFixed(2)).join(' / ')
const join=a=>'| '+a.join(' | ')+' |'
const counts=[100,500,1000]
const series=['legacy','candidate','crownpine']
const table=(titles,values)=>[join(titles),join(titles.map(()=>'---')),...values.map(join),'']
const summary=[]
for(const count of counts){
 const runs=series.map(label=>rows.filter(x=>x.count===count&&x.species===label&&x.shadows))
 for(const a of runs){
   if(a.length!==2||a.some(x=>x.groups.reduce((s,n)=>s+n,0)!==count||x.calls!==a[0].calls||x.triangles!==a[0].triangles||x.cut.fragments!==a[0].cut.fragments))throw Error('Unmatched geometry at '+count)
 }
 const old=arch.find(r=>r.count===count&&r.species==='candidate')
 const layers=x=>x.cut.overdraw.toFixed(2)
 summary.push([count,layers(runs[0][0]),layers(old),layers(runs[1][0]),layers(runs[2][0]),runs[1][0].calls,runs[1][0].triangles])
}
const camp=['before','desktop','touch','gpu'].map(read)
const positions=s=>s.trees.filter(([id])=>id!=='lilac').flatMap(([id,n,coords])=>Array.from({length:n},(_,i)=>[id,coords[i*2],coords[i*2+1]].join('/'))).sort()
const reference=positions(camp[0])
const summaryCamp=camp.map((s,i)=>[
 ['Original','Candidate','Emulated touch','WebGPU'][i],s.backend,s.colliders,s.geometry,s.blocked,s.cost,
 JSON.stringify(positions(s))===JSON.stringify(reference)?'match':'inspect'])
const report=['# Ironwild Botanical · render trials','',backend+' · '+adapter,'',
 'The same 800 × 450 camera at (0, 6, 0) looks toward (0, 4, −42) at 55°. The fixed sun uses a 1024² shadow map for the two nearest levels. Placement, rotation, color and LOD ranges match the Crownpine fixture. Each count runs Crownpine, original mix, new mix, then in reverse. Each pass includes shadows off and on. Discard 15 warmup frames and sample 80.','',
 'The mixture cycles through oak, broad, birch, maple, pine, fir, wisteria and cedar at seed 66. Each ID has its own instance batch. Crownpine is a single-species reference. The mixed stand cannot use the same draw count as a single template.','',
 '## Shadow-enabled stand','',
 'Potential masked overlap counts surviving fragments per occupied pixel with depth rejection disabled. The additive 8-bit counter saturates at 255. Both sides of double-sided cards participate. This proxy includes bark and does not count actual GPU invocations. The first art pass column comes from [the pre-trim run](pass4/bench.json).','',
 ...table(['Trees','Legacy layers','Pre-trim layers','Current layers','Pine layers','Current draws','Current triangles'],summary),
 '## Timing and memory','',
 'Values give p50 / p95 / p99 in ms. Browser scheduling affects the frame interval. GPU columns use available non-disjoint WebGL2 timer query samples. Setup excludes texture transfer and shader compilation. Mesh bytes include attributes and indices, excluding instance data, render targets, textures and driver allocations. The botanical atlas would occupy about 5.33 MiB as RGBA8 with mipmaps at 1024² and 1.33 MiB at 512². WebP compresses transfer size only. Conifers use the separate Crownpine sheets.','',
 ...table(['Count','Model','Shadow','Calls','Triangles','Bytes','Setup ms','CPU','GPU','Frame','Raw / masked'],rows.map(r=>[r.count,r.species,r.shadows?'on':'off',r.calls,r.triangles,r.bytes,r.load.toFixed(2),ms(r.cpu),ms(r.gpu),ms(r.frame),ms([r.overdraw,r.cut.overdraw])])),
 '## Model budgets','',
 'Triangle counts for the mature form across five slots. Peak is the highest near count of all eight profiles. Compact aliases slot zero to slot one. See [all template measurements](final/metrics.json).','',
 ...table(['ID','Near','Close','Medium','Far','Skyline','Peak','Bytes'],ids.map(id=>{
 const a=stats[id][habits.indexOf('mature')]
 return [id,...a.map(x=>x[0]),Math.max(...stats[id].map(x=>x[0][0])),a.reduce((s,x)=>s+x[1],0)]
 })),
 '## Warcamp comparison','',
 'Fingerprints use the ordered collider bounds, blocked cells and movement costs. Horizontal positions compare sorted species and coordinate tuples. The existing static lilac becomes an instance in the preview and is excluded from the tuple comparison.','',
 ...table(['View','Renderer','Colliders','Bounds','Blocked','Cost','Tree positions'],summaryCamp),
 'No physical device timings, network load test or WebGPU timer results are included. Review plume silhouettes and alpha cost on target devices before release.','']
writeFileSync(dir+'benchmarks.md',report.join('\n'))
console.log(summary,summaryCamp)
