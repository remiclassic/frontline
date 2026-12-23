// Local post-disposal retention probe. Run with node --expose-gc.
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {battlefield,allowed} from './generated/field.mjs';

assert.ok(global.gc);
const refs=[],counts={},alive={};
function watch(kind,obj){
  refs.push([kind,new WeakRef(obj)]);
  counts[kind]=(counts[kind]??0)+1;
}
function examine(map){
  const seats=['left','right'].map(id=>({id,ws:true,last:0,setup:{cls:'engineer',squad:0}}));
  const sim=battlefield(seats,true,{map,mode:'conquest',seed:435});
  try{
    for(let i=1;i<=6;i++)sim.step(i);
    const m=sim.match,d=m.dyn,p=m.player;
    watch('match',m);watch('eventBus',m.ev);
    for(const s of m.soldiers)if(s.ai)watch('bot',s);
    for(const v of m.vehicles)watch('vehicle',v);
    const prop=d.breakables.find(v=>v.alive);
    if(prop){m.breakProp(prop);watch('destroyed',prop);}
    if(d.sections.length){d.setStage(m.col,d.sections[0],3);watch('section',d.sections[0]);}
    m.throwGrenade(p,p.pos.x,p.pos.y+2,p.pos.z,0,1,0,1);
    const grenade=m.grenades.at(-1);
    watch('grenade',grenade);
    grenade.fuse=.001;
    for(let i=7;i<=10;i++)sim.step(i);
    assert.ok(!m.grenades.includes(grenade));
  }finally{sim.dispose();}
}
const maps=Object.keys(allowed).filter(k=>allowed[k].includes('conquest')).slice(0,8);
for(const map of maps){examine(map);await delay(20);global.gc();}
await delay(100);global.gc();await delay(50);global.gc();
for(const [kind,r] of refs)if(r.deref())alive[kind]=(alive[kind]??0)+1;
console.log(JSON.stringify({maps,counts,alive},null,2));
assert.ok(counts.bot&&counts.grenade&&counts.vehicle&&counts.destroyed);
assert.deepEqual(alive,{});
