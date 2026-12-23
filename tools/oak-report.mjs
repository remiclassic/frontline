import {readFileSync,writeFileSync} from 'node:fs'
const dir='docs/oak-v2/'
const data=file=>JSON.parse(readFileSync(dir+file+'.json'))
const rows=data('bench').rows
const fmt=n=>n==null?'—':n.toFixed(3)
const finalOak=data('pure').rows.find(r=>r.species==='candidate')
const finalMix=rows.find(r=>r.species==='candidate'&&r.count===1000)
const lines=['# Ironwood Oak V2 rendering trials','',
'[Open visual review](index.html) · [Original concept](reference.png) · [Migration inventory](../ironwild-botanical/migration.md)','',
'Use play.html?camp&botanicalV2=oak for an oak-only preview. Use botanical=oak for V1, or remove both options to restore the original. The legacyTree=oak override wins. The general botanical=all flag retains V1 unless V2 is explicitly selected. Approved Crownpine V4 is unchanged.','',
'## Timing conditions','',
data('bench').adapter+'. WebGL2, 800 × 450, fixed 55° camera at (0, 6, 0) facing (0, 4, −42), seed 66, 1024² shadow map. The same placements and camera were used for each pass. The mix cycles oak, broad, birch, maple, pine, fir, wisteria and cedar. Only oak changes between V1 and V2. Each trial ran 15 warm-up frames and 80 samples with shadows off and then on. GPU values come from available non-disjoint timer queries. CPU values measure submission. Scheduling and query variation prevent a general speed claim.','',
'The layer proxy counts rasterized samples without depth rejection per covered pixel. It includes visible wood and opaque material regions. It does not measure GPU time spent testing alpha. Raw and masked counts use the material side setting. Check the coverage column alongside the layer means.','',
'## Paired trials','',
'| Stand | Count | Model | Shadows | Calls | Triangles | Geometry KiB | Covered px | Raw / masked layers | CPU p50 / p95 ms | GPU p50 / p95 ms |',
'|---|---:|---|---|---:|---:|---:|---:|---|---|---|']
for(const [kind,source] of [['Mixed',rows],['Oak',data('pure').rows],['Mesh-only mix',data('mesh-mixed').rows],['Mesh-only oak',data('mesh-oak').rows]]){
 for(const r of source){
 if(kind.startsWith('Mesh')&&(r.species!=='candidate'||r.count!==1000))continue
 lines.push('| '+[kind,r.count,({candidate:'V2',legacy:'Original',v1:'V1'})[r.species],r.shadows?'On':'Off',r.calls,r.triangles,(r.bytes/1024).toFixed(1),r.cut.covered,fmt(r.overdraw)+' / '+fmt(r.cut.overdraw),r.cpu.slice(0,2).map(fmt).join(' / '),r.gpu.slice(0,2).map(fmt).join(' / ')].join(' | ')+' |')
 }
}
lines.push('','Geometry is the sum of indexed attributes across the five levels per tested species. Instance buffers and textures are separate. V2 reserves approximately 16 MiB desktop or 4 MiB compact for both oak sheets when decoded as RGBA8 with mipmaps. WebP reduces transfer bytes. These are estimates, not measured driver allocations.','',
'The first full-mesh oak trial averaged 24.27 masked layers at 1,000 trees. The final trial with a simpler middle level, revised lower forks and two crossed atlas views measured '+finalOak.cut.overdraw.toFixed(2)+' layers. Coverage changed too. Mixed coverage changed from 173,897 pixels in V1 to '+finalMix.cut.covered.toLocaleString('en-US')+' in V2. The final mixed trial measured '+finalMix.cut.overdraw.toFixed(2)+' masked layers. The original mixed baseline remains lower at 10.36 layers. V2 submits more triangles than V1.','',
'## Traversal and shadows','',
'The 1440 × 900 path follows a curved clearing for 120 frames at 1.68 m nominal eye height. The instancer recomputes LOD as the camera advances. The final two passes use the same night light with the near displacement shader removed and restored. These are browser-paced intervals, including rendering and scheduling. First 15 frames and the capture frame are excluded.','',
'| Trail | Median ms | p95 ms |','|---|---:|---:|')
for(const file of ['day','night','still','wind']){
 const samples=data(file).filter((_,i)=>i>=15&&i!==44).sort((a,b)=>a-b)
 lines.push('| '+[file,fmt(samples[Math.floor(samples.length*.5)]),fmt(samples[Math.floor(samples.length*.95)])].join(' | ')+' |')
}
lines.push('','Desktop casts at levels 0 and 1. Touch substitutes the level 1 mesh at level 0 and disables subsequent live casters. A dedicated shadow-only mobile proxy is still pending. The last two levels reuse the same 16-triangle crossed views for each habit and season. Oblique views, slopes and transitions between seed-specific geometry and the canonical baked view require gameplay review. Terrain burial follows the existing slope heuristic. Each root does not sample terrain independently.','',
'## Regression investigation','',
'- The pot test at (16, 13) meets a box centered at (16.083, 12.817) and a cylinder at (15.73, 13.64). Neither has the trunk flag. The cache location cleared the same probe.',
'- The smith test at (−18.65, −9.45) meets the large Armory box centered at (−22.2625, −8). The aisle first contacts the narrow box centered at (−17.9065, −8).',
'- Sightlines to the upper signs hit Ironwild Tailor on the left and Ironwild Quartermaster plus an unnamed mesh on the right.',
'- WarTable.campSection maps command directly to play. The test expects hub, play, hub as a function of a second page argument.',
'- These five checks failed with the preview disabled. The oakWorld test compares the two layouts with only image loading stubbed in Node. Existing stores, scene props and navigation logic are unchanged.','',
'The full suite before final fork and UV edits passed 4,305 checks, skipped one and reproduced these five failures. The final focused run passed all 34 checks. TypeScript and the local production build passed.', '',
'## Deferred work','',
'Keep the individual landmark trees, Valen and Western miniatures, SkylineTree backdrops, breakable DynProps and falling Valley trees on their current paths. See the migration inventory for attachment and interaction constraints. All other V2 species await oak approval. Physical mobile hardware, networked play, WebGPU timings and release approval are outstanding.','',
'## Reproduction','',
'Start Vite with tools/crown-vite.mjs on 127.0.0.1 port 5792. Run node tools/oak-atlas.mjs for brush textures. Run node tools/oak-review.mjs with each of bake, all, gpu, forest, pure and bench in that order. Run node tools/oak-sheet.mjs and node tools/oak-report.mjs. Historical mesh-only captures remain frozen. Recheck the written interpretation after each trial.')
writeFileSync(dir+'results.md',lines.join('\n')+'\n')
