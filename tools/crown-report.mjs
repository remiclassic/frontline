import {readFileSync,writeFileSync} from 'node:fs'
const dir='docs/crownpine-v3/'
const read=name=>JSON.parse(readFileSync(dir+name+'.json','utf8'))
const {adapter,rows}=read('bench')
const fmt=x=>x==null?'—':x.toFixed(2)
const times=sample=>sample.map(fmt).join(' / ')
const out=[]
out.push(`# Crownpine V3 • render measurements

Desktop Chrome WebGL2 on ${adapter}. The synthetic sweep runs V1, V2, V3. Map passes then reverse that order for a second sample of each design. Short runs are sensitive to driver warmup, GPU clock changes, scheduling and shader caches. The tests show workload and sampled timing. Neither map establishes a general speedup. Times are milliseconds, given as **median / p95 / p99**. CPU includes render submission and any blocking driver waits. GPU times use available timer samples. Browser frame intervals include pacing.

## Generated maps

The review harness reused the existing generated worlds. It temporarily assigned every fir, pine, snowpine, cedar and larch batch a matching V1, V2 or V3 template. Camera, instance transforms, LOD membership, culling bounds, settings and shadow configuration stayed fixed. Other scenery stayed in the frame. Submitted counts include trees in visible batches that may be individually occluded or offscreen. Setup covers template generation and assignment, excluding the map load, texture decode and shader compilation. 20 warmup and 60 measured frames per pass. The camera stayed fixed and gameplay simulation was paused.

| Map | Model | Total / evergreen | Submitted / evergreen | Calls | Triangles | Setup | CPU | GPU | Frame |
|---|---|---:|---:|---:|---:|---:|---|---|---|`)
for(const [name,file] of [['Valley','map'],['Briarwood','mapbriarwood']]){
 const pair=read(file).rows
 if(!pair[0].submittedFirs||pair.some(x=>x.submittedFirs!==pair[0].submittedFirs))throw Error('Unpaired map')
 for(const x of pair)out.push(`| [${name}](${file}.json) | ${x.type} | ${x.trees} / ${x.firs} | ${x.submitted} / ${x.submittedFirs} | ${x.calls} | ${x.triangles} | ${fmt(x.setup)} | ${times(x.cpu)} | ${times(x.gpu)} | ${times(x.frame)} |`)
}
out.push(`
## Density sweep

[Raw samples and LOD counts](bench.json). 800 × 450, 55° vertical FOV, fixed wedge of instanced evergreens. 15 warmup and 80 measured frames per row. Setup includes the template and batch creation. Shadow rows enable casting on levels 0 and 1 with a 1024² directional shadow map. Calls and triangles include the background and shadow pass. Compare paired rows to see shadow cost.

The layers column measures potential overdraw, counting front-facing fragments per covered pixel in a separate additive pass without depth rejection, shadows or wind. It includes wood and overlapping trees. The count saturates at 255, above the observed peak. It does not measure actual shaded samples after early depth rejection. The first number counts whole polygons, the second includes only fragments that pass the material mask. Each average uses its own covered pixels. The V3 mask adds discard work even for pixels it rejects.

| Trees | Model | Shadows | Calls | Triangles | Layers | Setup | CPU | GPU | Frame |
|---:|---|---|---:|---:|---:|---:|---|---|---|`)
for(const x of rows){
 if(!x.calls||!x.overdraw||x.groups.reduce((a,b)=>a+b)!==x.count)throw Error('Invalid sweep')
 out.push(`| ${x.count} | ${x.species} | ${x.shadows?'on':'off'} | ${x.calls} | ${x.triangles} | ${fmt(x.overdraw)} / ${fmt(x.cut.overdraw)} | ${fmt(x.load)} | ${times(x.cpu)} | ${times(x.gpu)} | ${times(x.frame)} |`)
}
out.push(`
## Isolated branch trials

The camera sees 64 instances of each branch. Each trial warmed up for eight frames and measured 32, including timestamp resolution in the frame interval. The raw layers measurement uses an 800 × 500 target before alpha rejection. Touch emulation uses a 390 × 260 timing canvas. The WebGPU timestamps are quantized, so small differences are inconclusive. The final C trial uses the production 83-triangle branch, eight fewer than its first pass.

| Browser | Design | Triangles per branch | Raw layers | GPU off / on | Frame off / on | Frame triangles off / on |
|---|---|---:|---:|---|---|---|`)
for(const file of ['proto','protogpu','protomobile']){
 const data=read(file)
 for(const id of ['v2','A','B','C']){
  const [a,b]=data.rows.filter(x=>x.id===id)
  out.push(`| [${file==='protomobile'?'Touch':data.backend}](${file}.json) | ${id} | ${a.triangles} | ${fmt(a.rawLayers)} | ${times([a.gpu,b.gpu])} | ${times([a.frame,b.frame])} | ${a.submitted} / ${b.submitted} |`)
 }
}
const raw=read('uncropped').rows.at(-1),final=rows.at(-1)
out.push(`
## Cost and interpretation

- Per-seed geometry and index bytes, excluding template cache copies, driver overhead and instances, are ${[0,2,4].map(i=>rows[i].species+' '+rows[i].bytes).join(', ')}. Each model uses a 512² wash texture. V3 adds a 1024 × 512 spray atlas. At RGBA8 with a full mip chain, the estimate is 1.33 MiB per active V1 or V2 texture set and 4.00 MiB for V3. Production shares one set among instances. The comparison runner holds all versions.
- At 1,000 trees, LOD counts are ${final.groups.join(', ')}. Cropping empty corners in LOD 1 and 2 moved pre-test overlap from ${fmt(raw.overdraw)} to ${fmt(final.overdraw)} layers. Raw fragment count changed from ${raw.fragments} to ${final.fragments}. Covered pixels after rejection changed from ${raw.cut.covered} to ${final.cut.covered}. [Uncropped sweep](uncropped.json) · [Uncropped Valley](map-before.json) · [Uncropped Briarwood](mapbriarwood-before.json).
- The 1.5 m LOD guard is tested with ±0.5 m oscillations and two-metre crossings at each default switch. The static benchmark does not measure motion shimmer or perceptual popping.
- Map GPU timing varies with run order. Compare the two passes for each version and the workload counters before attributing a small difference to the model. Long-duration sustained timing, driver memory, cold game startup and physical mobile hardware were not measured. Forest-wide adoption is pending.`)
writeFileSync(dir+'performance.md',out.join('\n')+'\n')
