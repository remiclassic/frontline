import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const dir='docs/warcamp/motor/';
const read=name=>readFileSync(dir+name+'.log','utf8');
const report=['# Motor Pool performance','',
 'Chrome on the same Windows PC. Each row is one warmed sample. Frame, CPU submission and GPU columns give median / p95 / p99 in milliseconds. CPU measures the render call. Boot measures the whole game in milliseconds. Mesh and texture memory are renderer totals in MiB. Calls and triangles are whole-frame snapshots.','',
 '| Run | View | Frame | Submit | GPU | Calls | Triangles | Mesh | Texture | Lights | Casters | Boot |',
 '|---|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|'];
for(const tag of ['control','measured','old','final','glold','gl','touchold','touch','live']){
 if(!existsSync(dir+tag+'.log'))continue;
 const log=read(tag);
 let run=0;
 for(const [part] of log.matchAll(/  interval: [^]*?  boot: [\d.]+/g)){
   const val=key=>part.match(new RegExp('  '+key+": '?([^',\\r\\n]+)"))?.[1];
   const times=key=>val(key)?.split('/').filter((_,i)=>i!==1).join('/')||'—';
   const mb=x=>(x/1048576).toFixed(2);
   report.push('| '+[tag,run++<2?'Exterior':'Interior',times('interval'),times('cpu'),times('gpuDist'),
    val('frameCalls'),val('frameTris'),mb(+val('attributesSize') + +val('indexAttributesSize')),mb(val('texturesSize')),val('lights'),val('casters'),val('boot')].join(' | ')+' |');
 }
}
report.push('','## Conditions','',
 'Use control and measured for the repeated desktop WebGPU comparison. Old and final are the earlier runs. Final also opened a separate WebGL clay renderer before measuring, so its numbers are shown separately. Other areas of the project changed during testing. Compare within pairs. Compare glold with gl for desktop WebGL 2, and touchold with touch for a Chrome mobile viewport and touch emulation. Live uses the current settlement. Desktop used 1152 × 648 medium. Touch used 844 × 390 low. Dynamic resolution was off.','',
 'The tool pins a review camera and clear afternoon weather in the running camp. The camera override runs after normal world culling. The garage receives the review distance, while the rest of camp follows the active player. Scene simulation continues. Each measurement discards 20 frames after warm-up and collects at least 80 more. The p99 estimate is especially sensitive to a single slow frame. These local runs share the computer with other tasks.','',
 'The original garage was part of wider scenery buffers. The redesigned indexed mesh has 6,097,448 bytes of attributes and indices and uses the existing atlas. Its four levels draw 42,790 / 35,150 / 9,928 / 3,492 triangles. A single structural shadow pass uses the skyline prefix. No new dynamic lights.','',
 '## Same-session checks','',
 'Columns give median frame interval, submission and GPU time in milliseconds, then draw calls and triangles. The noGarage control hides the new architecture batch, retaining the separate sign, ground, NPCs and truck. The noTruck control hides only the parked truck. NoShadow disables the garage caster. These differences include normal scene variance.','', '~~~');
if(existsSync(dir+'measured.log'))report.push(...read('measured').split(/\r?\n/).filter(s=>s.startsWith('isolate')));
report.push('~~~','');
writeFileSync(dir+'Performance.md',report.join('\n'));
const vehicles=['# Vehicle bounds','', 'Static Three.js world bounds in metres from the selection loop, including attachments and hidden children. These are conservative model bounds. They do not measure animated sweeps.','',
 '| Selection | Course | Width | Height | Length |','|---|---|---:|---:|---:|'];
for(const m of read('final').matchAll(/'([a-z]+) ([a-z]+) (true|false) ([\d. ]+)'/g)){
 const v=m[4].split(' ').map(Number);
 vehicles.push('| '+[m[2]==='standard'?m[1]:m[2],m[3]==='true'?'Yes':'Display only',...[0,1,2].map(i=>(v[i+3]-v[i]).toFixed(3))].join(' | ')+' |');
}
writeFileSync(dir+'Vehicles.md',vehicles.join('\n')+'\n');
