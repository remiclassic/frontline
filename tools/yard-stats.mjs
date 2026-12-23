import {readFileSync,writeFileSync} from 'node:fs';
const dir='docs/warcamp/yard/';
const median=v=>v.sort((a,b)=>a-b)[v.length>>1];
const record={},mb=n=>(n/1048576).toFixed(2);
const dist=v=>[.5,.9,.95,.99].map(q=>v.sort((a,b)=>a-b)[Math.floor(q*v.length)].toFixed(3)).join('/');
let out='# Yard performance review\n\n';
for(const [backend,labels] of [['WebGPU · medium · 1152 × 648',['yardOldGPU','yardFinalGPU']],['WebGL 2 · low · 844 × 390 touch emulation',['yardOldMatchGL','yardFinalGL']]]){
 out+='## '+backend+'\n\n';
 for(const id of labels){
   const log=readFileSync('tmp/'+id+'.log','utf8').split(/\r?\n/);
   const rows=k=>log.filter(l=>l.startsWith(k+' ')).map(l=>JSON.parse(l.slice(k.length+1)));
   const results=rows('RESULT'),svc=rows('SERVICE_COST');
   if(results.length!==15||svc.length!==3)throw Error(id+' incomplete');
   record[id]={results,service:svc};
   const t=results[0],c=results.at(-1);
   const label=id.includes('Old')?'Original':'Redesign';
   out+='**'+label+'** · boot '+t.boot+' ms · '+mb(t.sceneBytes)+' MiB scene geometry · '+mb(t.memory.texturesSize)+' MiB textures ('+t.memory.textures+') · '+t.lights+' lights · '+t.casters+' shadow casters.\n\n';
   if(t.lod)out+='Yard shell '+mb(t.meshBytes)+' MiB. The two rotor callbacks together averaged '+(2000*c.animationCost[1]/Math.max(1,c.animationCost[0])).toFixed(1)+' µs per rendered pair. Shell shadow submissions totaled '+c.shadowCost[0]+' through the night view, averaging '+(c.shadowCost[1]/Math.max(1,c.shadowCost[0])).toFixed(0)+' triangles each.\n\n';
   out+='|View|Calls|Triangles|Frame ms|CPU submit ms|GPU ms|\n|---|---:|---:|---|---|---|\n';
   for(const name of ['front','street','inside','machine','night','service']){
     const runs=name==='service'?svc.map(({samples,gpu,...r})=>({...r,interval:dist(samples.slice(1).map(([t],j)=>t-samples[j][0])),cpu:dist(samples.map(s=>s[1])),gpuDist:gpu?dist(samples.map(s=>s[2])):null})):results.filter(r=>r.name===name);
     const times=k=>runs[0][k]?[0,2,3].map(j=>median(runs.map(r=>+r[k].split('/')[j])).toFixed(2)).join(' / '):'—';
     out+='|'+[name,median(runs.map(r=>r.frameCalls)),median(runs.map(r=>r.frameTris)),...['interval','cpu','gpuDist'].map(times)].join('|')+'|\n';
   }
   out+='\n';
 }
}
writeFileSync(dir+'samples.json',JSON.stringify(record));
writeFileSync(dir+'performance.md',out+`## Method

Timings show median / p95 / p99. Each cell takes the middle result of three runs. Each run discards 20 startup samples and uses the next 110 frames. Cameras warm up before sampling. CPU covers render submission. GPU timing comes from the game renderer and may lag the camera. The frame interval includes other work. Calls and triangles are the frame counters at the end of each run. Memory is a front-view snapshot. Boot measures a single page load per configuration.

The same Windows machine and Chrome installation ran all captures. The fixture pins the original settlement layout, the local workshop implementation, time, weather and camera poses. Resident motion and concurrent development workloads varied. These are whole-scene observations, with no dedicated GPU isolation. Touch emulation tests browser layout and low settings on desktop hardware. Physical phone thermals and memory limits remain unmeasured.

No new dynamic lights or unique textures are allocated for the Yard. Lantern anchors reuse the existing light budget. The scene counters include the castle, other shops, crowds and effects. One shadow caster uses only the structural prefix, while the shafts cast no live shadows. Callback times include distance checks and timing instrumentation. The original workshop shared scenery batches, so an isolated original mesh size and original Yard-only shadow cost are unavailable. No per-light or per-pass GPU timestamps were available. See samples.json for the individual results and service-menu frame samples.
`);
