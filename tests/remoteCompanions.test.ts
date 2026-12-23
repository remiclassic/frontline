import {expect,test} from 'vitest'
import {defaults} from '../src/core/Captain'
import type {Object3D} from 'three/webgpu'
import {Scene,PerspectiveCamera} from 'three/webgpu'
import {EntityViews} from '../src/render/Views'
import {CampActor} from '../src/warcamp/CampActor'
import {infantryBattle} from '../src/sim/LiveInfantry'
import {world,match,cleanup} from './harness'
function verify(root:Object3D,caption:string,step:()=>void){
 step()
 const bird=root.getObjectByName(caption)!
 expect(bird).toBeDefined()
 for(let obj:Object3D|null=bird;obj;obj=obj.parent)expect(obj.visible,obj.name).toBe(true)
 function snapshot(){
  const frame:number[]=[]
  bird.traverse(o=>frame.push(...o.quaternion.toArray()))
  return frame
 }
 const before=snapshot()
 for(let i=0;i<24;i++)step()
 expect(snapshot()).not.toEqual(before)
}
const roster=[
 {...defaults,name:'Lake',finds:['key','mouse','fang','anchor','mask','tags','cape','raven','pauldron','sabre']},
 {...defaults,name:'Fir',finds:['kettle','moth','casing']}
]
for(const mode of ['camp','battle'])for(const captain of roster){
 const caption=captain.finds.includes('raven')?'Black Arsenal · Recon raven':'The Fortieth Moon'
 test(mode+' remote '+caption,()=>{
  const w=world('valley'),m=match(w,infantryBattle(2))
  const camera=new PerspectiveCamera(70,1,.05,270),scene=new Scene()
  if(mode==='camp'){
   const actor=new CampActor({gr:{camera,scene},terrain:w.terrain,col:{groundTop:()=>0},settings:{data:{reducedMotion:false}}} as any,1400,'leader',null,false,undefined,captain)
   try{verify(actor.root,caption,()=>actor.tick(1/60,0,-3,0,0,0))}finally{actor.dispose();cleanup(w,m)}
   return
  }
  m.soldiers.forEach((s,i)=>{s.state='alive';s.spawnCount=1;s.pos.set(i,0,-5)})
  const remote=m.soldiers.find(s=>s!==m.player)!
  remote.captain=captain
  const views=new EntityViews(scene,m,[],null,null,[])
  try{views.update(1/60,camera);verify(views.actor(remote)!.root,caption,()=>views.update(1/60,camera))}
  finally{views.dispose();cleanup(w,m)}
 })
}
