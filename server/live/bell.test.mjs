import test from 'node:test';
import assert from 'node:assert/strict';
import {battlefield} from './generated/field.mjs';
import {freshBell,bellMission,afterField} from './generated/bell.mjs';

const chapters=Array.from({length:16},(_,i)=>String(i+1).padStart(2,'0'));
const dispatches=Array.from({length:12},(_,i)=>'D'+String(i+1).padStart(2,'0'));
for(const id of [...chapters,...dispatches])for(let field=0;field<(['08','D02'].includes(id)?2:1);field++){
 const c=Number(id);
 test('Ninth Bell '+id+' / '+(field+1),()=>{
   const run={...freshBell(),id,stage:'battle',field};
   const op={...bellMission(run),seed:543};
   const seats=Array.from({length:8},(_,i)=>({id:'p'+i,ws:true,last:0,setup:{cls:'rifleman',squad:i%2}}));
   const sim=battlefield(seats,true,op);
   try{
     for(let i=1;i<=60;i++)sim.step(i);
     const w=sim.world();
     assert.ok(JSON.stringify(w).length>100);
     assert.equal(w.op.chapter.story,id);
     assert.equal(sim.match.opts.hunt==='thornback',c===5);
     if(id==='D04'||id==='D05'){
       assert.equal(sim.match.hunt.id,id==='D04'?'frostfang':'stonemaw');
       assert.equal(w.wild.mountain.sites.length,3);
       assert.ok(w.wild.mountain.pack.length>0);
       const guest=sim.match.teams[0][7];
       sim.match.hunt.hit(guest,500,-100);
       assert.equal(sim.world().wild.mountain.completed,1);
     }
     if(c===5){
       assert.ok(sim.match.hunt.valley?.trees.size);
       assert.ok(w.wild.herd.length>0);
     }
     assert.equal(!!sim.match.frontier,c===7||c===14);
     if(c===1){
       const m=sim.match,a=m.objectives.find(o=>o.def.id==='A');
       const guest=m.teams[0][1];
       a.owner=0;guest.pos.set(a.def.x,0,a.def.z);
       m.player.pos.set(a.def.x+200,0,a.def.z);
       m.scenario.tick(26);
       assert.equal(m.scenario.goals[0].done,true,'guest can hold Outer Village');
     }
     assert.equal(sim.view()[7][0],'p7');
     assert.equal(afterField(run,false,true).field,field+Number(c===3||c===10));
     assert.equal(afterField(run,true,true).field,field+1);
   }finally{sim.dispose();}
 });
}
