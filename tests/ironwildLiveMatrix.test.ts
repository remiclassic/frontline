import {it,expect} from 'vitest';
import {LiveDuel} from '../src/dev/IronwildLiveDuel';
import {weapons} from '../src/dev/IronwildArsenal';
import {Vector3} from 'three/webgpu';
const kinds=Object.keys(weapons);
for(const rabbit of kinds)it('live combinations with '+rabbit,()=>{
 const rows=[];
 for(const otter of kinds)for(const winner of ['rabbit','otter']){
  const d=new LiveDuel('buckler','rival',135,rabbit,otter,winner);
  let damage=0,kos=0,contacts=0,slip=0,maxStep=0,error=0,last:Vector3[]=[];
  try{
   for(let i=0;i<470;i++){
    const events=d.step(1/60,{dodge:true,attack:true});
    for(const ev of events){
     damage+=ev.damage;
     if(ev.kind==='ko')kos++;
    }
    if(d.finish){
     const {study,frame}=d.finish;
     const e=study.execution;
     if(frame<=40){
      const next=[...study.rig.boot,...e.other.boot].map(o=>o.getWorldPosition(new Vector3()));
      if(last.length)for(let j=0;j<4;j++){
       const travel=last[j].distanceTo(next[j]);
       maxStep=Math.max(maxStep,travel);
       if(Math.max(last[j].y,next[j].y)<.012)slip=Math.max(slip,travel);
      }
      last=next;
     }
     if(frame===e.impact){
      contacts++;
      error=e.error;
     }
    }
    if(d.match.round>1)break;
   }
   rows.push({rabbit,otter,winner,maxStep,slip,damage,kos,contacts,error});
  }finally{d.dispose()}
 }
 if(process.env.IW_AUDIT)console.log(JSON.stringify(rows));
 for(const row of rows){
  expect(row.damage).toBe(1);expect(row.contacts).toBe(1);expect(row.kos).toBe(1);
  expect(row.error).toBeLessThan(.01);expect(row.maxStep).toBeLessThan(.1);expect(row.slip).toBeLessThan(.06);
 }
},60000);
