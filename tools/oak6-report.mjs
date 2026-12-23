import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='docs/oak-v6/',read=name=>JSON.parse(readFileSync(dir+name+'.json','utf8'))
const bench=read('bench'),trial=read('trial'),area=read('area')
const before=read('before'),points=s=>s.trees.flatMap(([id,n,a])=>Array.from({length:n},(_,i)=>id+' '+a.slice(i*2,i*2+2).join(' '))).sort()
for(const id of ['5C','6']){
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
 return [r.test==='old'?'Original':r.test==='C'?'V4C':r.test==='6'||r.test.startsWith('5')?'V'+r.test:r.test,r.triangles,r.calls,f(r.raw.overdraw),f(r.cut.overdraw),on?f(r.light.overdraw):'—',times('gpu',0),times('gpu',1),times('cpu',0)]
 })]
}
const table=tableFor(bench,true)
writeFileSync(dir+'summary.js','window.measures='+JSON.stringify(table))
console.table(table)
const grid=([header,...rows])=>[header,header.map(()=> '---'),...rows].map(row=>'| '+row.join(' | ')+' |').join('\n')

const t=read('transitions'),mean=k=>area[k].heights.slice(0,8).reduce((a,b)=>a+b)/8
const report=[
'# Ironwood Oak V6 • Master canopy',
'Use play.html?camp&oakV6=master for the local preview. Removing oakV6 restores the earlier selection. legacyTree=oak overrides the preview. No rollout, mobile hardware approval or multiplayer sign-off.',
'## A • Composition',
'Ten limbs feed six loose groups. Compared with the supplied painting the summit is broader and the lower right is more open. The left sweep exposes the elbow and the rear leader breaks the top edge. The eight-direction mean masked vertical extent rose by '+f(100*(mean("6")/mean("5C")-1))+'% at fixed height, just below the 15–25% experiment. Further lowering would crowd the visible root and trunk. The 640-square measurement isolates the foliage and shoot geometry, excluding the structural skeleton.',
grid([['Oak','Height px','Side area px','Overhead px','Hero triangles'],...['C','5A','5C','6'].map(k=>[k==='C'?'V4C':'V'+k,f(mean(k)),Math.round(area[k].mean),area[k].top,area[k].triangles])]),
'## B • Light and pigment',
'The V5C leaf library retains its painted gradients. Hero foliage normals blend 57% toward a shared upward shoot direction. Height, aspect, branch family, tip exposure and inward growth bias the seven-step teal to gold palette. The lower right stays cooler than the summit. Root-to-tip vertex occlusion and the bright underside palette approximate diffuse fill without a transmission pass. Two-sided leaf shading remains. The mask rejects reverse-facing bark after rasterization, so it does not save the original texture fetch. Roughness stays at 0.96. The painting still has deeper pooled shadows and more selective rim light.',
'## C • Wood and dressing',
'Local changes strengthen collars, vary the bark ridges and warm patches, flare the base and bend the exposed roots. The optional dressOak helper in tools/oak6-ground.js accepts seed, biome and importance. It batches rocks, moss, grasses, white and purple flowers, ferns, leaf litter and mushrooms by geometry. Only the landmark plate uses it. The ground kit is excluded from all forest trials and Warcamp placements.',
'## D • Distance',
'LOD0 uses the V5 authored blade outlines with one intermediate station removed. LOD1 keeps young blades, uses a central fold and replaces selected inset runners with six-triangle fans. LOD2 uses a 30-triangle camera-oriented relief with a baked portrait, so it has limited side parallax. LOD3 and the last engine band share an eight-triangle portrait. Mobile starts at the gameplay mesh with 1024 atlases, fixed cutout threshold, simpler pigment math and nearest-band shadows.',
'Fixed front view, normalized to 9.8 units. Image masks use RGB distance over 29 from the backdrop on the 1000-square WebP plates. Brightness is weighted display RGB on that mask. Intersection over union compares each row to the previous band and mobile to hero. These are image estimates. They do not test temporal popping during movement. The greatest difference is at the first baked band, especially around the open lower limbs.',
grid([['View','Area px','Brightness / 255','Overlap %'],...Object.entries(t).map(([k,v])=>[k,v.pixels,f(v.brightness),f(100*v.iou)])]),
'## E • Controlled profiling',
bench.adapter+'. WebGL2, 800 × 450, 55° vertical view from (0,6,0) toward (0,4,−42), key (−12,30,−2), 1024 shadow map, identical seed and transforms. Each condition runs 15 warmups then 80 frames, twice in opposite order. GPU samples use available non-disjoint elapsed queries. CPU measures update and submission. Timing pairs are milliseconds. The mixed stand contains 125 oaks and seven equally represented species. Original uses the historical library throughout. The other versions share the same seven non-oak species.',
'Raw and masked layers are additive fragments per occupied pixel with depth rejection disabled and a 255-layer cap. Light coverage measures casters separately. These metrics do not count hardware shader invocations. Triangle and draw counts include the shadow pass when enabled.',
'### Mixed, shadows enabled',grid(table),'### Mixed, shadows disabled',grid(tableFor(bench,true,false)),
'### 1,000 oaks, shadows enabled',grid(tableFor(bench,false)),'### 1,000 oaks, shadows disabled',grid(tableFor(bench,false,false)),
'### 1,000 oaks, one change per trial',grid(tableFor(trial,false)),
'Restoring inset modules and their full arrangements raises masked overlap. Disabling masking exposes empty texture area and disables the bark rejection. Single-sided rendering loses underside detail. Restricting shadow casters to the nearest band saves geometry but removes gameplay shadows. The compact trial changes geometry, atlas and caster range together. smallMap isolates the reduced material and atlas. flat changes only the relief to a portrait. These measure aggregate effects, without dedicated memory bandwidth or shader counters.',
'The first 15.17-layer pass in first.json dropped more small leaves. The revised LOD1 retains them for better silhouette continuity. The final result clears the V4C masked baseline and keeps the 50 calls. Triangles remain above 310,082. Neither 12–14 layers nor a repeatable GPU speedup has been demonstrated.',
'## F • Warcamp',
'The original, V5C and V6 browser snapshots matched all '+points(before).length+' tree locations and species, '+before.colliders+' colliders, collision fingerprints, blocked cells and navigation costs. The Warcamp and controlled trials use WebGL2. The WebGPU studio capture checks backend compatibility. Physical mobile and networked multiplayer validation remain open.',
'## Reproduce',
'Start node node_modules/vite/bin/vite.js --config tools/crown-vite.mjs --port 5792 --host 127.0.0.1. Run node tools/oak6.mjs TASK with area, bake, all, gpu, stand, bench and trial in sequence. Set OAK_V6=yes for node tools/botanical-camp.mjs 6 5C before. Run node tools/oak6-sheets.mjs --measure, node tools/oak6-report.mjs, node tools/oak6-sheets.mjs and python tools/oak6-package.py.'
]
writeFileSync(dir+'review.md',report.join('\n\n')+'\n')
