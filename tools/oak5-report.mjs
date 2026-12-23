import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='docs/oak-v5/',read=name=>JSON.parse(readFileSync(dir+name+'.json','utf8'))
const bench=read('bench'),trial=read('trial'),area=read('area')
const before=read('before'),points=s=>s.trees.flatMap(([id,n,a])=>Array.from({length:n},(_,i)=>id+' '+a.slice(i*2,i*2+2).join(' '))).sort()
for(const id of ['5A','5B','5C']){
 const sample=read(id)
 for(const field of ['colliders','geometry','blocked','cost'])assert.equal(sample[field],before[field],field)
 assert.deepEqual(points(sample),points(before))
}
const f=x=>x==null?'—':x.toFixed(2)
const modules=read('modules').map(({triangles,compact,counts},i)=>{
 const {raw,cut}=counts[0]
 return {name:['Terminal flush','Outward bough','Horizontal arm','Dense overlap','Drooping lateral','Broken crown edge'][i],triangles,compact,keep:f(100*cut.fragments/raw.fragments),layers:f(cut.overdraw),counts}
})
const tableFor=(data,mix,on=true)=>{
 const rows=data.rows.filter(x=>x.mix===mix&&x.shadows===on)
 return [['Design','Triangles','Calls','Raw layers','Masked layers','Light layers','GPU p50 ms','GPU p95 ms','CPU p50 ms'],...rows.slice(0,rows.length/2).map(r=>{
 const paired=rows.filter(x=>x.test===r.test)
 assert.equal(paired.length,2)
 assert.equal(paired[0].cut.covered,paired[1].cut.covered,r.test+' masked area drift')
 assert.equal(paired[0].cut.fragments,paired[1].cut.fragments,r.test+' masked layer drift')
 const times=(metric,i)=>paired.map(x=>f(x[metric][i])).join(' / ')
 return [r.test==='old'?'Original':r.test==='C'?'V4C':r.test.startsWith('5')?'V'+r.test:r.test,r.triangles,r.calls,f(r.raw.overdraw),f(r.cut.overdraw),on?f(r.light.overdraw):'—',times('gpu',0),times('gpu',1),times('cpu',0)]
 })]
}
const table=tableFor(bench,true)
writeFileSync(dir+'summary.js','window.measures='+JSON.stringify({modules,table}))
console.table(table)
const grid=([header,...rows])=>[header,header.map(()=> '---'),...rows].map(row=>'| '+row.join(' | ')+' |').join('\n')
const parts=[
'# Ironwood Oak V5 • Art review',
'Opt-in study only. Open play.html?camp&oakV5=A, B or C. Remove oakV5 for the previous selection. legacyTree=oak restores the original. Other species and live Crownpine retain their existing selection.',
'## Artistic read',
'V5C is the strongest starting point for the branch silhouette. Its low sweeping arm opens onto the twisting trunk and the outer leaves split into smaller tips. The high rear shoot still stands apart. The concept has deeper shadow masses, clearer separation between adjacent leaf groups and less angular bark. V5A has a looser edge. V5B conceals folded spines beneath its fans but adds overlap. The mobile profile preserves the broad outline with fewer folds. The fixed distant portrait softens the edge and loses parallax.',
'The six standalone studies preceded tree assembly. All six expose a continuous stem and folded leaves in the underside and wire views. The dense module is used at selected forks. Ten illustrated shapes and four multi-leaf tiles share a WebP sheet with bark and moss. Smaller lobes and multi-leaf illustrations target the requested apparent size reduction. No calibrated per-leaf percentage is established.',
'V5A alternates seeded shoots along the branch directions. V5B places opaque folded interiors and flanking fans. V5C uses authored compositions for ten primary forks and independent secondary angles. Each grows from the existing woody scaffold. Offline components are merged into shared indexed tree meshes, then instanced by tree and LOD. They require no separate per-shoot draw. Desktop and compact use 2048 and 1024 atlases. WebP reduces transfer size. GPU texture compression has not been verified.',
'## Isolated modules',
'Retention is masked fragments divided by raw fragments. Area counts unique masked pixels. Stems are included. See modules.json for peaks and raw counts.',
grid([['Branch','View','Full / compact triangles','Area','Retained %','Layers'],...modules.flatMap(m=>m.counts.map(({view,raw,cut})=>[m.name,view,m.triangles+' / '+m.compact,cut.covered,f(100*cut.fragments/raw.fragments),f(cut.overdraw)]))]),
'## Crown coverage',
'640 square. Mean across eight azimuths and one separate overhead sample. The measurement excludes the structural skeleton but includes V5 module stems. Broad overhead coverage coexists with larger side gaps than V4A. Compare the undecorated gallery plates first.',
grid([['Design','Mean side pixels','Overhead','Near triangles'],...Object.entries(area).map(([k,a])=>[k.length===1?'V4'+k:k.toUpperCase().replace(/^5/,'V5'),Math.round(a.mean),a.top,a.triangles])]),
'## Controlled renderer trials',
bench.adapter+'. WebGL2, 800 × 450, 55° camera at (0,6,0) toward (0,4,-42), key at (−12,30,−2), 1024 shadow map. Fixed 1,000 positions with 125 oaks in the eight-species mix. Original uses legacy versions for every species. V4C and V5 share the other seven species. Each condition has 15 warmups then 80 frames, repeated in reverse design order. Pairs show the individual runs. GPU timestamps reflect available non-disjoint queries. CPU measures update and submission. Timing scatter prevents a speed claim.',
'Layers are additive fragments per covered pixel without depth rejection, clamped at 255 per pixel. Light layers use the caster projection separately. These estimates differ from hardware fragment invocations. Triangles and calls include shadow work when enabled.',
'### Mixed • shadows on',grid(table),'### Mixed • shadows off',grid(tableFor(bench,true,false)),
'### Oak only • shadows on',grid(tableFor(bench,false)),'### Oak only • shadows off',grid(tableFor(bench,false,false)),
'### Diagnostic changes • oak only',grid(tableFor(trial,false)),
'Controls use V5C except noCore which removes the V5B spine. singleSide culls back faces and risks losing foliage from below. crossed adds distant planes. solid disables alpha masking. nearCaster restricts shadows to the closest band. compact substitutes cheaper geometry and a shorter shadow range. These are isolated experiments. The preview keeps double-sided leaves and the normal shadow range. V5 misses the 12–14 mixed-layer goal. The excluded run in cold.json showed inconsistent V4C masked coverage before all species were preloaded. The report requires matching covered pixels and fragments in both directions. The initial pass before widening and tilting the lateral fans is archived in initial.json and initial-area.json.',
'## Integration',
'Warcamp compared '+points(before).length+' tree positions and species plus '+before.colliders+' colliders. Positions, collision fingerprints, blocked navigation cells and costs matched the original in all three previews. Local checks cannot establish multiplayer synchronization or physical mobile performance. Both remain required alongside art approval before release.',
'## Reproduction',
'Run node tools/oak5-author.mjs and node tools/ironwood-atlas.mjs --v5. Serve the project with node node_modules/vite/bin/vite.js --config tools/crown-vite.mjs --port 5792 --host 127.0.0.1. Run node tools/oak5-modules.mjs and inspect the branch plates before assembly. Run node tools/oak4.mjs TASK --v5 for area, bake, all, gpu, stand, bench and trial separately. Set OAK_V5=yes for node tools/botanical-camp.mjs 5A 5B 5C before. Run node tools/oak5-report.mjs, node tools/oak5-sheets.mjs and python tools/oak5-package.py.'
]
writeFileSync(dir+'review.md',parts.join('\n\n')+'\n')
