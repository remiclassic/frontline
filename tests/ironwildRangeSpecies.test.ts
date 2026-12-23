import {it,expect} from 'vitest';
import {V2Rig} from '../src/dev/IronwildV2Rig';
import {Vector3} from 'three/webgpu';
import {CLASS_CHARACTER} from '../src/sim/CreatureMovement';
const rig=(cls:string,bow:boolean)=>new V2Rig({cls,id:bow?'bow':'rifle',program:bow?'Bow recovery':'Reload study',source:'V3',mixed:false,pace:1,direction:'forward',ik:true,secondary:true,overrides:{}});
for(const cls of Object.keys(CLASS_CHARACTER)){
 it(cls+' handles a moving reload and fetches a fresh arrow',()=>{
  for(const bow of [true,false]){
   const r=rig(cls,bow),keys=new Set<string>(),w=new Vector3(),prev=new Vector3();
   let worst=0,n=0,gap=0,exchange=false,shots=0;
   for(let frame=0;frame<(bow?402:460);frame++){
    r.step(frame,keys);
    const hand=r.paws[1].mesh.getWorldPosition(w);
    if(frame>10&&w.distanceTo(prev)>worst){worst=w.distanceTo(prev);n=frame}
    prev.copy(hand);
    if(bow){
     if(r.age===0)shots++;
     if(r.age>.5&&r.age<1.38){
      exchange=true;
      expect(r.bow.arrow.visible).toBe(true);
      gap=Math.max(gap,r.bow.arrow.getWorldPosition(new Vector3()).distanceTo(hand));
     }
    }else{
     exchange||=r.interaction.insert.visible;
     for(let j=0;j<2;j++)gap=Math.max(gap,r.spine.localToWorld(r.hand[j].clone()).distanceTo(r.paws[j].mesh.getWorldPosition(w)));
    }
   }
   expect(worst,'peak wrist step at frame '+n).toBeLessThan(.09);
   if(bow)expect(shots).toBe(2);
   expect(exchange).toBe(true);
   expect(gap).toBeLessThan(.01);
   r.dispose();
  }
 });
}

