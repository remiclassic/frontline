import * as T from 'three/webgpu'
import type {Workshop} from './Settlement'
import {Carver} from './Fortifications'
import {sampleBay} from './PalisadeStudy'
import {socket,finishes} from './WorldStandard'
import {hash2} from '../core/math'
import {UNIT} from '../world/Geo'
import {MAT_WOOD} from '../world/Colliders'

type KitMesh=(c:Carver)=>T.Mesh
type Run={x:number,z:number,yaw:number,length:number,height?:number,depth?:number,name?:string}
const quarter=Math.PI/2

/** Share two seeded profiles and both LODs across the district.
 * Local -Z carries the diagonal. Only the site transform fits the grade. */
export function timberDistrict(w:Workshop,mesh:KitMesh){
 const root=w.world.scenery
 const cache=new Map<string,T.Mesh>()
 const height=(x:number,z:number)=>w.frame(x,z,0).y0
 function source(near:boolean,variant:number){
  const id=variant+'/'+near
  if(!cache.has(id))cache.set(id,mesh(sampleBay(0,near,183+variant*71)))
  return cache.get(id)!
 }
 function line({x,z,yaw,length,height:scale=1,depth=1,name='wall'}:Run){
  const f=w.frame(x,z,yaw),count=Math.max(1,Math.round(length/socket.pitch)),step=length/count
  const ends=Array.from({length:count+1},(_,i)=>height(...f.w(i*step-length/2,0))-f.y0)
  const lod=new T.LOD()
  lod.name='Ironwild '+name
  lod.position.set(x,f.y0,z);lod.rotation.y=yaw
  // Swap pairs independently to break the ABAB rhythm. Keep the same
  // order at both distances and use one instanced batch per profile.
  const slots:number[][]=[[],[]]
  for(let i=0;i<count;i++){
   const swap=hash2(i>>1,x,z)>.5?1:0
   slots[(i&1)^swap].push(i)
   if(hash2(i,x+12,z)<.45){
    const [px,pz]=f.w((i+.5)*step-length/2,(i%2?1:-1)*.49*depth)
    const h=height(px,pz)
    w.acc(px,pz).prim(UNIT.cyl,px,h-.036,pz,1.31,.093,.53,i%3?0x543e33:0x53543b,0,yaw+.08)
   }
  }
  lod.userData.survey={length,count,ends,scale,depth,slots}
  for(const near of [true,false]){
   const group=new T.Group()
   for(let v=0;v<2;v++){
    if(!slots[v].length)continue
    const src=source(near,v)
    const m=new T.InstancedMesh(src.geometry,src.material,slots[v].length)
    m.castShadow=near;m.receiveShadow=true
    for(const [index,i] of slots[v].entries()){
     const t=new T.Matrix4().makeScale(step/socket.pitch,scale,depth*(.97+.055*hash2(i,x+1,z)))
     t.elements[1]=(ends[i+1]-ends[i])/socket.pitch
     t.setPosition((i+.5)*step-length/2,(ends[i]+ends[i+1])/2,0)
     m.setMatrixAt(index,t)
     m.setColorAt(index,new T.Color().setScalar(.86+.22*hash2(i,x,z)))
    }
    group.add(m)
   }
   lod.addLevel(group,near?0:navigator.maxTouchPoints?28:42,.09)
  }
  lod.addLevel(new T.Group(),155,.05)
  root.add(lod)
 }
 function fixture(name:string,x:number,z:number,yaw:number,draw:(c:Carver)=>void){
  const lod=new T.LOD()
  lod.name='Ironwild '+name
  lod.position.set(x,height(x,z),z);lod.rotation.y=yaw
  for(const near of [true,false]){
   const c=new Carver(near,211)
   draw(c)
   lod.addLevel(mesh(c),near?0:34,.08)
  }
  lod.addLevel(new T.Group(),132)
  root.add(lod)
 }
 function portal(s:number){
  const x=s*30
  fixture('side gate',x,.5,s*quarter,c=>{
   for(const t of [-1,1]){
    c.pillar(t*3.97)
    c.beam(t*3.96,3.27,t*2.47,4.58,0,.38,.52,finishes.oak)
    for(const side of [0,Math.PI])c.face(side,0,0,()=>{
     c.plate(t*3.97,4.65,.51,.69,.61)
     if(c.near)c.banner(t*4.91,4.02,.98,1.12)
    })
   }
   c.beam(-4.57,4.62,4.57,4.62,0,.68,.84,finishes.oak)
   c.beam(-4.71,5.04,4.71,5.04,0,.19,.94,finishes.weathered)
   for(const side of [0,Math.PI])c.face(side,0,0,()=>c.banner(0,5.54,.57,1.39,true))
  })
  for(let i=-4;i<=4;i++)for(let j=-1;j<=1;j++){
   const a=x+i*.74,b=.5+j*.58+(i%2)*.08
   w.acc(a,b).prim(UNIT.cyl,a,height(a,b)-.044,b,.78,.108,.61,0x977d6c,0,.31+hash2(i,j,s)*.2)
  }
 }
 function install(){
  for(const s of [-1,1]){
   // The old slabs end at z=28. Finish their return over the existing
   // lookout base without extending the barrier across the side road.
   line({x:s*30,z:30,yaw:s*quarter,length:4,name:'corner'})
   const foot=height(s*30,30)
   w.col.addBox(s*30,30,2,.1965,quarter,foot,foot+2.28,MAT_WOOD)
   line({x:s*9.063,z:32.73,yaw:s*quarter,length:2.298,depth:.63,name:'return'})
   portal(s)
   fixture('watch deck',s*27,32,Math.PI,c=>{
    c.face(0,0,2.74,()=>c.platform())
    for(const t of [-1,1]){
     c.beam(t*1.61,1.22,t*.67,3.02,2.76,.23,.27)
     c.plate(t*1.61,3,2.92,.45,.38)
     c.beam(t*1.62,3,t*1.62,4.2,4.28,.24,.25)
    }
    c.beam(-1.88,4.22,1.88,4.22,4.28,.19,.245)
   })
  }
  line({x:-42,z:-33.7,yaw:Math.PI,length:16.5,depth:.52,name:'Academy curtain'})
  line({x:-55.4,z:-20.25,yaw:-quarter,length:23,height:.53,depth:.53,name:'Academy annex'})
  fixture('Academy gallery',-42,-31.64,0,c=>{
   for(const s of [-1,1]){
    for(const t of [-1,1]){
     const x=s*6.69+t*1.22
     c.beam(x,.04,x,7.55,1.22,.36,.36)
     c.plate(x,4.54,1.45,.43,.39)
    }
    c.beam(s*4.93,4.7,0,4.7,.86,.24,.24,finishes.oak)
    c.beam(s*4.93,5.72,0,5.72,.86,.16,.17,finishes.oak)
   }
  })
 }
 return {line,install}
}

