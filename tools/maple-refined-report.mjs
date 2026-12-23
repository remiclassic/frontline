import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='docs/maple-refined/'
const json=name=>JSON.parse(readFileSync(dir+name+'.json'))
const poses=json('audit').v1
const desktop=json('bench'),mobile=json('mobile')
const fmt=n=>Number.isFinite(n)?n.toFixed(2):'â€”'
const percent=x=>fmt(100*x)+'%'
const average=a=>a.reduce((x,y)=>x+y,0)/a.length
const meshes=[['Representation','Triangles','Packed mesh bytes'],['Approved master',60948,'GLB'],...json('geometry').map((g,i)=>{
 assert.ok(g.blades>0&&g.blades<=g.totalBlades)
 const buf=readFileSync(dir+g.name+'.bin')
 const v=buf.readUInt32LE(),count=buf.readUInt32LE(4)
 assert.equal(count,3*g.triangles)
 assert.equal(buf.length,8+v*16+count*2)
 for(let j=0;j<count;j++)assert.ok(buf.readUInt16LE(8+16*v+j*2)<v)
 return [['Gameplay','Medium','Mobile'][i],g.triangles,g.bytes]
}),['Forest',20,'Generated'],['Far / horizon',8,'Generated']]
const metrics=[['View','Compared with','Mean overlap','Worst overlap','Area vs master','Luma vs master']]
assert.equal(poses.length,64)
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
  assert.deepEqual(rows.map(r=>r.test),['before','v1','v1','before'])
  for(const r of rows){
   assert.deepEqual(r.groups,rows[0].groups)
   assert.equal(r.groups.reduce((a,b)=>a+b),1000)
  }
  for(const test of ['before','v1']){
   const pair=rows.filter(r=>r.test===test),[a,b]=pair
   assert.equal(a.triangles,b.triangles)
   assert.equal(a.calls,b.calls)
   assert.ok(Math.abs(a.cut.overdraw-b.cut.overdraw)<.01)
   const timing=(k,i)=>pair.map(r=>fmt(r[k][i])).join(' / ')
   bench.push([profile,mix?'Mixed':'Maple',shadows?'On':'Off',test==='before'?'Approved':'Refined',a.calls,a.triangles,fmt(a.cut.overdraw),timing('cpu',0),timing('gpu',0),timing('gpu',1),pair.map(r=>r.samples).join(' / ')])
  }
 }
}
const tables=[meshes,metrics,bench]
const md=rows=>[rows[0],rows[0].map(()=>'---'),...rows.slice(1)].map(row=>'| '+row.join(' | ')+' |').join('\n')

assert.ok(readFileSync(dir+'paint.png').equals(readFileSync('docs/maple-v1/maple.png')))
const weights=json('weights'),events=json('bands')
assert.deepEqual(events.map(e=>e.band),[0,1,2,3,2,1,0])
for(const {i} of events){
 if(i&&weights[i-1].band+weights[i].band===3){
  assert.equal(weights[i-1].weight,0)
  assert.equal(weights[i].weight,0)
 }
}
for(const part of [weights.slice(0,144),weights.slice(144)])assert.ok(part.some(w=>w.weight>0&&w.weight<1))
const summary=bench.slice(1).flatMap((r,i)=>i%4?[]:[r[0]+' '+r[1]+' · '+r[5]+' → '+bench[i+2][5]+' triangles, '+r[6]+' → '+bench[i+2][6]+' masked layers, '+r[4]+' → '+bench[i+2][4]+' draws.'])
const before=json('audit').before
assert.equal(before.length,64)
const compare=[['Level','Area vs approved','Luma vs approved','Previous overlap','Refined overlap']]
for(let i=1;i<6;i++){
 const ratio=k=>percent(average(poses.map((a,j)=>a[i][k]/before[j][i][k])))
 compare.push([names[i],ratio('area'),ratio('brightness'),percent(average(before.map(a=>a[i].iou))),metrics[i][2]])
}
const base='docs/maple-lod/'
for(const file of ['paint.png','mobile.webp'])assert.ok(readFileSync(base+file).equals(readFileSync(dir+file)))
for(const g of json('geometry')){
 const wood=path=>{
  const b=readFileSync(path+g.name+'.bin'),n=b.readUInt32LE()
  return Array.from({length:g.wood*3},(_,i)=>{
   const offset=8+16*b.readUInt16LE(8+n*16+i*2)
   return b.subarray(offset,offset+16).toString('hex')
  })
 }
 assert.deepEqual(wood(base),wood(dir))
}
const transition='Medium to forest · mean silhouette overlap '+compare[3][3]+' → '+compare[3][4]+'. Mean projected area retained against approved V1 was '+compare[1][1]+' for gameplay and '+compare[5][1]+' for mobile.'
const sections=['# Autumn Maple V1 · rendering review',
'Review only. The previous optimized Autumn Maple V1 is the benchmark baseline. The approved art master is the reference for projected area, brightness and silhouette.',
transition,md(meshes),md(compare),
'We tested the approved packed geometry from 72 directions against its alpha mask and removed mostly occluded blades while protecting edge samples. Wood and both near texture sheets match the approved files byte for byte. The new 32-view atlas comes from the adjacent medium mesh at 352 pixels per view, with 176 pixels for far and compact. The previous atlas had 16 views at 512 and 256 pixels. This trades fine texture resolution for closer camera angles. Distant linear radiance is scaled by 1.072 to compensate for filtering. The dithered caster fade and night tint remain.',
md(metrics),
'Each figure averages 64 equally spaced azimuths. Overlap is silhouette intersection divided by union. Area measures occupied pixels, so similar area can still conceal changes to edge shapes. Distant views lose fine detail and can change at atlas boundaries.',
'## Shadow-enabled comparisons',...summary,
'## Controlled trial results',
desktop.adapter+' · WebGL2 at 800 × 450. Fixed camera at (0,6,0) facing (0,4,−42), 55° field of view. Same instance transforms, lighting and 1024 px shadow map per pair. Each stand has 1,000 trees. Mixed stands have 125 maples and seven other species. Each profile runs approved, refined, refined, approved, each with shadows off and on. Each trial has 15 warmup and 80 measured frames. Times separated by a slash show both runs. GPU times use disjoint timer queries. CPU measures submission. Variation limits speed conclusions.',
md(bench),
'Masked layers are surviving camera fragments per covered pixel with depth rejection off, capped at 255 per pixel. This diagnostic excludes shadow fading. The compact preset uses the same laptop GPU. WebGPU plates check rendering only. The traversal is an offline capture.',
'## Reproduce',
'Start node tools/oak8-stage.mjs separately. Run node tools/maple-refined-bake.mjs, then node tools/maple-refined.mjs once per argument in order — bake, audit, plates, gpu, stand, video, bench, mobile. Finish with node tools/maple-refined-report.mjs and node tools/maple-refined-check.mjs. Requires the project dependencies, Chrome, Playwright Core and FFmpeg.']
writeFileSync(dir+'review.md',sections.join('\n\n')+'\n')
writeFileSync(dir+'tables.js','window.tables='+JSON.stringify(tables)+';window.resultsText='+JSON.stringify(summary)+';window.transitionText='+JSON.stringify(transition))
console.log(compare,summary)


