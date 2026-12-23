import {it,expect} from 'vitest';
import {V2Rig} from '../src/dev/IronwildV2Rig';
import {lengthOf} from '../src/dev/IronwildPrograms';
import {Vector3} from 'three/webgpu';

for(const program of ['Sword study','Movement study','Reload study','crouch walk']){
 it('keeps V2 controller timing and stable wrists in '+program,()=>{
  const make=(source:string)=>new V2Rig({id:'rifle',program,source,mixed:program==='Sword study',pace:1,direction:'forward',ik:true,secondary:true,overrides:{}});
  const a=make('V2'),b=make('V3'),keys=new Set(),v=new Vector3();
  let gap=0,peak=0,trail=false,insert=false;
  for(let n=0;n<Math.floor(lengthOf(program)*60);n++){
   a.step(n,keys);b.step(n,keys);
   const s=a.actor,t=b.actor;
   if(!s.pos.equals(t.pos)||s.slot.ammo!==t.slot.ammo||s.reloadT!==t.reloadT||s.cur!==t.cur||s.lastShotT!==t.lastShotT)throw Error('Clock divergence at '+n);
   peak=Math.max(peak,t.swordStep);
   trail ||= !!b.refinement.ribbon?.visible;
   insert ||= b.interaction.insert.visible;
   for(let i=0;i<2;i++){
    const target=b.spine.localToWorld(b.hand[i].clone());
    gap=Math.max(gap,target.distanceTo(b.paws[i].mesh.getWorldPosition(v)));
   }
  }
  expect(gap).toBeLessThan(.006);
  if(program==='Sword study'){expect(peak).toBe(3);expect(trail).toBe(true)}
  if(program==='Reload study')expect(insert).toBe(true);
  a.dispose();b.dispose();
 },15000);
}
