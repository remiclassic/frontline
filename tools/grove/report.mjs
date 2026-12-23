import {readFileSync,writeFileSync} from 'node:fs'
const dir='output/west-wood/'
const load=id=>JSON.parse(readFileSync(dir+id+'.json','utf8'))
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
const mb=bytes=>(bytes/1048576).toFixed(1)
const lines=[
'# West wood · Warcamp review',
'',
'Offline development study only. The gallery and playable scene are available through `node tools/grove/serve.mjs` at [West wood](http://127.0.0.1:5197/tools/grove/). Remove the grove parameter to return to ordinary play.',
'',
'## Fixed route',
'',
'Chrome headless. High at 1152 × 768 or touch emulation on Low at 844 × 390. Daylight, clear sky, 62° vertical field of view. The camera moves west from (−80.4, −15.3) twice over 32 positions. The avatar is hidden for the camera pass. Each timed render waits for GPU completion. World vegetation updates happen before timing. Frame rates below describe render throughput, excluding simulation and presentation.',
'',
'| Study | Backend | FPS | Median ms | p95 | p99 | CPU submit ms | Calls | Triangles | Texture MiB | Attribute MiB | Boot ms | Transfer MiB |',
'|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
for(const id of ['O','A','B','C','Ogpu','Bgpu','Omobile','Bmobile']){
 const {backend,fps,percentiles,frames,memory,bootMs,bytes}=load(id+13)
 const avg=k=>mean(frames.map(f=>f[k]))
 lines.push('| '+[id,backend,fps.toFixed(1),...percentiles.map(n=>n.toFixed(1)),avg(1).toFixed(2),Math.round(avg(2)),Math.round(avg(3)),mb(memory.texturesSize),mb(memory.attributesSize+memory.indexAttributesSize),bootMs,mb(bytes)].join(' | ')+' |')
}
lines.push('','O is the original. A, B and C are sparse, balanced and dense. The mobile rows use desktop emulation. Transfer covers resources served by Vite up to capture, excluding the main document. Boot includes the whole game. CPU submit covers JavaScript and driver calls. GPU completion wait includes synchronization and cannot isolate GPU execution. The first warmup frames are stored alongside measured frames. Shader compilation was not independently timed. Single runs include background activity and do not establish platform budgets.','','## Navigation','','The same route queries run against freshly constructed Warcamp maps. Each row averages 30,000 circle resolutions with terrain lookup and 3,000 path queries following 100 warmups. The two B builds compare local collision records.','','| Study | Build ms | Circle µs | Path µs | Nearby proxies |','|---|---:|---:|---:|---:|')
for(const r of load('navigation'))lines.push('| '+[r.mode,r.build.toFixed(1),r.collision.toFixed(2),r.navigation.toFixed(2),r.blockers.length].join(' | ')+' |')
lines.push('','Build includes terrain, world construction and vehicle grid baking. No physical phone or live multiplayer validation was available. The offline study has no networked props. The walk is a 10 fps sequence of live game frames captured using movement keys, so its playback speed does not measure game performance.')
lines.push('','## Interpretation and remaining work','','B adds about 36 desktop WebGL draw calls in this framing. The added surface detail is most apparent around the fallen trunk and the right-hand boulder. The reference has a more open skyline, softer rock facets, richer soil and finer bark. Existing canopy geometry stays unchanged. The fixed camera uses a downward tilt to keep the newly dressed foreground in frame.','','Desktop GL images were refreshed after feathering the moss. The WebGPU and emulated touch samples predate that vertex-colour adjustment. Background tests ran during these captures, and the different starting conditions make timing comparisons noisy. Do not use these numbers for release sign-off. The original and dressed walks use keyboard input and meet different obstacles.','','The interaction-site, marked-road and mill-clearance failures also reproduced in control runs with the grove hooks stripped. The review keeps the live endpoint disabled. Before wider release, confirm shared collision generation, interaction clearances, actual phone performance, shader stalls, isolated GPU time, download cost and quality budgets.')
writeFileSync(dir+'review.md',lines.join('\n')+'\n')
