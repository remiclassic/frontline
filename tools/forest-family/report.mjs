import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='output/forest-family/'
const lines=['# Warcamp | Supporting rocks','',
'Optimized V4 is the baseline. The revised family changes only ledge and scree geometry, including their distant forms. The hero stays at 42,697 near and 234 distant triangles. All rocks are generated locally with no new model or texture downloads.',
'','| Geometry | Original near | Revised near | Original distant | Revised distant |','|---|---:|---:|---:|---:|','| Ledge | 8,144 | 12,916 | 132 | 192 |','| Scree | 6,480 | 5,018 | 420 | 420 |',
'','## Complete forest scene','',
'One Chrome session per run, full dressing enabled at 19.55 clear weather with 68° FOV. Each variant receives 24 warm-up frames followed by six 48-position passes. Both versions render from each pose, reversing order between passes. Times include rendering through GPU queue completion or WebGL readback. Camera setup, simulation and loading are excluded. Emulated touch uses the Low preset on the desktop GPU. Timing differences are observations from this machine.',
'','| Renderer | Version | Mean ms | Median ms | p95 ms | Max ms | Calls | Triangles/frame | Support buffers MiB |','|---|---|---:|---:|---:|---:|---:|---:|---:|']
const detail=[]
for(const profile of ['desktop','gpu','touch','touch-repeat','touch-reverse']){
 const {backend,buffers,metrics,rows}=JSON.parse(readFileSync(dir+profile+'.json'))
 assert.equal(backend,profile==='gpu'?'WebGPU':'WebGL 2')
 const label=backend+(profile.startsWith('touch')?' Low 844×390 emulated'+(profile==='touch-repeat'?' repeat':profile==='touch-reverse'?' reversed':''):' High 1320×888')
 const values=metrics.map((m,i)=>[m.mean,m.median,m.p95,Math.max(...rows[i].map(r=>r[0])),m.calls,m.triangles,buffers[i]/1048576])
 values.push(values[1].map((x,i)=>x-values[0][i]))
 values.forEach((row,i)=>lines.push('| ['+label+']('+profile+'.json) | '+['Optimized V4','Family','Change'][i]+' | '+row.map((x,j)=>x.toFixed(j===5?0:3)).join(' | ')+' |'))
 const delta=rows[1].map((r,i)=>r[0]-rows[0][i][0])
 assert.equal(delta.length,288)
 const passes=Array.from({length:6},(_,i)=>delta.slice(48*i,48*i+48).reduce((a,b)=>a+b,0)/48)
 if(profile.startsWith('touch')){
  const peak=rows.map(g=>g.findIndex(r=>r[0]>100))
  const rest=rows.map(g=>g.reduce((s,r,i)=>s+(i===24?0:r[0]),0)/287)
  detail.push('- '+label+' — indices over 100 ms (first per variant, −1 if none) '+peak.join(', ')+'. Sensitivity comparison omitting index 24 for both variants gives '+rest.map(x=>x.toFixed(3)).join(' vs ')+' ms.')
 }
 detail.push('- '+label+' — '+passes.map(x=>x.toFixed(3)).join(', '))
}
lines.push('','## Per-pass mean differences in milliseconds','','Positive values mean the family took longer.',...detail,'','Buffers include the attribute and index arrays for the two supporting meshes across available detail levels. Instance data is unchanged. This is retained geometry size. Both sets were resident for comparison.','',
'Start node tools/grove/serve.mjs, then run node tools/forest-family/bench.mjs then node tools/forest-family/bench.mjs --touch-repeat and node tools/forest-family/bench.mjs --reverse followed by node tools/forest-family/report.mjs. The benchmark replaces local captures and raw measurements.')
writeFileSync(dir+'report.md',lines.join('\n'))
