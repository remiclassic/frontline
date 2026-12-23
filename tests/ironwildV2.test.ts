import {expect,it} from 'vitest';
import {V2Rig} from '../src/dev/IronwildV2Rig';
import {programs,lengthOf} from '../src/dev/IronwildPrograms';
import {Vector3} from 'three/webgpu';

function rig(program:string,source='V2',id='rifle',direction='forward'){
 return new V2Rig({program,source,id,direction,secondary:true,ik:true,mixed:program.startsWith('E ·'),pace:1,overrides:{}});
}
for(const program of Object.keys(programs).slice(0,5)){
 it('keeps the controller and weapon clock unchanged for '+program,()=>{
  const bow=program.startsWith('D ·'),item=bow?'bow':'rifle';
  const a=rig(program,'V2',item),b=rig(program,bow?'V1':'Production',item);
  const inputs=new Set(),v=new Vector3();
  let fired=false,loaded=false,moved=false,swapped=false,visibleInsert=false;
  for(let n=0;n<Math.floor(lengthOf(program)*60);n++){
   a.step(n,inputs);b.step(n,inputs);
   const s=a.actor,t=b.actor;
   if(!s.pos.equals(t.pos)||s.yaw!==t.yaw||s.slot.ammo!==t.slot.ammo||s.reloadT!==t.reloadT||s.cur!==t.cur)
    throw Error('Divergence at '+n);
   if(!a.root.position.equals(s.pos)||!Number.isFinite(a.paws[0].mesh.getWorldPosition(v).length()))throw Error('Pose at '+n);
   fired ||= a.age>=0&&a.age<.06;
   loaded ||= s.reloadT>0;
   moved ||= s.speed>1;
   swapped ||= s.cur===1;
   visibleInsert ||= a.interaction.insert.visible;
  }
  expect(moved&&fired).toBe(true);
  if(!bow){expect(loaded).toBe(true);expect(visibleInsert).toBe(true)}
  if(program.startsWith('E'))expect(swapped).toBe(true);
  a.dispose();b.dispose();
 },20000);
}
it('accepts free movement, aim, crouch, shot and reload input',()=>{
 const r=rig('Free control'),keys=new Set(['KeyW','KeyD','Aim']);
 for(let i=0;i<40;i++)r.step(i,keys);
 expect(r.actor.pos.x).toBeGreaterThan(0);
 expect(r.actor.pos.z).toBeLessThan(0);
 keys.add('KeyC');keys.add('Fire');r.step(40,keys);
 expect(r.actor.crouch).toBe(true);
 expect(r.actor.slot.ammo).toBe(29);
 keys.delete('Fire');keys.add('KeyR');r.step(41,keys);
 expect(r.actor.reloadT).toBeGreaterThan(0);r.dispose();
});
it('grounds the moving crouch without moving the simulation root',()=>{
 const r=rig('crouch walk'),keys=new Set();
 let peak=0;
 for(let n=0;n<246;n++){
  r.step(n,keys);
  if(n>85)peak=Math.max(peak,Math.min(...r.soles));
  expect(r.root.position.y).toBe(r.actor.pos.y);
 }
 expect(peak).toBeLessThan(.025);
 r.dispose();
});
