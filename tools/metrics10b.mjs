// Report the actual measurement pairs. Never convert headless simulation time to FPS.
import {readFileSync,writeFileSync} from 'node:fs';
const base='docs/phase10b/';
const read=name=>JSON.parse(readFileSync(base+name+'.json','utf8'));
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
const range=a=>[Math.min(...a),Math.max(...a)];
const values=(a,key)=>a.map(r=>r[key]).filter(Number.isFinite);
const tags=['before','after'], lines=['# Production polish measurements',''];
const line=(...args)=>lines.push('| '+args.join(' | ')+' |');
const section=(name,columns)=>{lines.push('','## '+name,'');line(...columns);line(...columns.map(()=> '---'))};
const pair=(src,f)=>src.map(f).join(' → ');
section('Combined fixed-step workload in milliseconds',['Per side','Mean','p95','AI','Vehicles','Navigation flush']);
for(const size of [6,12,20,32,50]){
 const runs=tags.map(tag=>[1,2,3].map(i=>read(tag+'/sim'+i).find(r=>r.teamSize===size&&r.scenario==='combined')));
 line(size,...['meanMs','p95Ms','aiMs','vehicleMs','navFlushMs'].map(k=>pair(runs,a=>median(values(a,k)).toFixed(4))));
}
section('Fixed poses at 1366 × 768',['API','Rigs','Draws','Triangles','Animation ms','GPU ms','Frame interval p95 ms','Focused FPS']);
const crowd=tags.map(t=>read(t+'/crowd'));
for(const b of crowd[0]){
 const a=crowd[1].find(r=>r.count===b.count&&r.backend===b.backend);
 line(b.backend,b.count,...['calls','triangles','animation','gpuMs','p95','fps'].map(k=>pair([b,a],r=>r[k]==null?'—':+r[k].toFixed(2))));
}
section('Oakheart phase medians at 1366 × 768',['API','Per side','Draws','Triangles','Frame interval p95 ms','Focused FPS']);
for(const api of ['WebGPU','WebGL 2'])for(const size of [12,20,50]){
 const runs=tags.map(t=>read(t+'/pacing').filter(r=>r.backend===api&&r.size===size));
 line(api,size,...['calls','triangles','p95','fps'].map(k=>pair(runs,a=>values(a,k).length===3?median(values(a,k)):'—')));
}
const soak=read('after/soak');
section('Collected heap after match teardown',['Map','Cycles','First MiB','Last MiB','Geometry range','Material range']);
for(const map of new Set(soak.map(r=>r.map))){
 const a=soak.filter(r=>r.map===map).map(r=>r.after);
 line(map,a.length,a[0].retainedMiB,a.at(-1).retainedMiB,range(values(a,'geometry')).join('–'),range(values(a,'materials')).join('–'));
}
const active=read('active');
lines.push('', 'Active run lasted '+active.elapsed+' wall seconds with '+active.errors.length+' recorded errors.');
section('Headless session samples',['Round','Map','Latest clock s','Post-GC MiB','Geometries','Textures','Materials','Max jobs','Max nav queue','Max grenades']);
for(const round of new Set(active.observations.map(r=>r.round))){
 const a=active.observations.filter(r=>r.round===round&&r.clock>0);
 if(a.length)line(round,a[0].map,Math.round(a.at(-1).clock),...['retained','geometry','textures','materials'].map(k=>values(a,k).length?range(values(a,k)).map(x=>+x.toFixed(2)).join('–'):'—'),...['jobs','pending','grenades'].map(k=>Math.max(...values(a,k))));
}
lines.push('','Each arrow reads from the baseline to the revision. FPS is omitted when the browser did not have focus for a complete sample. The fixed pose run overrides simulation. Oakheart uses three short gameplay windows. Timing varies with concurrent host work. The headless session samples include map changes and warmup. See [test conditions](../PHASE10B.md).','');
writeFileSync(base+'metrics.md',lines.join('\n'));
