import {it,expect} from 'vitest';
import {Vector3} from 'three/webgpu';
import {writeFileSync} from 'node:fs';
import {V2Rig} from '../src/dev/IronwildV2Rig';
import {programs,lengthOf,cueAt} from '../src/dev/IronwildPrograms';

it('replays each finite field program without changing simulation timing',()=>{
 const results=[];
 for(const program of Object.keys(programs)){
  if(!Number.isFinite(lengthOf(program)))continue;
  const id=/bow|draw/i.test(program)?'bow':'rifle';
  const create=(source:string)=>new V2Rig({id,program,source,mixed:program.startsWith('E ·')||program==='Sword study',pace:1,direction:'forward',ik:true,secondary:true,overrides:{}});
  const a=create('V2'),b=create('V3'),keys=new Set<string>(),v=new Vector3(),p=new Vector3();
  const frames=Math.floor(lengthOf(program)*60),gaps=[0,0],trace=[];
  let last='',mismatch=0;
  for(let i=0;i<frames;i++){
   a.step(i,keys);b.step(i,keys);
   const s=a.actor,t=b.actor;
   if(!s.pos.equals(t.pos)||s.slot.ammo!==t.slot.ammo||s.reloadT!==t.reloadT||s.cur!==t.cur||s.lastShotT!==t.lastShotT)mismatch++;
   const state=[cueAt(program,i/60)?.name,t.gait.mode,t.cur,t.reloadT>0?'reload':'ready'].join('/');
   if(state!==last)trace.push([i,state]);
   last=state;
   for(let j=0;j<2;j++){
    b.spine.localToWorld(v.copy(b.hand[j]));
    gaps[j]=Math.max(gaps[j],v.distanceTo(b.paws[j].mesh.getWorldPosition(p)));
   }
  }
  results.push({program,id,frames,gaps,trace,mismatch});
  a.dispose();b.dispose();
 }
 if(process.env.IW_FIELD_REPORT)writeFileSync('docs/ironwild/v5/validation/field.json',JSON.stringify(results,null,1));
 expect(results.filter(r=>r.mismatch).map(r=>r.program)).toEqual([]);
 expect(results.filter(r=>!r.gaps.every(x=>x<.01)).map(r=>r.program)).toEqual([]);
},120000);
