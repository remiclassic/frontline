import {it,expect} from 'vitest';
import {V2Rig} from '../src/dev/IronwildV2Rig';
import {Vector3,Quaternion} from 'three/webgpu';
import {CLASS_CHARACTER} from '../src/sim/CreatureMovement';
import {firearms} from '../src/dev/IronwildRange';

for(const id of ['bow',...firearms]){
 it('tracks pitch through '+id+' lean, sight and release',()=>{
  const classes=id==='bow'?Object.keys(CLASS_CHARACTER):['medic'];
  let peak=0,drift=0,step=0,clearance=Infinity;
  for(const cls of classes)for(const pitch of [-.5,.5]){
   const r=new V2Rig({cls,id,program:'Free control',source:'V3',mixed:false,pace:1,direction:'forward',ik:true,secondary:true,overrides:{}});
   const obj=r.bow?r.bow.arrow:r.gun;
   const expected=new Vector3(0,Math.sin(pitch),-Math.cos(pitch));
   const keys=Object.assign(new Set(['Aim',pitch>0?'KeyF':'KeyZ']),{pitch});
   const palm=new Vector3(),pose=new Quaternion(),prev=new Vector3();
   if(id==="bow"&&pitch<0)keys.add("KeyC");
   for(let frame=0;frame<100;frame++){
    if(frame===92&&r.bow)keys.delete('Aim');
    r.step(frame,keys);
    keys.pitch=0;
    for(let j=0;j<2;j++){
     const target=r.spine.localToWorld(r.hand[j].clone());
     drift=Math.max(drift,target.distanceTo(r.paws[j].mesh.getWorldPosition(palm)));
    }
    if(frame>1)step=Math.max(step,prev.distanceTo(palm));
    prev.copy(palm);
    if(frame>=82){
     const axis=new Vector3(0,0,-1).applyQuaternion(obj.getWorldQuaternion(pose));
     peak=Math.max(peak,axis.angleTo(expected));
     if(r.bow&&frame<92){
      const head=r.head.getWorldPosition(new Vector3());
      clearance=Math.min(clearance,head.sub(obj.getWorldPosition(new Vector3())).cross(axis).length());
     }
    }
   }
   r.dispose();
  }
  if(id==='bow')expect(clearance).toBeGreaterThan(.12);
  expect(peak).toBeLessThan(.02);
  expect(drift).toBeLessThan(.01);
  expect(step).toBeLessThan(.10);
 });
}
