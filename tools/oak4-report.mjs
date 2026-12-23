import {readFileSync,writeFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='docs/oak-v4/'
const read=s=>JSON.parse(readFileSync(dir+s+'.json'))
const area=read('area'),bench=read('bench'),trial=read('trial')
const names={old:'Original',v2:'V2',v3:'V3',A:'V4A',B:'V4B',C:'V4C'}
const short=n=>n==null?'—':n.toFixed(2),time=n=>n==null?'—':n.toFixed(3)
const report=[],push=(...s)=>report.push(...s),line=a=>push('| '+a.join(' | ')+' |')
const matching=read('before')
const points=s=>s.trees.flatMap(([id,n,a])=>Array.from({length:n},(_,i)=>id+' '+a.slice(i*2,i*2+2).join(' '))).sort()
for(const ver of ['A','B','C']){
 const candidate=read(ver)
 for(const key of ['geometry','blocked','cost','colliders'])assert.equal(candidate[key],matching[key],key+' '+ver)
 assert.deepEqual(points(candidate),points(matching))
}
const heads=['Model','Oak layers','Mixed layers','Mixed draws','Mixed triangles','Visible crown vs V3']
const summary=[heads]
const rows=(key,mix)=>bench.rows.filter(r=>r.test===key&&r.mix===mix&&r.shadows)
const delta=id=>area[id]?((area[id].mean/area.v3.mean-1)*100).toFixed(1)+'%':'—'
const fixed=(v)=>v.toLocaleString('en-US')
for(const id of Object.keys(names)){
 const oak=rows(id,false)[0],mix=rows(id,true)[0]
 summary.push([names[id],short(oak.cut.overdraw),short(mix.cut.overdraw),mix.calls,fixed(mix.triangles),delta(id)])
}
push('# Ironwood Oak V4 · Art and rendering review','',
'[Open the gallery](index.html) · [Lineup](comparison.png) · [Presentation](presentation.png) · [Raw forest trials](bench.json) · [One-change trials](trial.json)','',
'The oak is a local opt-in. Use play.html?camp&oakV4=A, play.html?camp&oakV4=B or play.html?camp&oakV4=C. Earlier selections botanicalV2=oak and botanicalV3=oak remain available. Removing the new flag restores the previous selection. legacyTree=oak takes priority over all three.','',
'## Three options under matching conditions','',
'All six studio models use seed 66, a 9.8 m displayed height, fixed 13.84 m orthographic framing, camera distance 32 m, identical sun, skylight, renderer exposure, background and 1,000 × 1,000 resolution. The concept is cropped from the supplied painting. Its original lighting and perspective remain intact. The studio bed is optional scenery. The canopy light gradient uses the eight supplied colors.','',
'The 1,000-tree stands use the same sequence and transforms as the V2 and V3 trials. The mixed stand cycles oak, broad, birch, maple, pine, fir, wisteria and cedar. Only the oak changes among V2, V3 and the three V4 trials. Original uses the original library throughout. The mixed stands hold 125 oaks.','')
line(heads);line(heads.map(()=> '---'));summary.slice(1).forEach(line)
const html='<h2>Measured tradeoffs</h2><p>1,000 trees with shadows. The last column measures projected leaf coverage over eight directions. It is a visual proxy for fullness, not a measurement of physical volume.</p><div style="overflow:auto"><table>'+summary.map((a,i)=>'<tr>'+a.map(x=>i?'<td>'+x+'</td>':'<th>'+x+'</th>').join('')+'</tr>').join('')+'</table></div><p><a href="results.md">Full measurements and test conditions</a></p>'
writeFileSync(dir+'summary.js','window.measures='+JSON.stringify(html))
push('','### What the trials show','',
'All three keep the 50-draw limit and the preferred 320,000-triangle ceiling in the mixed stand. None reaches 12–14 layers. A is the only option within the 15–25% range on the eight-view coverage proxy. B has the largest overhead projection and the clearest grouped edge leaves. C minimizes both triangle count and masked overlap, with less visible leaf separation on the compact mesh. The painting still has less regular shoulders and a more irregular root line.','',
'On B, restoring buried surfaces takes the oak-only proxy from 18.07 to 20.03 layers. Enabling two-sided surfaces raises it to 28.39. Restoring two crossed distant planes raises it to 19.25. Removing the sculpted blades reduces it to 16.78 and loses detail on the edges. The shadow-camera proxy falls from 6.67 to 4.24 on compact. The seven non-oak species in the mixed test are unchanged from the botanical comparison and contribute to the remaining cost.','',
'The two mixed-stand median GPU times in milliseconds were A 2.70 and 7.02, B 7.37 and 7.23, C 7.33 and 7.30. V3 recorded 0.44 and 8.48. These swings make a speed ranking unreliable. The overdraw and triangle counts were stable across repeats.','',
'### Shape and coverage','',
'The coverage study isolates foliage by removing the wood index range. It counts alpha-tested pixels in eight 640 × 640 orthographic projections at 45° intervals. The overhead projection is recorded separately. This does not measure physical volume, softness, or perceived depth. All V4 designs use ten principal crowns. Smaller clusters fill selected seams. V4A emphasizes round shoulders, V4B uses the most folded blades in directional groups, and V4C relies on continuous painted surfaces.','')
line(['Model','Near triangles','Mean canopy px','Overhead px','Change vs V3'])
line(['---','---','---','---','---'])
for(const [id,v] of Object.entries(area))line([names[id],v.triangles,v.mean.toFixed(1),v.top,delta(id)])
push('','### Performance and interpretation','',
bench.adapter+'. The WebGL2 test uses an 800 × 450 buffer, 55° perspective, eye at (0,6,0) looking at (0,4,−42) and 1,024² shadow map. Models run in forward and reverse order with 15 warm-up and 80 timed frames per setting. CPU measures submission. GPU medians and p95 use available non-disjoint elapsed-time queries. The two repeats are shown separately. Driver and browser variance is large. No general speedup is established.','',
'Masked layers count surviving raster samples per covered pixel with depth rejection disabled. Raw layers skip the alpha test. Counts saturate at 255. The light column repeats the masked proxy using the directional shadow camera and caster tiers in the same 800 × 450 analysis buffer. It is a proxy for shadow overlap, not GPU time for the shadow pass. The performance rows with shadows enabled include actual shadow rendering.','',
'The final distant oak uses one upright portrait baked from the near tree for each habit and season. Its orientation refreshes on vegetation sorts, so it has less parallax and can turn in small increments. Moving the camera incurs extra matrix writes compared with the stationary trials. The compact profile uses the second mesh, reduced sheets and a single casting tier. Hardware testing remains open. Root tips curve below ground, using existing slope-dependent burial. Individual roots do not resample the terrain. Branch collars and bark ridges blend visually but are not a watertight union.','')
function show(title,data){
 push('### '+title,'')
 const header=['Stand','Option','Shadows','Draws','Triangles','KiB','Covered px','Raw / masked','Light','CPU ms p50 / p95','GPU ms p50 / p95']
 line(header);line(header.map(()=> '---'))
 for(const r of data)line([r.mix?'Mixed':'Oak',names[r.test]??r.test,r.shadows?'On':'Off',r.calls,r.triangles,short(r.bytes/1024),r.cut.covered,short(r.raw.overdraw)+' / '+short(r.cut.overdraw),r.shadows?short(r.light.overdraw):'—',r.cpu.slice(0,2).map(time).join(' / '),r.gpu.slice(0,2).map(time).join(' / ')])
 push('')
}
show('Matched stands',bench.rows)
push('Each diagnostic changes one part of B except compact, which is a combined mobile preset. allFaces restores buried surfaces and hidden leaf geometry. allShoots restores internal shoots. rectangle uses full-width margins around the leaf atlas. noLeaves removes individual folded blades. twoSided disables culling. crossed restores V3-style crossed portraits. solid bypasses alpha testing and fills all holes, so its visual coverage changes. nearCaster disables the second casting tier. Compact uses the smaller sheets and mesh with one caster tier. The geometry KiB sum counts per-level buffers. Texture and instance memory are separate.','')
show('Isolated changes on V4B',trial.rows)
push('### Shared materials','',
'The desktop pair uses a 2,048² foliage and bark sheet plus a 2,048 × 1,024 silhouette atlas. Compact halves both dimensions. Estimated decoded RGBA8 memory with mipmaps is 32 MiB desktop or 8 MiB compact for one active design. WebP reduces transferred bytes. These figures exclude driver overhead.','')
for(const file of ['oak4-2048','oak4-1024',...['A','B','C'].flatMap(id=>['oak4-'+id+'-2048','oak4-'+id+'-1024'])])push('- '+file+'.webp · '+short(statSync('src/world/'+file+'.webp').size/1024)+' KiB')
push('','### Gameplay checks','',
'All three preview builds matched the default Warcamp for '+matching.colliders+' collider bounds, navigation cells, movement costs and '+points(matching).length+' vegetation placements. The Footbridge camera looks along the existing crossing at (116, −40). Time-of-day and first-person studies use an existing woodline near (−35, −105). No scenery was moved to clear those views. The 1,000-tree grove is a separate controlled scene.','',
'The TypeScript check, production build and 51 focused tests passed. The full project suite was not rerun. The gallery includes WebGPU studio checks, WebGL2 field captures and emulated mobile settings. Physical mobile, networked multiplayer, sustained WebGPU performance and artistic approval are outstanding.','',
'### Reproduce','',
'Run Vite on 127.0.0.1 port 5792 with tools/crown-vite.mjs. Run node tools/ironwood-atlas.mjs --v4 and node tools/oak4.mjs bake. Run tools/oak4.mjs with all, gpu, area and stand. With OAK_V4=yes run node tools/botanical-camp.mjs before A B C. Run node tools/oak4.mjs bench and then trial on an idle machine. Regenerate the gallery with node tools/oak4-report.mjs, node tools/oak4-sheets.mjs and python tools/oak4-package.py. Files prefixed first- record the previous crown layout.')
writeFileSync(dir+'results.md',report.join('\n')+'\n')
console.log(summary)
