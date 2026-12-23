import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='docs/wisteria-lod/'
const json=name=>JSON.parse(readFileSync(dir+name+'.json'))
const poses=json('audit').v1
const desktop=json('bench'),mobile=json('mobile')
const fmt=n=>Number.isFinite(n)?n.toFixed(2):'—'
const percent=x=>fmt(100*x)+'%'
const average=a=>a.reduce((x,y)=>x+y,0)/a.length
const meshes=[['Representation','Triangles','Packed mesh bytes'],['Approved master',99413,'GLB'],...json('geometry').map((g,i)=>{
 assert.equal(g.cascades,44)
 const buf=readFileSync(dir+g.name+'.bin')
 const v=buf.readUInt32LE(),count=buf.readUInt32LE(4)
 assert.equal(count,3*g.triangles)
 assert.equal(buf.length,8+v*16+count*2)
 for(let j=0;j<count;j++)assert.ok(buf.readUInt16LE(8+16*v+j*2)<v)
 return [['Gameplay','Medium','Mobile'][i],g.triangles,g.bytes]
}),['Forest',20,'Generated'],['Far / horizon',8,'Generated']]
const metrics=[['View','Compared with','Mean overlap','Worst overlap','Area vs master','Luma vs master']]
assert.equal(poses.length,32)
const names=['Master','Gameplay','Medium','Forest','Far','Mobile']
for(let i=1;i<6;i++){
 const scores=poses.map(a=>a[i].iou)
 const ratio=k=>percent(average(poses.map(a=>a[i][k]/a[0][k])))
 metrics.push([names[i],names[i===5?1:i-1],percent(average(scores)),percent(Math.min(...scores)),ratio('area'),ratio('brightness')])
}
const bench=[['Profile','Scene','Shadows','Model','Calls','Triangles','Masked layers','CPU p50 ms','GPU p50 ms','GPU p95 ms','GPU samples']]
for(const [profile,data] of [['Desktop',desktop],['Compact',mobile]]){
 assert.equal(data.rows.length,16)
 assert.equal(data.adapter,desktop.adapter)
 for(const mix of [true,false])for(const shadows of [true,false]){
  const rows=data.rows.filter(r=>r.mix===mix&&r.shadows===shadows)
  assert.deepEqual(rows.map(r=>r.test),['legacy','v1','v1','legacy'])
  for(const r of rows){
   assert.deepEqual(r.groups,rows[0].groups)
   assert.equal(r.groups.reduce((a,b)=>a+b),1000)
  }
  for(const test of ['legacy','v1']){
   const pair=rows.filter(r=>r.test===test),[a,b]=pair
   assert.equal(a.triangles,b.triangles)
   assert.equal(a.calls,b.calls)
   assert.ok(Math.abs(a.cut.overdraw-b.cut.overdraw)<.01)
   const timing=(k,i)=>pair.map(r=>fmt(r[k][i])).join(' / ')
   bench.push([profile,mix?'Mixed':'Wisteria',shadows?'On':'Off',test==='legacy'?'Legacy':'V1',a.calls,a.triangles,fmt(a.cut.overdraw),timing('cpu',0),timing('gpu',0),timing('gpu',1),pair.map(r=>r.samples).join(' / ')])
  }
 }
}
const tables=[meshes,metrics,bench]
const md=rows=>[rows[0],rows[0].map(()=>'---'),...rows.slice(1)].map(row=>'| '+row.join(' | ')+' |').join('\n')
const sections=['# Pink flowering wisteria · V1 rendering study',
'Review only. No changes to game assets or production selection.',
md(meshes),
'The approved GLB remains intact. The bake ranks whole leaf blades using 60 directions, simplifies trunk geometry and retains all 44 racemes on paired crossed cards. The shared atlas contains 88 separate raceme projections, 241 crown blossoms and 60 folded spray stamps. Their colors come from the original mesh. Flower depth is reduced at close range. The tree uses the Ironwood painted shader with a 3072 × 2048 desktop atlas and a 1536 × 1024 compact atlas.',
'At distance, each instance selects one of 16 azimuths using the source rotation. The forest uses a shallow relief mesh and a 2048² sheet. The far bands and compact portraits use a 1024² sheet. Angular hysteresis and a 1.5 m distance margin reduce switching. The night tint follows the V8 setting. Desktop portraits use 42% of the original linear intensity when the adjacent 3D band casts shadows. Compact uses an unshaded portrait because its medium band does not cast. The projected ground shadow still ends at the caster boundary. Distant shading is baked and local light changes, angular jumps or steep viewing angles may still be visible.',
'## Silhouette checks',
md(metrics),
'The studio comparisons use shadows off. 32 headings spaced by 11.25° include views between atlas samples. Orthographic captures at 384² use the same scale and studio rig, with a screen RGB distance threshold of 29 from the backdrop. Overlap is intersection divided by union. Area and luma are averages of per-view ratios. The GLB is rendered with the game shader for comparison. The legacy tree is fitted separately only in studio images.',
'## Controlled trials',desktop.adapter,md(bench),
'Chrome WebGL2, 800 × 450, 55° vertical field of view. Camera (0,6,0) aimed at (0,4,−42). Directional light (−12,30,−2), target (0,0,−18), 1024² shadow map. The same 1,000 positions and rotations are used for pure wisteria and mixed scenes. Mixed has 125 of each species including wisteria. Only wisteria changes within a pair. Legacy is the existing treeLevels wisteria with seed 66. The 99,413-triangle art master is a visual reference and was not instanced 1,000 times.',
'Each scene uses Legacy, V1, V1, Legacy order. Shadows off then on, 15 warmup frames and 80 measured frames each. Desktop uses two shadow bands and compact one. Timing pairs show separate runs. CPU measures submission and GPU uses disjoint timer queries. Masked layers count material-mask fragments per covered pixel with depth rejection disabled and a 255-layer cap. This is a coverage diagnostic. Raw JSON contains totals, shadow-view counts, percentiles and frame intervals.',
'Compact is a desktop simulation. The studio loads both profiles. The individual timing scenes load only their own V1 profile. The measurements exclude loading and do not establish device memory cost. The video is an offline render. No physical phone, multiplayer or Warcamp validation.',
'## Repeat',
'From the project root start node tools/oak8-stage.mjs. In a second terminal run node tools/wist-bake.mjs, then node tools/wist.mjs once per argument in order — bake, plates, audit, stand, gpu, bench, mobile, video. Finish with node tools/wist-report.mjs. Requires the approved wisteria GLB, Stage C paint sheet, project dependencies, Chrome, Playwright Core and FFmpeg.']
writeFileSync(dir+'review.md',sections.join('\n\n')+'\n')
writeFileSync(dir+'tables.js','window.tables='+JSON.stringify(tables))
console.log('Verified meshes, 32 headings and 32 timing runs')

