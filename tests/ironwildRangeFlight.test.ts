import {it,expect} from 'vitest';
import {V2Rig} from '../src/dev/IronwildV2Rig';
import {Vector3,Quaternion} from 'three/webgpu';

for(const hold of [32,80]){
 it('retains bow tension and launches independently of a turn after '+hold+' ticks',()=>{
  const r=new V2Rig({id:'bow',program:'Free control',source:'V3',mixed:false,pace:1,direction:'forward',ik:true,secondary:true,overrides:{}});
  const keys=new Set(['Fire','KeyD']);
  for(let n=0;n<hold;n++)r.step(n,keys);
  const draw=r.draw;
  keys.delete('Fire');
  r.step(hold,keys);
  expect(r.draw).toBeCloseTo(draw,5);
  const arrow=r.bow.arrow,origin=arrow.getWorldPosition(new Vector3()),rotation=arrow.getWorldQuaternion(new Quaternion());
  keys.add('KeyE');
  for(let i=1;i<=12;i++){
   r.step(hold+i,keys);
   const expected=new Vector3(0,0,-24*i/60).applyQuaternion(rotation).add(origin);
   expect(arrow.getWorldPosition(new Vector3()).distanceTo(expected)).toBeLessThan(.001);
   expect(arrow.getWorldQuaternion(new Quaternion()).angleTo(rotation)).toBeLessThan(.001);
  }
  r.dispose();
 });
}

for(const id of ['rifle','pistol','smr','carbine','dmr','lmg','pdw']){
 it(id+' preserves moving burst and reload events during shoulder recoil',()=>{
  const make=(source:string)=>new V2Rig({id,source,program:'Movement study',mixed:false,pace:1,direction:'forward',ik:true,secondary:true,overrides:{}});
  const base=make('V2'),rig=make('V3'),keys=new Set(),palm=new Vector3();
  let peak=0,shots=0,loaded=false,drift=false;
  for(let frame=0;frame<518;frame++){
   base.step(frame,keys);rig.step(frame,keys);
   const a=base.actor,b=rig.actor;
   if(a.slot.ammo!==b.slot.ammo||a.reloadT!==b.reloadT||a.lastShotT!==b.lastShotT||!a.pos.equals(b.pos))drift=true;
   if(rig.age===0)shots++;
   loaded||=b.reloadT>0;
   for(let hand=0;hand<2;hand++){
    const target=rig.spine.localToWorld(rig.hand[hand].clone());
    peak=Math.max(peak,target.distanceTo(rig.paws[hand].mesh.getWorldPosition(palm)));
   }
  }
  expect(peak).toBeLessThan(.01);expect(drift).toBe(false);
  expect(shots).toBeGreaterThan(0);expect(loaded).toBe(true);
  base.dispose();rig.dispose();
 });
}
it('keeps the first arrow in flight while re-nocking and preserves double-shot timing',()=>{
 const shot:number[]=[],r=new V2Rig({id:'bow',program:'Free control',source:'V3',mixed:false,pace:1,direction:'forward',ik:true,secondary:true,overrides:{},shot:()=>shot.push(r.releaseAt)});
 const p=new Vector3(),q=new Quaternion();
 for(let i=0;i<110;i++){
  r.step(i,new Set(i<70||(i>=72&&i<95)?['Fire','KeyD']:['KeyE']));
  if(i===70){r.bow.arrow.getWorldPosition(p);r.bow.arrow.getWorldQuaternion(q)}
  if(i>=72&&i<=83){
   const a=r.bow.detached[0].mesh;
   expect(a.visible).toBe(true);
   expect(a.getWorldPosition(new Vector3()).distanceTo(new Vector3(0,0,-.4*(i-70)).applyQuaternion(q).add(p))).toBeLessThan(.001);
  }
  if(i===85)expect(r.bow.detached[0].mesh.visible).toBe(false);
 }
 expect(shot).toHaveLength(2);
 expect(shot[1]-shot[0]).toBeCloseTo(25/60);
 r.dispose();
});

it('retains the outgoing gun, suppresses stale flashes and honors reload lockout',()=>{
 const r=new V2Rig({id:'rifle',program:'Free control',source:'V3',mixed:false,pace:1,direction:'forward',ik:true,secondary:true,overrides:{}});
 for(let i=0;i<180;i++){
  const keys=new Set<string>();
  if(i===28||i===47||i===88)keys.add('KeyX');
  if(i===72)keys.add('KeyR');
  if(i===27||i>48)keys.add('Fire');
  r.step(i,keys);
  if(i===27)expect(r.flash.visible).toBe(true);
  if(i===28){
   expect(r.actor.cur).toBe(1);
   expect(r.flash.visible).toBe(false);
   expect(r.interaction.layers.heldSlot).toBe(0);
  }
  if(i===88){
   expect(r.actor.cur).toBe(0);
   expect(r.actor.reloadT).toBeGreaterThan(0);
  }
 }
 r.dispose();
});
