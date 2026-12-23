import {readFileSync,writeFileSync} from 'node:fs'
const dir='output/forest-v4-opt/'
const lines=['# Warcamp forest | V4 geometry comparison','',
'Complete scene rendered in Chrome with trees, terrain, shadows as configured by the preset and all dressing enabled. Each profile uses a single seeded session. Only the boulder mesh changes. The three versions rotate through all six orders per six positions. Each gets 12 warm-up frames and 96 measured frames over two passes of the same 48-position dusk camera path at 19.55, clear weather and 68° FOV.',
'','Times include submission and GPU completion using WebGL readback or WebGPU queue completion. They exclude camera setup and simulation. This is a short rendering benchmark on one machine. Touch emulation does not measure phone hardware. Raw rows list milliseconds, calls and triangles in V3, original V4 and optimized V4 arrays.',
'','| Profile | Version | Mean ms | Median ms | p95 ms | Max ms | Calls | Triangles/frame | Hero near buffers (MiB) |','|---|---|---:|---:|---:|---:|---:|---:|---:|']
for(const profile of ['desktop','gpu','touch']){
 const {backend,buffers,metrics,rows}=JSON.parse(readFileSync(dir+profile+'.json'))
 const name=backend+(profile==='touch'?' Low 844×390 emulated':' High 1320×888')
 metrics.forEach((m,i)=>lines.push('| ['+name+']('+profile+'.json) | '+['V3 C','V4','V4 optimized'][i]+' | '+[m.mean,m.median,m.p95,Math.max(...rows[i].map(f=>f[0])),m.calls,m.triangles,buffers[i]/1048576].map((x,j)=>x.toFixed(j===5?0:2)).join(' | ')+' |'))
}
lines.push('','The low touch path uses only the far mesh, so the V4 changes do not affect its triangle count. Check the maximum alongside the median for stalls. No frames were discarded.','','Near boulder triangles fall from 76,847 to 42,697 (V3 C 45,554). Original and optimized V4 use the same 234-triangle far mesh. Buffer sizes count the individual near geometry attributes and index only. All variants are held in memory for switching. The optimized generator still samples the original surface during construction, so the savings apply to retained geometry, not necessarily peak memory or startup time. No new model or texture downloads.',
'','Run node tools/grove/serve.mjs then node tools/forest-v4-opt/bench.mjs and node tools/forest-v4-opt/report.mjs from the project root.')
writeFileSync(dir+'report.md',lines.join('\n'))
