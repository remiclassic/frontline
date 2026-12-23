import {Vector3} from 'three/webgpu'
import {hash2} from '../core/math'
import type {PaintedMesh} from './Crownpine'
import {oakVertex} from './OakSpray'
import {placeBranch} from './OakModules'
import type {OakStudy} from './OakCrown'
import type {OakFive} from './BotanicalProfiles'

export type Shoot={origin:Vector3,heading:number,id:number,size:number}
type Stamp=[kind:number,yaw:number,pitch:number,roll:number,scale:number]
// Individual branch compositions. Yaw, pitch and roll are in degrees.
// Low arm, east shoulder, rear sweep, upper west, pendant, rear leader,
// foreground fan, high right, left crest and apical fork.
const arrangements:Stamp[][]=[
 [[1,5,9,8,.83],[4,-49,8,-17,.71],[5,67,5,6,.79],[0,-13,28,5,.68]],
 [[2,14,9,6,.82],[5,-36,4,-16,.88],[1,84,18,9,.82],[4,43,-5,11,.72]],
 [[3,-19,8,-8,.93],[1,46,12,17,1],[4,-85,2,-22,.91]],
 [[2,22,1,12,.84],[1,-62,26,-13,1.03],[5,-19,4,16,.96],[4,91,5,11,.84]],
 [[4,12,2,0,.88],[1,-56,11,-15,.8],[0,82,22,20,1.04]],
 [[3,18,7,19,.86],[2,-39,13,-11,.76],[0,88,9,-9,1.06]],
 [[5,9,1,-5,.98],[1,74,19,-10,.87],[4,-62,8,25,.94],[0,-8,28,16,.78]],
 [[2,4,8,12,.8],[1,-83,18,-18,.88],[4,54,12,2,.88],[5,-32,16,6,.85]],
 [[1,11,23,13,.94],[3,78,0,-7,.81],[2,-46,5,-12,.74],[4,-93,10,9,.84]],
 [[3,-24,2,-9,.84],[1,61,16,17,.87],[5,131,11,14,.95],[1,-124,8,-21,.79],[0,25,37,0,.78]]
]
const rad=Math.PI/180
// B uses a narrow opaque, folded spine along the shoot. Its uneven edges
// stop inside the lateral fans. Sample the painted center of a single blade.
function keel(g:PaintedMesh,p:Vector3,a:number,r:number,fall:boolean){
 const axis=new Vector3(Math.cos(a),0,Math.sin(a)),side=new Vector3(-axis.z,0,axis.x)
 let prev:number[]=[]
 for(const [t,x,h,w] of [[-.14,0,.02,.06],[.28,.08,.17,.53],[.71,-.05,.07,.43],[1.05,.14,-.17,.045]]){
  const row=[-1,0,1].map(s=>{
   const q=p.clone().addScaledVector(axis,t*r).addScaledVector(side,(x+s*w)*r)
   q.y+=(h-Math.abs(s)*.19)*r
   return oakVertex(g,q,0,.5+s*.09,.31+.22*t,fall?0xb65019:0x25613b,s?.72:.93)
  })
  if(prev.length)g.join(prev,row,false)
  prev=row
 }
}
export function assembleOak(g:PaintedMesh,shoots:Shoot[],variant:OakFive,lod:number,seed:number,fall:boolean,noCore=false,six=false,study:OakStudy={},seven=false){
 for(const {origin,heading,id,size} of shoots){
  const limb=id%10,secondary=id>=10&&id<20,terminal=id>=20
  const rnd=(i:number)=>hash2(i+id*97,seed,580)
  const light=.043*(origin.y-6.3)-.022*origin.x+.105*(rnd(8)-.5)+.025
  const plant=([kind,yaw,pitch,roll,scale]:Stamp)=>{
   if(six){
    const group=[0,1,2,3,1,4,3,4,5,5][limb]
    const start=g.index.length
    const accent=[-.015,-.055,-.13,.075,.023,.27][group]
    const lift=[-22,4,12,8,-30,15,-6,9,12,18][limb]
    const inside=Math.abs(yaw)>130
    if(!study.allModules&&(inside&&[0,2,3,5,6,8].includes(limb)||id>=30&&![1,3,5,7,9].includes(limb)||secondary&&yaw>45&&limb%2))return
    // Under the high shoulders the inward runners occupy the same space as
    // the secondary forks. Retain pendants on the exposed west and east arms.
    if(seven&&!study.allModules&&!study.volume&&!study.paint&&(
      inside&&limb!==4&&limb!==9 || id>=30&&[3,7].includes(limb) ||
      secondary&&(yaw>45&&limb!==0 || kind===4&&[2,3,5,6,8].includes(limb)) ||
      !terminal&&!secondary&&kind===0&&limb!==0))return
    // Opposite sides of each fork carry the rising and cascading sprays.
    const cascade=kind===4||inside||secondary&&yaw<0
    const rise=terminal?limb===0?31:19:Math.abs(yaw)<35?12:5
    if(seven&&id===9&&inside)yaw=123
    const tilt=cascade?(kind===4?-14:-23)-(limb%3)*3:rise
    const bend=(seven?pitch*.74+lift*.4+tilt:pitch+(secondary?lift*.64:lift)+(inside?-13:0))*rad
    if(seven)roll=roll*1.27+(cascade?-12:9)*Math.cos(heading*2)
    const tint=accent+(seven&&!study.volume?(cascade?-.105:.043)+.035*Math.cos(heading):0)+.036*(origin.y-6.5)-.026*origin.x+(inside?-.19:terminal?.04:secondary?-.06:0)
    // Inset runners become one bent illustrated spray in the gameplay band.
    if(lod&&(limb<7||seven&&inside&&limb!==9)&&!study.allModules&&(inside||id>=30||secondary&&yaw<0)){
     const r=size*scale,angle=heading+yaw*rad
     let prev:number[]=[]
     for(const [t,w,h] of [[0,.16,0],[.93,.82,.27],[1.52,.72,.11],[2.02,.26,-.28]]){
      const row=[-1,1].map(s=>{
       const p=origin.clone().add(new Vector3(t*Math.cos(angle)-s*w*Math.sin(angle),h+t*Math.sin(bend)+s*w*roll*.014,t*Math.sin(angle)+s*w*Math.cos(angle)).multiplyScalar(r))
       const idx=oakVertex(g,p,10+limb%4,.5+s*w*.6,t/2.03,fall?0xc97927:tint>.1?0x94b439:tint<-.1?0x206041:0x548c3b,.66+.19*t)
       g.leafNormals.push(idx,.26*Math.cos(angle),.96,.26*Math.sin(angle))
       return idx
      })
      if(prev.length)g.join(prev,row,true)
      prev=row
     }
     return
    }
    placeBranch(g,kind,origin,heading+(yaw+7*Math.sin(id))*rad,bend,scale*size*(seven?(terminal?1.06:limb===9?1.13:limb===0?1.17:1.035):1)*(terminal?1.04:limb===9?1.23:limb===4?1.16:limb===3||limb===1?1.02:1.1)*(lod?(seven?1.005:1.035):1),
     (roll+12*Math.sin(limb*3.7+yaw))*rad,study.composition?light:tint,lod>0,fall,!study.composition,study.groups?group:-1,true,seven,!study.volume)
    if(study.family!==undefined&&study.family!==group)g.index.length=start
    return
   }
   placeBranch(g,kind,origin,heading+yaw*rad,pitch*rad,scale*size*(id>=20?1.16:limb===9?1.04:1.09),roll*rad,light,lod>0,fall)
  }
  if(id>=30){
   plant([variant==='5B'?3:limb%2?2:5,0,limb%2?29:36,limb%2?34:-27,.93])
   continue
  }
  if(terminal){
   plant([id%2?1:5,-22+44*rnd(1),limb%2?-14:23,17,.94])
   continue
  }
  if(variant==='5B'&&!noCore)keel(g,origin,heading,size,fall)
  if(secondary){
   if(variant==='5C'){
    const [az,tilt,twist]=[[21,-17,28],[-7,22,-16],[16,9,26],[-24,27,-8],[17,-13,12],[-9,32,6],[29,8,-28],[15,-12,16],[-11,24,-13],[4,3,7]][limb]
    plant([limb%2?2:5,az,tilt,twist,1])
    plant([4,az-78,tilt*.4,-twist,.91])
    plant([1,az+66,23,twist,.83])
    continue
   }
   plant([limb%3===0?3:1,0,variant==='5B'?-6:15,-21,1.04])
   plant([limb%2?4:5,limb%2?-76:62,11,17,.92])
   plant([1,limb%2?91:-98,13,-14,.78])
   continue
  }
  plant([limb%3===0?3:2,limb%2?159:-155,limb%2?-13:23,limb%2?-15:19,.91])
  if(variant==='5C'){
   for(const stamp of arrangements[limb])plant(stamp)
  }else if(variant==='5A'){
   // Opposing shoots alternate up a branch. Seed affects the lateral
   // reach and emergence angle without changing the supporting fork.
   const count=limb===4?3:4
   for(let i=0;i<count;i++){
    const sign=i%2?1:-1
    plant([i===0?1:i===1?5:i===2?4:limb%3===0?3:1,sign*(i*32+24*rnd(i)),i===2?4:4+20*rnd(i+12),sign*(5+19*rnd(i+21)),.77+.27*rnd(i+33)])
   }
  }else{
   plant([2,limb%2?-12:21,5,8,.79])
   plant([1,76,17,19,.94])
   plant([limb%2?4:5,-56,5,-12,.95])
   if(limb%2===0)plant([0,4,33,-8,.93])
  }
 }
}
