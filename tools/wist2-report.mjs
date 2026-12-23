import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='docs/wisteria-refined/'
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
   bench.push([profile,mix?'Mixed':'Wisteria',shadows?'On':'Off',test==='before'?'Approved':'Refined',a.calls,a.triangles,fmt(a.cut.overdraw),timing('cpu',0),timing('gpu',0),timing('gpu',1),pair.map(r=>r.samples).join(' / ')])
  }
 }
}
const tables=[meshes,metrics,bench]
const md=rows=>[rows[0],rows[0].map(()=>'---'),...rows.slice(1)].map(row=>'| '+row.join(' | ')+' |').join('\n')

const src='docs/wisteria-lod/'
for(const file of ['paint.png','mobile.webp','forest.webp','far.webp'])assert.ok(readFileSync(src+file).equals(readFileSync(dir+file)))
for(const g of json('geometry')){
 const flowers=path=>{
  const b=readFileSync(path+g.name+'.bin'),n=b.readUInt32LE(),out=[]
  for(let i=0;i<b.readUInt32LE(4);i++){
   const p=8+16*b.readUInt16LE(8+16*n+2*i)
   if(i<3*g.wood||b.readUInt16LE(p+12)>=43690)out.push(b.subarray(p,p+16).toString('hex'))
  }
  return out
 }
 assert.deepEqual(flowers(src),flowers(dir))
}
const weights=json('weights')
for(const i of [75,76,213,214])assert.equal(weights[i].weight,0)
for(const half of [weights.slice(0,76),weights.slice(214)])assert.ok(half.some(w=>w.weight>0&&w.weight<1))
const changes=bench.slice(1).flatMap((r,i)=>i%4?[]:[r[0]+' '+r[1]+' '+r[6]+' → '+bench[i+2][6]+' (−'+percent(1-bench[i+2][6]/r[6])+')'])
const jsonBefore=json("audit").before
const retained=[1,2,5].map(i=>names[i]+' '+percent(average(poses.map((a,j)=>a[i].area/jsonBefore[j][i].area))))
const sections=['# Wisteria V1 · visibility and shadows','Review only. Compared with the approved V1 gameplay build.',changes.join('  \n'),
'Whole interior leaf groups were culled using 72 alpha-tested projections. Verified the indexed wood and blossom vertices and all four texture pages against the approved files. Mean projected area retained over 32 headings — '+retained.join(', ')+'. Area does not measure pixel identity.',md(meshes),md(metrics),
'Shadow coverage fades with per-tree distance using a dithered shadow mask. Both sides of the forest switch have zero weight at frames 75–76 and 213–214. This shortens effective shadow reach. Compact fades before leaving its first level. Fine stippling and portrait angle changes may remain.',
'WebGL2 · '+desktop.adapter+' · 1,000 fixed placements, 125 wisterias in mixed scenes. Same camera and lighting per pair. Approved, refined, refined, approved with shadows off and on. Each run uses 15 warmup frames and 80 samples of frame submission. GPU timer sample counts below. Masked layers measure camera mask fragments per covered pixel. Shadow-view counts exclude the fade. Timing varies and does not establish a speedup. Compact runs on the laptop. WebGPU plates are visual checks only.',md(bench),
'Run node tools/oak8-stage.mjs separately. Run node tools/wist2-bake.mjs, then node tools/wist2.mjs once each with plates, audit, video, bench, mobile, stand and gpu. Finish with node tools/wist2-report.mjs and node tools/wist2-check.mjs. Requires the project, original review files, Chrome and FFmpeg.']
writeFileSync(dir+'review.md',sections.join('\n\n')+'\n')
writeFileSync(dir+'tables.js','window.tables='+JSON.stringify(tables))
console.log('Verified meshes, 32 headings and 32 timing runs')



