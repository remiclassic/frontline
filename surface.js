import * as T from 'three/webgpu'
import {positionLocal,uniform,texture,mix,color,smoothstep,float,normalFlat,normalView,normalMap,vec2} from 'three/tsl'
const neckCache=new WeakMap()
export function fitNeck(r){
 const cloth=r.spine.children[0],src=cloth.geometry
 if(!neckCache.has(src)){
  const g=src.clone(),a=g.attributes.position
  let count=0
  for(let i=0;i<a.count;i+=3){
   const vs=[i,i+1,i+2]
   if(!vs.every(j=>Math.abs(a.getY(j)-.64)<.0001||Math.abs(a.getY(j)-.515)<.0001)||!vs.some(j=>Math.abs(a.getY(j)-.64)<.0001))continue
   for(const j of vs){
    const top=a.getY(j)>.6
    if(top)a.setXYZ(j,a.getX(j)*.48,.632,(a.getZ(j)+.012)*.39)
    else a.setXYZ(j,a.getX(j)*.72,.515,a.getZ(j)*.66)
   }
   count++
  }
  g.userData.rings=count;neckCache.set(src,g)
 }
 cloth.geometry=neckCache.get(src)
}
export function covers(eyes,coat){
 const lid=uniform(0)
 for(const e of eyes){
 const m=new T.MeshStandardNodeMaterial(),p=positionLocal
 const curve=p.x.mul(.8).sub(p.z.mul(Math.sign(e.position.x)*.6))
 const y=p.y.add(.004).sub(curve.pow2().mul(4))
 const upper=float(1).sub(lid).mul(.042),lower=float(1).sub(lid).mul(-.032)
 const edge=y.sub(upper).max(lower.sub(y))
 const cover=smoothstep(-.0007,.0004,edge)
 const line=smoothstep(.0004,.0026,edge)
 const fur=color(new T.Color(0xab6840).lerp(new T.Color(coat?.fur??0x975028),.6))
 m.colorNode=mix(texture(e.material.map).rgb,mix(color(0x321d19),fur,line),cover)
 m.roughnessNode=mix(float(.48),float(.96),cover)
 e.material=m
 }
 return lid
}
export function style(m){
 const n=new T.MeshStandardNodeMaterial()
 n.map=m.map;n.vertexColors=m.vertexColors;n.roughness=.96
 n.normalNode=mix(m.normalMap?normalMap(texture(m.normalMap),vec2(.18,.18)):normalView,normalFlat,.55).normalize()
 return n
}

