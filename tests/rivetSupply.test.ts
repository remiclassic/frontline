import {it,expect,onTestFinished} from 'vitest'
import {Vector3} from 'three/webgpu'
import {CharacterRig} from '../src/render/creatures/CharacterRig'
import {Soldier} from '../src/sim/Soldier'
import {BattleClock} from '../src/sim/BattleClock'
import type {RigInput} from '../src/render/SoldierRig'

for(const hz of [20,30,60,120])it('holds pistol sight through supply at '+hz+' Hz with a 60 Hz world',()=>{
 const s=new Soldier(1,'fixture',0,'engineer')
 s.state='alive';s.isPlayer=true;s.crouch=true;s.cur=1;s.aimWeight=1;s.gait.mode='crouch'
 const rig=new CharacterRig(s,null)
 onTestFinished(()=>rig.disposeCape())
 const clock=new BattleClock()
 const I:RigInput & {sampleOffset:number}={dt:1/hz,t:1,prone:0,crouch:1,lie:0,move:0,aim:1,kick:0,ground:()=>0,reviving:false,sampleOffset:0}
 const step=()=>{
   clock.advance(I.dt,h=>I.t+=h)
   I.sampleOffset=clock.alpha*BattleClock.step
   rig.update(s,I)
   rig.root.updateMatrixWorld(true)
   return rig.joints.head.getWorldPosition(new Vector3())
 }
 const axis=()=>new Vector3(0,0,-1).transformDirection(rig.joints.item.matrixWorld)
 for(let i=0;i<hz-1;i++)step()
 let prev=step(),max=0,angle=0,pickup=0
 const start=axis(),layers=rig.interaction.layers
 layers.retrieve(I.t)
 const weights:number[]=[]
 for(let i=0;i<Math.ceil(.7*hz);i++){
   const point=step()
   max=Math.max(max,prev.distanceTo(point))
   angle=Math.max(angle,start.angleTo(axis())*180/Math.PI)
   prev=point;pickup=Math.max(pickup,layers.pickup)
   weights.push(layers.pickup)
   expect(rig.joints.item.visible).toBe(true)
 }
 console.log(hz,max,angle)
 expect(pickup).toBe(1)
 expect(layers.pickup).toBe(0)
 expect.soft(angle).toBeLessThan(2)
 expect.soft(max*hz).toBeLessThan(3)
 for(let i=1;i<Math.floor(.12*hz);i++)expect.soft(weights[i]).toBeGreaterThan(weights[i-1])
})
