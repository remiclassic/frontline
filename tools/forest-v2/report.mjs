import {readFileSync,writeFileSync} from 'node:fs'
const dir='output/forest-v2/'
const load=id=>JSON.parse(readFileSync(dir+id+'.json','utf8'))
const lines=[
'# West Wood · V2 field notes',
'',
'[Open the local review](http://127.0.0.1:5197/tools/forest-v2/) · [Enter the clearing](http://127.0.0.1:5197/play.html?camp&grove=V2&quality=high) · [V1 archive](http://127.0.0.1:5197/tools/grove/)',
'',
'Only the west clearing is dressed. The camera faces west from (−80, −9). Source artwork appears only in the comparison panel. Studio views use neutral light. The game images are direct framebuffer captures with the HUD and player hidden. The global weather, exposure, sky, canopy and lighting are unchanged.',
'',
'## Playable route',
'',
'Headless Chrome, WebGL 2 High, 1320 × 888. Six alternating runs with movement input and the normal simulation, three per condition. The sample includes animation callbacks between x = −80.6 and −86.8. The same three colliders stay active in both conditions to keep the route comparable. The baseline hides the study meshes and restores the original terrain material. Existing vegetation stays active.',
'',
'| Dressing | Frames | FPS | Median ms | p95 ms | Calls | Triangles |',
'|---|---:|---:|---:|---:|---:|---:|']
for(const r of load('play').summary)lines.push('| '+[r.on?'V2':'Off',r.frames,r.fps.toFixed(1),r.median.toFixed(2),r.p95.toFixed(2),Math.round(r.calls),Math.round(r.triangles)].join(' | ')+' |')
lines.push('','## Paired rendering cost','','28 paired camera positions in each profile. Order reverses on successive pairs. Each render waits for GPU completion. The timings exclude simulation and vegetation updates. This measures the incremental render cost of the study within an existing forest. Synchronization is included, so it cannot identify pure GPU time.','','| Profile | Median off → on (ms) | Added calls | Added triangles | Geometry MiB | Build ms |','|---|---:|---:|---:|---:|---:|')
for(const id of ['desktop','gpu','touch']){
 const {status,metrics:[a,b]}=load(id)
 lines.push('| '+[status[0]+(id==='touch'?' · emulated touch Low':' · High'),a.median.toFixed(2)+' → '+b.median.toFixed(2),Math.round(b.calls-a.calls),Math.round(b.triangles-a.triangles),(status[1].bytes/1048576).toFixed(2),status[1].buildMs.toFixed(1)].join(' | ')+' |')
}
lines.push('','Geometry includes both detail levels and instance data. Build time covers mesh generation, batching and collision registration. The local terrain mask adds one 512 × 512 RGBA texture, approximately 1.33 MiB with mipmaps. The emulated touch view uses 844 × 390 desktop Chrome. No physical phone was tested. These are short local samples with background activity, unsuitable for sustained device or multiplayer certification.','','## Art review','','The walking runs were uncapped and show run-to-run variation. The higher FPS with the study enabled does not establish a speedup. Use the paired measurements to judge the additional rendering work. The reference has more open sky and brighter side light than this enclosed grove. A narrower soil path, a broad root flare, arcing fronds, moss on upper planes and a hollow oak are the main comparisons. At night the existing environment still casts cool shadows over the stone. Inspect the plate seams and rock edges at close range. This remains a manual study pending approval.')
writeFileSync(dir+'review.md',lines.join('\n')+'\n')
