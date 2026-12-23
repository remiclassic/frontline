import {readFileSync,writeFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='docs/oak-v3/'
const read=name=>JSON.parse(readFileSync(dir+name+'.json'))
const fmt=n=>n==null?'—':n.toFixed(3)
const before=read('before'),after=read('desktop')
for(const field of ['geometry','colliders','blocked','cost'])assert.deepEqual(before[field],after[field])
const points=sample=>sample.trees.flatMap(([id,n,a])=>Array.from({length:n},(_,i)=>id+' '+a.slice(2*i,2*i+2).join(' '))).sort()
assert.deepEqual(points(before),points(after))
const report=['# Ironwood Oak V3 · Review measurements','',
'[Visual review](index.html) · [Comparison](comparison.png) · [Foliage studies](prototypes.png) · [Illustrated leaf sheet](leaves.png)','',
'Preview with play.html?camp&botanicalV3=oak. Omit the parameter to restore defaults. Use botanicalV2=oak or botanical=oak to view earlier studies. The legacyTree=oak override has priority over all three. V3 is confined to oak.','',
'## Decision record','',
'Keep the woodland plan in review. At 1,000 trees, masked layers changed from 16.79 to 17.17 for the mixed stand and from 20.29 to 20.71 for the oak-only stand. The mixed target of 12 to 14 remains open. Mixed draw calls stayed at 50 with shadows. Triangle counts fell but the mixed geometry footprint rose. The two V3 median GPU samples for the mixed stand, 0.424 and 0.423 ms, fall within the range of the two V2 medians, 0.385 to 0.473 ms. There is no established frame-time gain.','',
'The first full V3 oak-only stand reached 40.27 layers. Reorienting leaf faces reduced that to 23.82. The middle-level bake measured 19.34, before the final widening of the outer clusters. The final oak-only screen coverage is about 6.9% below V2. The early bake preserves a detailed contour but sacrifices parallax. The depth prepass increased the single-species draw count from 8 to 13 and was left out. The mobile configuration retains only the nearest caster tier.','',
'TypeScript, the production build and 45 focused tests passed. The full project suite was not rerun for V3. The prior five baseline failures tracked during V2 remain outside this oak-only review.','',
'## A and B · Foliage laboratory','',
'Each row uses 100 identical instanced modules, the same rotations, camera, 800 × 450 buffer and key light. The same 2048² texture is shared across prototype variants. Each timed run uses 12 warm-up and 64 sample frames. GPU times are medians of available non-disjoint WebGL2 timer queries in milliseconds. Coverage is counted in pixels. Compare raw layers with masked layers to see the effect of transparent space.','',
'| Module | Triangles each | Coverage | Raw | Masked | GPU run 1 | GPU run 2 | Atlas MiB |','|---|---:|---:|---:|---:|---:|---:|---:|']
const row=a=>report.push('| '+a.join(' | ')+' |')
for(const [name,s] of Object.entries(read('lab')))row([name,s.triangles,s.cut.covered,fmt(s.raw.overdraw),fmt(s.cut.overdraw),...s.gpu.map(fmt),'21.33'])
report.push('','B provided the best masked-layer count of A through D. A exposed bare twigs, C hid the center at a substantial overlap cost, and D provided a stronger underside. B and rectangle vary the geometry around the same six sprays. Core and fitted isolate the interior volume on the five-spray treatment. The first combined study is named master. The final outward-facing module is named shell in the data. It contains leaf surfaces, with no solid core. The study uses a central module. Satellite sprays face outward with fewer leaves.','',
'## C through G · Model and materials','',
'| Habit | Near | Compact | Middle | Far | Horizon |','|---|---:|---:|---:|---:|---:|')
read('geometry').forEach((group,i)=>row([['Young','Mature','Broad','Slender','Dense','Elder','Windswept','Hero'][i],...group.map(([tris,bytes])=>tris+' / '+fmt(bytes/1024))]))
report.push('','Each entry is triangles / KiB of indexed geometry. The nearest two levels remain three-dimensional. Starting at level 2, crossed views share the silhouette atlas and retain the main crown colors. They are season- and habit-specific, baked at seed 66. Individual seed differences disappear at this distance. Check oblique views, overhead angles and silhouette changes on hardware.','',
'The flared rings, exposed roots and smaller forks use model-space ground contact plus the existing placement slope offset. They do not individually conform to terrain samples. The knot lip and branch collars are overlapping sculpted geometry. Clay reveals some intersections. The review-only flower bed is excluded from gameplay and performance captures.','',
'| Sheet | WebP KiB | Estimated RGBA8 MiB with mips |','|---|---:|---:|')
for(const [s,pixels] of [['2048',2048**2],['1024',1024**2],['crowns-2048',2048*1024],['crowns-1024',1024*512]]){
 const f='ironwood-'+s+'.webp'
 row([f,fmt(statSync('src/world/'+f).size/1024),fmt(pixels*4*4/3/1048576)])
}
report.push('','Texture memory is estimated from dimensions. WebP is transfer compression. The full oak pair is approximately 32 MiB decoded and the compact pair 8 MiB. This excludes driver overhead, instance buffers, unrelated species and renderer targets.','',
'## H · Controlled trials','',
read('bench').adapter+'. WebGL2, 800 × 450, 55° perspective from (0,6,0) looking at (0,4,−42), 1024² shadow map. The fixed sequence cycles oak, broad, birch, maple, pine, fir, wisteria and cedar. V1, V2 and V3 share the seven non-oak species. The original baseline uses the original library throughout. Each pass tests shadows off and on with 15 warm-up frames and 80 samples, then repeats in reverse model order.','',
'Raw and masked layers are additive, depth-disabled sample counts per covered pixel. This measure includes wood, counts backfaces for double-sided materials and saturates at 255. It is not a measure of actual fragment time. CPU times measure submission. GPU p50 and p95 use available non-disjoint timer queries. Timing variation prevents a general speed claim.','')
const runs=(title,files)=>{
 report.push('### '+title,'','| Stand | Count | Model | Shadows | Calls | Tris | KiB | Pixels | Raw / masked | CPU p50 / p95 | GPU p50 / p95 |','|---|---:|---|---|---:|---:|---:|---:|---|---|---|')
 for(const [label,file] of files)for(const r of read(file).rows){
 if(file!=='bench'&&file!=='pure'&&!r.shadows)continue
 row([label,r.count,({legacy:'Original',v1:'V1',v2:'V2',candidate:'V3',proxy:'Near caster only',compact:'Compact',prepass:'Depth prepass',baked:'Bake at L2',front:'Front only'})[r.species],r.shadows?'On':'Off',r.calls,r.triangles,fmt(r.bytes/1024),r.cut.covered,fmt(r.overdraw)+' / '+fmt(r.cut.overdraw),r.cpu.slice(0,2).map(fmt).join(' / '),r.gpu.slice(0,2).map(fmt).join(' / ')])
 }
 report.push('')
}
runs('Final trials',[['Mixed','bench'],['Oak','pure']])
runs('One change at a time',[['Oak','ablate']])
report.push('The depth prepass clones only the visible static batches with color writes disabled and the original mask and wind. Its extra geometry and draws are included in frame costs. The layer proxy is measured before adding the depth pass. Near caster only removes level 1 shadows. Compact substitutes the lower-cost mesh and smaller texture pair and uses a single caster tier. It is a desktop emulation.','')
runs('Earlier construction trials',[['First version','initial-ablate'],['Oriented leaves','switch']])
report.push('The initial combined tree placed two-sided leaves inside neighboring clusters. Front-only rendering reduced overlap but removed some undersides. The oriented version turns selected surfaces down and prunes inward fans. In the switch trial the same scaffold used a bake starting at level 2. The final crown widened its outer reach after that comparison. Historical JSON retains the earlier results.','',
'### Field verification','',
'Day and night field captures use the same mixed clearing and a 120-frame first-person path. The final two passes remove and restore the position shader at night. Browser-paced p50 / p95 frame intervals exclude warm-up and screenshot frames.','')
for(const name of ['day','night','still','wind']){
 const values=read(name).filter((_,i)=>i>=15&&i!==44).sort((a,b)=>a-b)
 report.push('- '+name+' '+fmt(values[Math.floor(values.length*.5)])+' / '+fmt(values[Math.floor(values.length*.95)])+' ms')
}
report.push('','Warcamp default and V3 matched for '+before.colliders+' collider bounds, '+points(before).length+' vegetation placements, blocked-cell and movement-cost hashes. The focused tests also compare the underlying collider and navigation data. WebGPU and WebGL2 studio images are included. Live multiplayer, physical mobile hardware and art approval remain pending.','',
'### Reproduction','',
'Start Vite on 127.0.0.1 port 5792 with tools/crown-vite.mjs. Run node tools/ironwood-atlas.mjs, node tools/oak-lab.mjs and node tools/oak-review.mjs bake --master. Run node tools/oak-master.mjs with no argument and again with gpu. Run tools/oak-review.mjs separately with forest, pure, bench and ablate, each followed by --master. Set OAK_MASTER=yes for node tools/botanical-camp.mjs desktop before. Finish with node tools/oak-v3-sheets.mjs, node tools/oak-v3-report.mjs and python tools/oak-v3-package.py. The frozen initial and switch files document earlier geometry.')
writeFileSync(dir+'results.md',report.join('\n')+'\n')
