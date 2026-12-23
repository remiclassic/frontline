import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const dir='output/forest-startup/'
const read=name=>JSON.parse(readFileSync(dir+name+'.json'))
const median=r=>{
 const a=r.slice().sort((x,y)=>x-y)
 return (a[(a.length-1)>>1]+a[a.length>>1])/2
}
const fixed=x=>x.toFixed(2)
const recipe=readFileSync('src/world/ScreeTopology.ts')
const builds=read('build-time').map(median)
const boot=read('startup')
assert.equal(boot.length,4)
const lines=['# Small rock cluster | Construction and startup','',
'The live reducer and the saved topology both produce 5,017 detailed triangles. The timing harness checks index and vertex buffers byte for byte before rendering. The distant cluster still contains 420 triangles. Hero and ledge paths are unchanged.',
'','## Isolated construction','',
'Median Chrome construction time fell from '+fixed(builds[0])+' to '+fixed(builds[1])+' ms, a '+fixed(100*(1-builds[1]/builds[0]))+'% reduction. Each path ran three warm-ups and 16 alternating measured builds. This includes mesh construction and bounds but excludes module loading and GPU upload. [Samples](build-time.json)',
'','The saved source indices add '+recipe.length+' bytes of generated TypeScript ('+gzipSync(recipe).length+' bytes gzipped). Both review paths load this module. These launch tests therefore isolate construction but do not measure incremental network cost.',
'','## Fresh Chrome launches','',
'Four fresh Chrome launches in balanced order. WebGL2 High, 1320×888, seeded local Warcamp with normal warm-up enabled. The cluster time covers both LODs. Study time includes all local dressing. Boot time uses the game’s bootMs from navigation start through animation loop setup. These nested durations must not be added. [Launch records](startup.json)',
'','| Run | Method | Cluster ms | Study ms | Boot ms |','|---|---|---:|---:|---:|']
boot.forEach((r,i)=>lines.push('| '+(i+1)+' | '+(r.stone==='mossOpt'?'Saved':'Live')+' | '+[r.screeMs,r.buildMs,r.bootMs].map(fixed).join(' | ')+' |'))
for(const key of ['mossLive','mossOpt']){
 const group=boot.filter(r=>r.stone===key)
 lines.push('| Median | '+(key==='mossOpt'?'Saved':'Live')+' | '+['screeMs','buildMs','bootMs'].map(k=>fixed(median(group.map(r=>r[k])))).join(' | ')+' |')
}
lines.push('','Two runs per path show variability, but cannot establish a reliable whole-game loading difference.',
'','## Full forest rendering','',
'One Chrome session per profile. Full dressing, clear weather at 19.55 and 68° FOV. The same 48 poses repeat six times with both variants rendered per pose, reversing order between passes. After 72 warm-up frames per version, 288 synchronized frame samples include GPU completion. Simulation, camera updates and loading are excluded. Low is desktop touch emulation, not phone hardware.',
'','| Profile | Method | Mean ms | Median ms | p95 ms | Max ms | Calls | Triangles | Scree bytes |','|---|---|---:|---:|---:|---:|---:|---:|---:|')
for(const profile of ['desktop','gpu','touch']){
 const {backend,buffers,metrics,rows}=read(profile)
 assert.equal(backend,profile==='gpu'?'WebGPU':'WebGL 2')
 assert.equal(buffers[0],buffers[1])
 const label=backend+(profile==='touch'?' Low 844×390 emulated':' High 1320×888')
 assert.equal(rows[0].length,288)
 assert.ok(rows[0].every((r,i)=>r[2]===rows[1][i][2]&&r[3]===rows[1][i][3]))
 metrics.forEach((m,i)=>lines.push('| ['+label+']('+profile+'.json) | '+(i?'Saved':'Live')+' | '+[m.mean,m.median,m.p95,Math.max(...rows[i].map(f=>f[0])),m.calls].map(fixed).join(' | ')+' | '+Math.round(m.triangles)+' | '+buffers[i]+' |'))
}
lines.push('','## Camera checks','','Each pair uses a fixed camera. The JPEG comparison covers the whole scene, including any changes outside the rock cluster.')
for(const name of ['detail','detail-dusk','side','scree','clearing']){
 const a=name+'-live.jpg',b=name+'-fast.jpg'
 const equal=readFileSync(dir+a).equals(readFileSync(dir+b))
 lines.push('- '+name+' · [live]('+a+') · [saved]('+b+') · '+(equal?'identical JPEGs':'JPEGs differ'))
}
lines.push('','Both paths render identical geometry. A difference in timing after construction does not imply a rendering gain. All measured frames are retained.',
'','## Reproduction','','Run node tools/forest-startup/bake.mjs after changing the source geometry, then restart the local study server with node tools/grove/serve.mjs. Run build-time.mjs, startup.mjs, bench.mjs and report.mjs sequentially with Node from tools/forest-startup using the repository root as working directory.')
writeFileSync(dir+'report.md',lines.join('\n'))
