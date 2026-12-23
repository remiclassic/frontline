import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='docs/oak-v7/',read=name=>JSON.parse(readFileSync(dir+name+'.json','utf8'))
const bench=read('bench'),trial=read('trial'),area=read('area')
const before=read('before'),points=s=>s.trees.flatMap(([id,n,a])=>Array.from({length:n},(_,i)=>id+' '+a.slice(i*2,i*2+2).join(' '))).sort()
for(const id of ['6','7']){
 const sample=read(id)
 for(const field of ['colliders','geometry','blocked','cost'])assert.equal(sample[field],before[field],field)
 assert.deepEqual(points(sample),points(before))
}
const f=x=>x==null?'—':x.toFixed(2)
const tableFor=(data,mix,on=true)=>{
 const rows=data.rows.filter(x=>x.mix===mix&&x.shadows===on)
 return [['Design','Triangles','Calls','Raw layers','Masked layers','Light layers','GPU p50 ms','GPU p95 ms','CPU p50 ms'],...rows.slice(0,rows.length/2).map(r=>{
 const paired=rows.filter(x=>x.test===r.test)
 assert.equal(paired.length,2)
 assert.equal(paired[0].cut.covered,paired[1].cut.covered,r.test+' masked area drift')
 assert.equal(paired[0].cut.fragments,paired[1].cut.fragments,r.test+' masked layer drift')
 const times=(metric,i)=>paired.map(x=>f(x[metric][i])).join(' / ')
 return [r.test==='old'?'Original':r.test==='C'?'V4C':r.test==='7'||r.test==='6'||r.test.startsWith('5')?'V'+r.test:r.test,r.triangles,r.calls,f(r.raw.overdraw),f(r.cut.overdraw),on?f(r.light.overdraw):'—',times('gpu',0),times('gpu',1),times('cpu',0)]
 })]
}
const prior=read('repeat1')
for(const [i,r] of bench.rows.entries()){
 const a=prior.rows[i]
 assert.deepEqual([r.test,r.mix,r.shadows,r.calls,r.triangles,r.cut.fragments,r.cut.covered],[a.test,a.mix,a.shadows,a.calls,a.triangles,a.cut.fragments,a.cut.covered])
}
const table=tableFor(bench,true)
writeFileSync(dir+'summary.js','window.measures='+JSON.stringify(table))
console.table(table)
const grid=([header,...rows])=>[header,header.map(()=> '---'),...rows].map(row=>'| '+row.join(' | ')+' |').join('\n')

const t=read('transitions'),mean=k=>area[k].heights.slice(0,8).reduce((a,b)=>a+b)/8
const bands=read('bands')
const previous=JSON.parse(readFileSync('docs/oak-v6/transitions.json','utf8'))
const names=['Low west','Eastern reach','Rear saddle','Western shoulder','High east','Summit']
const delta=(a,b)=>f(100*(b/a-1))+'%'
const overall=k=>names.reduce((sum,_,i)=>sum+mean(k+'-'+i),0)/6
const report=[
'# Ironwood Oak V7 • Volumetric crown',
'Local opt-in preview at play.html?camp&oakV7=master. Remove oakV7 for the earlier selection or specify legacyTree=oak for rollback. The master is under review. Crownpine and other species retain their existing selections.',
'## A • Foliage volume',
'The V6 scaffold still carries ten limbs in six families. The pendant arms lift into the middle canopy, higher secondary shoots lean across the rear, and outer sprays turn up while undershoots descend. The midrib depth is amplified in local coordinates. The first pass uses V6 pigment, then the same arrangement receives the V7 finish. The last pass removes selected redundant runners and tightens geometry.',
'The 640-square orthographic masks exclude structural wood. Each isolated family keeps the whole tree normalization. Mean height spans the highest to lowest surviving pixel over eight directions. This includes gaps and measures projected extent, not physical volume. Averaging the six percentage changes gives '+f(100*(names.reduce((s,_,i)=>s+mean('7-'+i)/mean('6-'+i),0)/6-1))+'%. The mean of the six pixel extents changed by '+delta(overall(6),overall(7))+'. The 30–50% experiment was uneven across families. Combined projected area changed by '+delta(area[6].mean,area[7].mean)+' while overall height stayed fixed.',
grid([['Family','V6 height px','V7 height px','Change','V6 area px','V7 area px'],...names.map((n,i)=>{const a='6-'+i,b='7-'+i;return [n,f(mean(a)),f(mean(b)),delta(mean(a),mean(b)),Math.round(area[a].mean),Math.round(area[b].mean)]})]),
'## B • Pigment and surface',
'Branch role, aspect, relative leaf height and tip exposure drive the teal-to-gold palette. Directed normals and baked root-to-tip gradients keep the folds readable. Local ridges and moss-colored patches break up the lower bark. Selected roots extend beyond the older flare. The separate dressing kit appears only on the landmark plate.',
'Against the supplied painting, V7 has a stronger sweep and more substantial summit than V6. The exposed lower west fork remains angular and the upper leader has a more visible straight section than the painting. The reference has rounder transitions between branches, fuller lateral shoulders and more continuous golden light along the upper leaf edges. The high eastern group still flattens from some directions. The rear view shows more individual drooping tips than the painting suggests.',
'## C • Distance and movement',
'The hero keeps folded blades and sculpted wood. Standard uses four triangles per fitted blade, simplified stems and illustrated inset fans. Forest uses a shallow 30-triangle relief baked from standard at a slight elevation. Distant uses an eight-triangle portrait. Mobile begins at the standard representation with the compact atlas and nearest-band shadows. Hero triangles changed from '+area[6].triangles+' to '+area[7].triangles+'.',
'Static masks use a 29-unit RGB distance from the studio backdrop, with weighted display brightness. Overlap is silhouette intersection divided by union with the previous band, or hero for mobile. V6 values come from its matching studio review. Only the front camera is measured here.',
grid([['View','V6 overlap %','V7 overlap %','V7 pixels','V7 brightness / 255'],...Object.entries(t).map(([key,v])=>[key,f(previous[key].iou*100),f(v.iou*100),v.pixels,f(v.brightness)])]),
'The video exercises the existing projected-size bands at 720p and 50° FOV, per-tree staggering and a 1.5-unit hysteresis margin. The distance is camera to tree origin. The last six seconds follow a mixed stand at first-person height. This is a frame-by-frame capture, not a real-time performance test.',
grid([['Frame','Active band','Distance m'],...bands.map(b=>[b.i,b.band,f(b.d)])]),
'Only one band is submitted per tree. No overlapping cross-fade is used, so it adds zero draws. The baked relief remains camera-facing and loses parallax. Switching from an oblique view and leaving the shadow-casting range can still reveal the change. Hysteresis reduces repeated switching at a boundary.',
'## Controlled profiling',
bench.adapter+'. WebGL2, 800 × 450, 55° vertical view from (0,6,0) toward (0,4,−42), key (−12,30,−2), 1024 shadow map, identical seed and transforms. Each condition runs 15 warmups then 80 frames, twice in opposite order. GPU samples use available non-disjoint elapsed queries. CPU measures update and submission. Timing pairs are milliseconds. The mixed stand contains 125 oaks and seven equally represented species. Original uses the historical library throughout. The other versions share the same seven non-oak species.',
'Raw and masked layers are additive fragments per occupied pixel with depth rejection disabled and a 255-layer cap. Light coverage measures casters separately. These metrics do not count hardware shader invocations. Triangle and draw counts include the shadow pass when enabled.',
'### Mixed, shadows enabled • first session',grid(tableFor(prior,true)),'### Mixed, shadows enabled • repeat session',grid(table),'### Mixed, shadows disabled',grid(tableFor(bench,true,false)),
'### 1,000 oaks, shadows enabled',grid(tableFor(bench,false)),'### 1,000 oaks, shadows disabled',grid(tableFor(bench,false,false)),
'### 1,000 oaks, one change per trial',grid(tableFor(trial,false)),
'Restoring inset modules and their full arrangements raises masked overlap. Disabling masking exposes empty texture area and disables the bark rejection. Single-sided rendering loses underside detail. Restricting shadow casters to the nearest band saves geometry but removes gameplay shadows. The compact trial changes geometry, atlas and caster range together. smallMap isolates the reduced material and atlas. flat changes only the relief to a portrait. These measure aggregate effects, without dedicated memory bandwidth or shader counters.',
grid([['Mixed forest','Raw fragments','Masked fragments','Covered pixels','Mean masked layers'],...bench.rows.filter(r=>r.mix&&r.shadows&&r.pass<5).map(r=>[r.test,r.raw.fragments,r.cut.fragments,r.cut.covered,f(r.cut.overdraw)])]),
'The V7 camera sees fewer covered pixels in the fixed mixed stand. The masked fragment total falls slightly while the average per occupied pixel rises. V7 misses the V6 layers baseline and the 12–14 goal. It improves on V6 triangles but remains over the 310,000 target. It retains 50 calls.',
'The initial V7 run is in first.json. GPU medians and tails vary between runs. The numbers do not establish a repeatable speedup or physical mobile readiness.',
'## Warcamp',
'The original, V6 and V7 browser snapshots matched all '+points(before).length+' tree locations and species, '+before.colliders+' colliders, collision fingerprints, blocked cells and navigation costs. The Warcamp and controlled trials use WebGL2. The WebGPU studio capture checks backend compatibility. Physical mobile and networked multiplayer validation remain open.',
'## Reproduce',
'Start node node_modules/vite/bin/vite.js --config tools/crown-vite.mjs --port 5792 --host 127.0.0.1. Run node tools/oak7.mjs TASK with area, bake, all, gpu, stand, bench, trial and video in sequence. Save bench.json as repeat1.json and run bench again before reporting. Video requires FFmpeg. Set OAK_V7=yes for node tools/botanical-camp.mjs 7 6 before. Run node tools/oak7-sheets.mjs --measure, node tools/oak7-report.mjs, node tools/oak7-sheets.mjs and python tools/oak7-package.py.'
]
writeFileSync(dir+'review.md',report.join('\n\n')+'\n')

