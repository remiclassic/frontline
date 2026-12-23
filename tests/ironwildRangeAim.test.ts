import {expect,it} from 'vitest';
import {V2Rig} from '../src/dev/IronwildV2Rig';
import {Vector3} from 'three/webgpu';

function actor(id:string,shot=()=>{}){
 return new V2Rig({id,shot,source:'V3',mixed:false,program:'Free control',pace:1,direction:'forward',ik:true,secondary:true,overrides:{}});
}

for(const key of ['KeyB','CancelDraw']){
 it('lets down a drawn bow via '+key+' and permits exactly one later shot',()=>{
  let shots=0;
  const r=actor('bow',()=>{shots++});
  for(let f=0;f<220;f++){
   const keys=new Set<string>();
   if(f<80||(key==='KeyB'&&f<130)||f>=135&&f<216)keys.add('Aim');
   if(f===80)keys.add(key);
   r.step(f,keys);
   if(f<216)expect(shots).toBe(0);
   if(f===129){
    expect(r.drawTime).toBe(0);
    expect(r.bow.arrow.visible).toBe(true);
   }
  }
  expect(shots).toBe(1);
  r.dispose();
 });
}

for(const id of ['bow','rifle']){
 it(id+' keeps both palm targets during lean and toggles the shoulder once per press',()=>{
  const r=actor(id),base=actor(id),point=new Vector3();
  let gap=0;
  for(let f=0;f<160;f++){
   const keys=new Set(['Aim']);
   base.step(f,keys);
   if(f<44||f===93)keys.add('KeyV');
   if(f<61)keys.add('KeyZ');
   if(f>=61&&f<116)keys.add('KeyF');
   r.step(f,keys);
   expect(r.actor.pos.equals(base.actor.pos)).toBe(true);
   if(f===55){expect(r.shoulderBlend).toBeLessThan(-.99);expect(r.actor.lean).toBeLessThan(-.75)}
   if(f===115){expect(r.shoulderBlend).toBeGreaterThan(.95);expect(r.actor.lean).toBeGreaterThan(.75)}
   for(let j=0;j<2;j++){
    const target=r.spine.localToWorld(r.hand[j].clone());
    gap=Math.max(gap,target.distanceTo(r.paws[j].mesh.getWorldPosition(point)));
   }
  }
  expect(Math.abs(r.actor.lean)).toBeLessThan(.001);
  expect(gap).toBeLessThan(.01);
  r.dispose();base.dispose();
 });
}
