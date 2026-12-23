import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='output/forest-moss/'
const lines=['# Warcamp | Small stone moss','',
'The baseline is the revised V4 family. Only the near scree moss changed. The hero, ledge, scree substrate and distant meshes have identical indexed positions, normals and colors. Scree increases from 5,018 to 7,177 triangles near and stays at 420 distant. No new textures or models are downloaded.',
'','## Complete forest scene','',
'One Chrome session per run, full dressing enabled at 19.55 clear weather with 68° FOV. Each variant receives 72 warm-up frames followed by six 48-position passes. Both versions render from each pose, reversing order between passes. Times include rendering through GPU queue completion or WebGL readback. Camera setup, simulation and loading are excluded. Emulated touch uses the Low preset on the desktop GPU. Timing differences are observations from this machine.',
'','| Renderer | Version | Mean ms | Median ms | p95 ms | Max ms | Calls | Triangles/frame | Scree buffers MiB |','|---|---|---:|---:|---:|---:|---:|---:|---:|']
const detail=[]
for(const profile of ['desktop','gpu','touch']){
 const {backend,buffers,metrics,rows}=JSON.parse(readFileSync(dir+profile+'.json'))
 assert.equal(backend,profile==='gpu'?'WebGPU':'WebGL 2')
 const label=backend+(profile.startsWith('touch')?' Low 844×390 emulated'+(profile==='touch-repeat'?' repeat':profile==='touch-reverse'?' reversed':''):' High 1320×888')
 const values=metrics.map((m,i)=>[m.mean,m.median,m.p95,Math.max(...rows[i].map(r=>r[0])),m.calls,m.triangles,buffers[i]/1048576])
 values.push(values[1].map((x,i)=>x-values[0][i]))
 values.forEach((row,i)=>lines.push('| ['+label+']('+profile+'.json) | '+['Previous family','Refined moss','Change'][i]+' | '+row.map((x,j)=>x.toFixed(j===5?0:3)).join(' | ')+' |'))
 const delta=rows[1].map((r,i)=>r[0]-rows[0][i][0])
 assert.equal(delta.length,288)
 const passes=Array.from({length:6},(_,i)=>delta.slice(48*i,48*i+48).reduce((a,b)=>a+b,0)/48)
 detail.push('- '+label+' — '+passes.map(x=>x.toFixed(3)).join(', '))
 if(profile==='touch'){
  const peak=Math.max(...rows[0].map(f=>f[0]))
  detail.push('','Low uses the unchanged distant mesh for both versions. The baseline maximum was '+peak.toFixed(1)+' ms at index '+rows[0].findIndex(f=>f[0]===peak)+'. All measured frames are included. The difference in means cannot be attributed to the moss.')
 }
}
lines.push('','## Per-pass mean differences in milliseconds','','Positive values mean the refined moss took longer.',...detail,'','Buffers include the attribute and index arrays for the scree cluster across available detail levels. Instance data is unchanged. This is retained geometry size. Both sets were resident for comparison.','',
'Start node tools/grove/serve.mjs, then run node tools/forest-moss/bench.mjs followed by node tools/forest-moss/report.mjs. The benchmark replaces local captures and raw measurements.')
writeFileSync(dir+'report.md',lines.join('\n'))
