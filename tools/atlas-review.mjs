// Refresh the offline comparison and menu portraits after both capture jobs finish.
import {copyFileSync,existsSync,readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const root='docs/ascendant/field-review/';
const read=f=>readFileSync(root+f,'utf8');
const rows=JSON.parse(read('review.js').replace(/^const fields=/,'').trim().replace(/;$/,''));
assert.equal(new Set(rows.map(r=>r.id)).size,22);
const table=[];
for(const r of rows){
  const id=r.id;
  for(const tier of ['previous','high','low']){
    const log=JSON.parse(read(tier+'/'+id+'.json'));
    if(tier!=='previous')r[tier]=log;
    assert.equal(log.length,3,id);
    for(let i=0;i<3;i++){
      const path=root+tier+'/'+id+'-'+i+'.jpg';
      assert.ok(readFileSync(path).length>5000,path);
      assert.equal(log[i].backend,tier==='low'?'WebGL 2':'WebGPU',path);
    }
  }
  if(id==='understep'||id==='longnight'){
    const path=(id==='understep'?'follow/':'outage/')+id;
    const stages=JSON.parse(read(path+'.json'));
    assert.equal(stages.length,3);
    if(id==='understep'){
      assert.ok(stages.every(s=>s.order==='follow'));
      assert.ok(stages[0].position[1]<5&&stages[2].position[1]>15&&stages[2].position[0]>-80);
    }else assert.deepEqual(stages.map(s=>s.outage),[false,true,false]);
    for(let i=0;i<3;i++)assert.ok(readFileSync(root+path+'-'+i+'.jpg').length>5000,path);
  }
  if(id==='reedlight'){
    const rescue=JSON.parse(read('rescue/reedlight.json'));
    assert.deepEqual(rescue.map(s=>s.rescue.includes('en route')),[true,true,false]);
    assert.ok(rescue[2].matchSeconds-rescue[0].matchSeconds>=41);
    for(let i=0;i<3;i++)assert.ok(readFileSync(root+'rescue/reedlight-'+i+'.jpg').length>5000);
  }
  const walk='walk/'+id+'.json';
  if(existsSync(root+walk))r.walk=JSON.parse(read(walk));
  for(let i=0;i<3;i++){
    const a=r.high[i].camera,b=r.low[i].camera;
    assert.deepEqual(r.high[i].pixels,r.low[i].pixels,id+' mismatched capture resolution');
    for(const k of Object.keys(a))assert.ok(Math.abs(a[k]-b[k])<.15,id+' '+i+' '+k);
  }
  const stats=t=>[t[0].median,t[0].p95].map(n=>n.toFixed(1)).join(' / ');
  table.push('| ['+r.name+'](index.html#'+id+') | '+id+' | '+r.mode+' | '+stats(r.high)+' | '+stats(r.low)+' | '+r.gap+' |');
}
for(const {id} of rows)copyFileSync(root+'high/'+id+'-0.jpg','public/fields/'+id+'.jpg');
writeFileSync(root+'review.js','const fields='+JSON.stringify(rows,null,1)+';\n');
const notes=read('README.md');
const start=notes.indexOf('| [Oathstone Hall]'),end=notes.indexOf('## Evidence and limits');
assert.ok(start>0&&end>start);
writeFileSync(root+'README.md',notes.slice(0,start)+table.join('\n')+'\n\n'+notes.slice(end));
for(const t of ['high','low']){
  const samples=rows.map(r=>r[t][0]).sort((a,b)=>a.p95-b.p95);
  console.log(t,'worst landmark p95',samples.at(-1).p95,'maximum scene load',Math.max(...samples.map(s=>s.load)));
}
