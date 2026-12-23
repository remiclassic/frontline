import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='output/woodland-rollout/'
const read=name=>JSON.parse(readFileSync(dir+name+'.json'))
const routes=read('routes')
const total=p=>Object.values(p.counts).reduce((a,b)=>a+b,0)
assert.equal(routes.length,60)
const lines=[
 '# Forest floor release measurements','',
 'The placement audit checked '+routes.length+' map definitions on both presets. '+routes.filter(r=>total(r.high)).length+' received dressing on high. Navigation cells and collider counts were unchanged. The audit checked eligible ground, paths, roads, sites, trenches and water. It does not simulate every possible player route.','',
 '## Full scene comparisons','',
 'Each pair uses the same seeded 15-to-4 metre camera approach in a dense patch. Chrome rendered 32 warmup frames and three 32-frame passes with GPU completion waits. This measures scenery updates and rendering, excluding forced vegetation repacking and gameplay simulation. Desktop ran at 1280 × 800 on high. Touch used desktop emulation at 844 × 390 on low. The baseline retains the western clearing. Repeats load the baseline first and warm up for 96 frames to check for startup effects. Each link opens a matching in-engine capture.','',
 'Times in milliseconds. Boot includes local asset loading with different cache states. The install column isolates planning, geometry and instancing.','',
 '| Scene | Profile | Mean before → after | Median | p95 | Mean triangles | Draw calls | Boot | Install |',
 '|---|---|---|---|---|---|---|---|---|'
]
const names=readdirSync(dir).filter(f=>f.endsWith('-new.json')&&!f.startsWith('public-')&&!f.startsWith('probe-')).map(f=>f.slice(0,-9))
for(const name of names){
 if(!existsSync(dir+name+'-old.json'))continue
 const pair=['old','new'].map(s=>read(name+'-'+s))
 const [a,b]=pair
 assert.deepEqual(a.target,b.target)
 assert.equal(a.backend,b.backend)
 assert.ok(b.visible&&pair.every(p=>p.frames.length===96))
 const avg=(p,k)=>p.frames.reduce((n,f)=>n+f[k],0)/p.frames.length
 const q=(p,k)=>p.frames.map(f=>f[0]).sort((x,y)=>x-y)[Math.ceil(k*p.frames.length)-1]
 const both=(fn,n=2)=>pair.map(p=>fn(p).toFixed(n)).join(' → ')
 lines.push('| '+name+' [before]('+name+'-old.jpg) [after]('+name+'-new.jpg) | '+b.stats.zone+' '+b.backend+' | '+[both(p=>avg(p,0)),both(p=>q(p,.5)),both(p=>q(p,.95)),both(p=>avg(p,1),0),both(p=>avg(p,2),0),both(p=>p.boot,0),b.stats.buildMs.toFixed(1)].join(' | ')+' |')
}
console.log(lines.slice(10).join('\n'))
lines.push('','## Same-scene WebGPU check','','Eight 32-frame passes alternate visibility in two ABBA blocks. Hiding just the new batches keeps the rest of the updated scene loaded, including its soil tint and substitutions. This isolates the draw cost and complements the separate full baseline runs.','','| Map | Hidden mean (ms) | Visible mean (ms) | Difference (ms) |','|---|---|---|---|')
for(const name of ['warcamp','oakheart']){
 const key='probe-'+name+'-gpu-new'
 if(!existsSync(dir+key+'.json'))continue
 const rows=read(key).rows
 const [off,on]=['hidden','visible'].map(label=>rows.filter(r=>r[0]===label).reduce((sum,r)=>sum+r[1],0)/4)
 lines.push('| '+name+' | '+[off,on,on-off].map(n=>n.toFixed(2)).join(' | ')+' |')
}
lines.push('','## Placement inventory','','Counts include replacements of existing scenic objects. A zero indicates no eligible ground or insufficient canopy.','','| Map | Biome | Profile | High | Compact |','|---|---|---|---|---|')
for(const r of routes)lines.push('| '+[r.id,r.biome,r.zone,total(r.high),total(r.low)].join(' | ')+' |')
writeFileSync(dir+'report.md',lines.join('\n')+'\n')
