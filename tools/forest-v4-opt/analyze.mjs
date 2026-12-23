import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='output/forest-v4-opt/'
const n=Number(process.argv[2]||3)
const sessions=Array.from({length:n},(_,i)=>JSON.parse(readFileSync(dir+'repeat-'+i+'.json')))
const median=a=>(q(a,.5)+q(a,.5+.5/a.length))/2
const names=['V3 C','V4','Optimized V4']
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length
const q=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*p)-1]
const fmt=x=>x.toFixed(3)
const lines=['# WebGPU | Warcamp forest retest','',
'Chrome '+sessions[0].browser+' · '+sessions[0].adapter.filter(Boolean).join(' ')+' · High · 1320×888 · clear at 19.55',
'','Three fresh Chrome sessions, each with six passes per method. Each pass measures all three versions at the same 48 poses. The scene stays fully dressed. Only the two boulder LOD geometries change. The paired method alternates meshes at each pose. The steady method runs one mesh set for the whole route. All six version orders occur at each pose in each session. Each session warms up with 30 frames per version. Steady runs also use six unmeasured frames after selection.',
'','Wall time covers frame submission through WebGPU queue completion. Submit time is the CPU interval through the render call. The remainder is queue and scheduling wait, not an isolated GPU timestamp. Camera and vegetation updates happen before timing. These are synchronized rendering tests, not gameplay FPS. All measured frames are included.',
'','Raw data '+sessions.map((_,i)=>'[session '+(i+1)+'](repeat-'+i+'.json)').join(' · ')+'. Rows contain method, pass, pose, order slot, version (0 V3, 1 V4, 2 optimized), elapsed ms, submit ms, calls and triangles.']
for(const s of sessions){
 assert.equal(s.backend,'WebGPU')
 assert.deepEqual(s.adapter,sessions[0].adapter)
 assert.equal(s.rows.length,1728)
}
let state=7741
function interval(a){
 const draws=[]
 for(let i=0;i<10000;i++){
  let sum=0
  for(let j=0;j<a.length;j++){
   state=(Math.imul(1664525,state)+1013904223)>>>0
   sum+=a[Math.floor(state/4294967296*a.length)]
  }
  draws.push(sum/a.length)
 }
 return [q(draws,.025),q(draws,.975)].map(fmt).join(' to ')
}
const prior=JSON.parse(readFileSync(dir+'gpu.json')).rows
const old=prior[2].map((r,i)=>r[0]-prior[1][i][0])
lines.push('','## Earlier result','','The [original 96-frame run](gpu.json) showed a '+fmt(avg(old))+' ms gap. Split into its two traversals, the differences were '+fmt(avg(old.slice(0,48)))+' ms and '+fmt(avg(old.slice(48)))+' ms. The earlier test held order fixed for each pose across traversals. The retest balances order and uses a longer warm-up. Compare versions within a method because absolute scene counts can vary slightly with camera update history.')
for(const mode of ['paired','steady']){
 const blocks=sessions.flatMap(s=>Array.from({length:6},(_,p)=>names.map((_,v)=>s.rows.filter(r=>r[0]===mode&&r[1]===p&&r[4]===v))))
 for(let k=0;k<n;k++)for(let i=0;i<48;i++){
  const orders=blocks.slice(k*6,k*6+6).map(b=>b.map(g=>g[i][3]).join(''))
  assert.equal(new Set(orders).size,6)
 }
 const matched=[]
 for(const b of blocks){
  for(const group of b)assert.equal(group.length,48)
  for(let i=0;i<48;i++){
   assert.equal(new Set(b.map(g=>g[i][3])).size,3)
   assert.equal(new Set(b.map(g=>g[i][7])).size,1)
   for(const g of b)assert.equal(g[i][2],i)

  }
 }
 for(const b of blocks)if(b[2].every((r,i)=>b[1][i][8]-r[8]===34150&&b[0][i][8]-r[8]===2749))matched.push(b)
 lines.push('','## '+mode,'','| Version | Mean ms | Median ms | p95 ms | Submit ms | Wait ms | Calls | Triangles |','|---|---:|---:|---:|---:|---:|---:|---:|')
 for(const [v,name] of names.entries()){
  const rows=blocks.flatMap(b=>b[v])
  const t=rows.map(r=>r[5]),m=avg(t),cpu=avg(rows.map(r=>r[6]))
  lines.push('| '+name+' | '+[m,median(t),q(t,.95),cpu,m-cpu,avg(rows.map(r=>r[7]))].map(fmt).join(' | ')+' | '+Math.round(avg(rows.map(r=>r[8])))+' |')
 }
 lines.push('','| Optimized minus | Mean Δ ms | 95% pass bootstrap | Median pass Δ ms | Slower passes | Session means Δ ms |','|---|---:|---|---:|---:|---|')
 for(const v of [1,0]){
  const d=blocks.map(b=>avg(b[2].map((r,i)=>r[5]-b[v][i][5])))
  if(matched.length<blocks.length){
   const clean=matched.map(b=>avg(b[2].map((r,i)=>r[5]-b[v][i][5])))
   lines.push('| '+names[v]+' (matched only) | '+fmt(avg(clean))+' | '+interval(clean)+' | '+fmt(median(clean))+' | '+clean.filter(x=>x>0).length+'/'+clean.length+' | — |')
  }
  const means=sessions.map((_,i)=>fmt(avg(d.slice(i*6,i*6+6))))
  lines.push('| '+names[v]+' | '+fmt(avg(d))+' | '+interval(d)+' | '+fmt(median(d))+' | '+d.filter(x=>x>0).length+'/'+d.length+' | '+means.join(', ')+' |')
 }
}
lines.push('','Matched-only sensitivity excludes entire passes when any pose differs in triangle count beyond the expected boulder deltas (34,150 vs V4 and 2,749 vs V3). The first steady route of session 2 had a different starting scene count for optimized V4. All primary results retain that route. Positive deltas mean optimized V4 was slower. Intervals resample matched whole passes 10,000 times, not individual frames. They describe run variability on this machine. Passes in one session may be correlated, so inspect session means as well. The earlier single run is excluded from these estimates.')
lines.push('','## Reproduction','','Start node tools/grove/serve.mjs from the repository root. Run node tools/forest-v4-opt/repeat.mjs followed by node tools/forest-v4-opt/analyze.mjs. Repeating replaces the three measurement files and this report.')
console.log(lines.filter(l=>l.startsWith('| ')||l.startsWith('##')).join('\n'))
if(n===3)writeFileSync(dir+'webgpu-retest.md',lines.join('\n')+'\n')
