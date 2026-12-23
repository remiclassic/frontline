import {it,expect} from 'vitest'
import {Vector3} from 'three/webgpu'
import {CharacterRig} from '../src/render/creatures/CharacterRig'
import {Soldier} from '../src/sim/Soldier'
import type {RigInput} from '../src/render/SoldierRig'

for(const hz of [30,60,120])it('Engineer keeps the crouched head continuous while stowing the aimed pistol at '+hz+' Hz',()=>{
 const s=new Soldier(1,'fixture',0,'engineer')
 s.state='alive';s.isPlayer=true;s.crouch=true;s.cur=1;s.aimWeight=1
 s.gait.mode='crouch'
 const rig=new CharacterRig(s,null)
 const input:RigInput={dt:1/hz,t:1,prone:0,crouch:1,lie:0,move:0,aim:1,kick:0,ground:()=>0,reviving:false}
 function step(){
   input.t+=input.dt
   rig.update(s,input)
   rig.root.updateMatrixWorld(true)
   return rig.joints.head.getWorldPosition(new Vector3())
 }
 expect(s.slot.def.id).toBe('pistol')
 let prev=step()
 for(let i=0;i<hz;i++)prev=step()
 rig.interaction.layers.switchItem(input.t)
 s.cur=0
 let peak=0
 for(let i=0;i<hz/2;i++){
   input.aim=s.aimWeight=Math.exp(-18*(i+1)/hz)
   const pos=step()
   peak=Math.max(peak,pos.distanceTo(prev))
   prev=pos
 }
 expect(rig.interaction.layers.heldSlot).toBe(0)
 console.log('peak',hz,peak)
 expect(peak).toBeLessThan(.014+4/hz)
})


it('keeps crouched pistol aim continuous at both edges of a supply pickup',()=>{
 const s=new Soldier(1,'fixture',0,'engineer')
 s.state='alive';s.isPlayer=true;s.crouch=true;s.cur=1;s.aimWeight=1
 s.gait.mode='crouch'
 const rig=new CharacterRig(s,null)
 const input:RigInput={dt:1/60,t:4,prone:0,crouch:1,lie:0,move:0,aim:1,kick:0,ground:()=>0,reviving:false}
 function step(){
   input.t+=input.dt
   rig.update(s,input)
   rig.root.updateMatrixWorld(true)
   return rig.joints.head.getWorldPosition(new Vector3())
 }
 let prev=step()
 for(let i=1;i<60;i++)prev=step()
 const layers=rig.interaction.layers
 layers.retrieve(input.t)
 let peak=0,maxPickup=0
 for(let i=0;i<45;i++){
   const pos=step()
   peak=Math.max(peak,pos.distanceTo(prev))
   maxPickup=Math.max(maxPickup,layers.pickup)
   prev=pos
 }
 expect(maxPickup).toBe(1)
 expect(layers.pickup).toBe(0)
 console.log('pickup peak',peak)
 expect(peak).toBeLessThan(.014+4/60)
})
