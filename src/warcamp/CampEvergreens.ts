import {Euler,Matrix4,Quaternion,Vector3,type Group} from 'three/webgpu'
import {hash2} from '../core/math'
import type {VegLod} from '../render/VegLod'
import {growth,type Growth} from '../world/CrownGrowth'
import {crownpine} from '../world/Crownpine'
import {crownpineMaterial} from '../world/CrownpineMaterial'

const conifers=['crownpine','fir','pine','cedar','snowpine','larch']

// Keep the authored planters and sight lines. Use a stable position hash
// elsewhere so adding one tree never reshuffles the rest of the valley.
export function campHabit(kind:string,x:number,y:number,z:number,size:number):Growth {
  if(kind==='crownpine')return 'mature'
  if(size<.6)return 'young'
  const pick=hash2(Math.round(x*11),Math.round(z*11),904)
  if(Math.abs(x)<30 && Math.abs(z)<32)return z>20 ? (x<0?'slender':'mature') : 'slender'
  if(y>17||kind==='snowpine')return pick<.55?'mountain':pick<.82?'windswept':'elder'
  if(size>1.52 && Math.abs(x)>76 && pick<.32)return 'hero'
  if(size<1 && pick<.54)return 'young'
  if(kind==='cedar'||size>1.48)return pick<.58?'broad':pick<.83?'dense':'elder'
  if(Math.abs(z)>105||Math.abs(x)>132)return pick<.33?'mountain':pick<.56?'windswept':'slender'
  return pick<.36?'dense':pick<.61?'mature':pick<.86?'slender':'elder'
}

// Consume only evergreen records. The world builder still owns placement,
// terrain, collision and the standard distance/visibility update.
export function addCampEvergreens(inst:Record<string,number[]>,veg:VegLod,group:Group,
  height:(x:number,z:number)=>number,compact:boolean){
  const batches=new Map<Growth,number[]>()
  for(const kind of conifers){
    const data=inst[kind]
    if(!data)continue
    for(let i=0;i<data.length;i+=9){
      const [x,y,z,size,sy,rotation,r,g,b]=data.slice(i,i+9)
      const habit=campHabit(kind,x,y,z,size)
      let batch=batches.get(habit)
      if(!batch)batches.set(habit,batch=[])
      // The old valley trees had narrower crowns than the courtyard pilot.
      const width=kind==='crownpine'?1:habit==='young'?.94:habit==='hero'?.68:.78
      const rise=habit==='hero'?.78:habit==='slender'?.88:habit==='young'&&size<.6?1.28:1
      const angle=habit==='windswept' ? -.55+.5*Math.sin(rotation) : rotation
      batch.push(x,y,z,size,sy*rise,angle,r,g,b,width)
    }
    delete inst[kind]
  }
  const m=new Matrix4(),p=new Vector3(),q=new Quaternion(),e=new Euler(),scale=new Vector3()
  for(const [habit,data] of batches){
    const seed=habit==='mature'?66:66+Object.keys(growth).indexOf(habit)
    const level=(i:number)=>crownpine(i,{habit,seed,v4:true})
    const close=level(1)
    const geos=[compact?close:level(0),close,level(2),level(3),level(4)]
    const levels={geos,shadow:[true,!compact,false,false,false],grass:false,stagger:true,hysteresis:1.5,rangeScale:1}
    const n=data.length/10,mats=new Float32Array(n*16),cols=new Float32Array(n*3)
    for(let j=0;j<n;j++){
      const i=j*10,x=data[i],y=data[i+1],z=data[i+2],s=data[i+3],w=s*data[i+9]
      const spread=hash2(Math.floor(x*5),Math.floor(z*5),321)-.5
      const step=s*.86
      const grade=Math.hypot(height(x+step,z)-height(x-step,z),height(x,z+step)-height(x,z-step))
      const burial=Math.min(.23*s,Math.max(0,grade*.32-.045))
      q.setFromEuler(e.set(0,data[i+5],.085*spread,'YXZ'))
      m.compose(p.set(x,y-burial,z),q,scale.set(w*(1+.46*spread),s*data[i+4],w*(1-.28*spread))).toArray(mats,j*16)
      cols[j*3]=data[i+6]*(1+.43*spread)
      cols[j*3+1]=data[i+7]*(1+.17*spread)
      cols[j*3+2]=data[i+8]*(1-.18*spread)
    }
    for(const mesh of veg.add(levels,mats,cols,crownpineMaterial(),true)){
      mesh.userData.veg='crownpine'
      mesh.userData.habit=habit
      mesh.userData.inkProp=.05
      mesh.material=crownpineMaterial(mesh.userData.vegLevel)
      group.add(mesh)
    }
  }
}
