import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='docs/oak-v8-d/'
const read=name=>JSON.parse(readFileSync(dir+name+'.json'))
const audit=read('audit'),desktop=read('bench'),compact=read('mobile')
const f=n=>n==null?'—':n.toFixed(2)
const lines=['# Ironwood Oak V8 · Stage D','', 'Review build only. Stage C remains the source for all 39 placements, bark and leaf paint. The gameplay mesh retains folds along visible edges. Medium and compact meshes use tapered two-triangle leaves. The forest uses a 20-triangle relief surface. Further bands use eight triangles. Both select one of 16 yaw views with angular hysteresis. Only one band draws per tree.','',
'| Mesh | Triangles | Leaves | Packed bytes |','|---|---:|---:|---:|',...read('geometry').map(g=>'| '+[g.name,g.triangles,g.blades,g.bytes].join(' | ')+' |'),'',
'## Transition checks','','32 evenly spaced headings at 384 × 384, including halfway views. Intersection divided by union measures screen silhouette overlap. Area and brightness are ratios to the previous mesh. Compact is compared with gameplay. These static samples exclude temporal hysteresis.','',
'| Version | Switch | Mean overlap | Minimum | Area | Luma |','|---|---|---:|---:|---:|---:|']
for(const [v,set] of Object.entries(audit)){
 assert.equal(set.length,32)
 for(const i of [1,2,3,4]){
  const basis=i===4?0:i-1
  const avg=fn=>f(100*set.reduce((s,r)=>s+fn(r),0)/set.length)+'%'
  lines.push('| '+['V'+v,['','Near → medium','Medium → forest','Forest → far','Near → compact'][i],avg(r=>r[i].iou),f(100*Math.min(...set.map(r=>r[i].iou)))+'%',avg(r=>r[i].area/r[basis].area),avg(r=>r[i].brightness/r[basis].brightness)].join(' | ')+' |')
 }
}
lines.push('','## Fixed camera measurements','',desktop.adapter,'',
'Chrome WebGL2 at 800 × 450, 55° vertical field of view. Camera (0,6,0) aimed at (0,4,−42). Key (−12,30,−2), 1024² shadow map. The same 1,000 positions and rotations are used for pure oak and eight species with 125 oaks. Desktop casts two bands and the compact preset casts one. Both run on this laptop. Each scene uses V7, V8, V8, V7 in order with shadows off then on, 15 warmup frames and 80 samples per setting. Paired timings are separate runs in ms. CPU measures submission. GPU uses available non-disjoint timer queries.','',
'Masked layers count fragments passing the material mask per covered pixel without depth rejection, capped at 255. They measure overlap, not GPU time. Raw JSON also contains fragment totals, coverage, frame intervals, light-view overlap and sample counts.','',
'| Profile | Scene | Shadow | Oak | Calls | Triangles | Layers | CPU p50 | GPU p50 | GPU p95 |','|---|---|---|---|---:|---:|---:|---|---|---|')
for(const [label,data] of [['Desktop',desktop],['Compact',compact]]){
 assert.equal(data.adapter,desktop.adapter)
 assert.equal(data.rows.length,16)
 for(const mix of [true,false])for(const shadows of [true,false]){
  const group=data.rows.filter(r=>r.mix===mix&&r.shadows===shadows)
  assert.equal(group.map(r=>r.test).join(''),'7887')
  for(const r of group){
   assert.deepEqual(r.groups,group[0].groups)
   assert.equal(r.groups.reduce((a,b)=>a+b),1000)
  }
  for(const v of ['7','8']){
   const pair=group.filter(r=>r.test===v),[a,b]=pair
   for(const k of ['triangles','calls'])assert.equal(a[k],b[k])
   assert.ok(Math.abs(a.cut.overdraw-b.cut.overdraw)<.01)
   const times=(key,i)=>pair.map(r=>f(r[key][i])).join(' / ')
   lines.push('| '+[label,mix?'Mixed':'Oak',shadows?'On':'Off','V'+v,a.calls,a.triangles,f(a.cut.overdraw),times('cpu',0),times('gpu',0),times('gpu',1)].join(' | ')+' |')
  }
 }
}
lines.push('','## Scope','','The compact profile uses a 1024² paint sheet and reduced portrait resolution. The review harness preloads both profiles, so these measurements do not establish mobile memory use. Distant lighting is baked. Extreme elevations, side-on view changes and moving shadows may reveal the switch. The traversal is an offline capture. No physical phone, multiplayer or Warcamp sign-off.','',
'## Repeat','','From the repository root, run node tools/oak8-stage.mjs on port 5793. In another shell run node tools/oak8d-bake.mjs, then node tools/oak8d.mjs once per argument in this order — bake, plates, audit, stand, bench, mobile, video, gpu. Run node tools/oak8d-report.mjs last. Requires project dependencies, Playwright Core, Chrome and FFmpeg. Reuse the supplied mobile.webp or rebuild with ffmpeg -i docs/oak-v8-c/paint.png -vf scale=1024:1024 -quality 95 docs/oak-v8-d/mobile.webp.')
copyFileSync('docs/oak-v8-c/C-front.webp',dir+'8-master.webp')
writeFileSync(dir+'review.md',lines.join('\n')+'\n')
writeFileSync(dir+'tables.js','window.tables='+JSON.stringify(lines.filter(l=>l.startsWith('|')&&!l.startsWith('|---')).map(l=>l.slice(1,-1).split('|').map(s=>s.trim()))))

