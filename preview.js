import {fitNeck} from './surface'
import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {goggles} from './src/render/creatures/Faces'
import {once,both} from './src/render/creatures/Fox'
import {characterKit} from './src/render/creatures/Species'

import {DEFAULT_LOOK} from './src/core/Career'
const cache=new Map(),get=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k)}
function gear(hat){
 return get('hat'+hat,()=>{
 const g=once('v2Goggles',a=>goggles(a,false,both)).clone().scale(.00116,.00115,.00105)
 if(hat==='standard'||hat==='lower'){
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
 const x=p.getX(i),y=p.getY(i),z=p.getZ(i),rear=T.MathUtils.smoothstep(z,-.069,.068)
 const low=hat==='lower'?1-rear:0
 p.setXYZ(i,x*(1-.085*rear),y-(.033+(y-.272)*.26)*low-.022*rear-.021*Math.exp(-((z+.002)**2)/.0023),z*(1-(.085+.08*T.MathUtils.smoothstep(Math.abs(x),.015,.092))*rear)-.009*low)
 }
 g.computeVertexNormals();return g
 }
 const kit=helmet=>characterKit('otter',0,'nwc',false,{...DEFAULT_LOOK,helmet}).head
 const start=kit('standard').attributes.position.count,h=kit(hat),out=new T.BufferGeometry()
 for(const [k,v] of Object.entries(h.attributes))out.setAttribute(k,new T.BufferAttribute(v.array.slice(start*v.itemSize),v.itemSize,v.normalized))
 if(!out.attributes.position.count)throw Error('No hat mesh '+hat)
  out.scale(1.14,1,1.07).translate(0,.021,0)
 const v=out.attributes.position
 for(let i=0;i<v.count;i++)v.setY(i,v.getY(i)-.018*T.MathUtils.smoothstep(v.getZ(i),-.075,.105))
 out.computeVertexNormals();return out
 })
}
export async function mount(r,look){
 const q=new URLSearchParams(location.search),hat=look?.helmet||'standard'
 if(q.has('native')||!['standard','cap','beret','boonie','visor'].includes(hat))return
 const model=(await get('seven',async()=>(await new GLTFLoader().loadAsync('/Rivet07.glb')).scene)).clone()
 model.rotation.y=Math.PI;model.scale.setScalar(.365);model.position.set(0,.034,.006);const o=new T.Group();o.add(model)
 for(const k of [...(q.has('bare')?[]:[hat==='standard'?'standard':'lower']),...(hat==='standard'?[]:[hat])])o.add(new T.Mesh(gear(k),r.head.material))
 const parts=[],eyes=[]
 o.traverse(n=>{if(n.name.startsWith("Eye"))eyes.push(n);if(n.morphTargetDictionary)parts.push(n)})
 const original=r.spine.children[0].geometry,base=[model]
 if(q.has("qa"))r.tryHat=k=>{
   for(const m of [...o.children])if(!base.includes(m))o.remove(m)
   if(k==='native'){
    o.visible=false;r.spine.children[0].geometry=original
    for(const m of [r.head,r.expression,r.lids,...r.ears])m.layers.enable(0)
   }else if(k!=='bare')for(const item of ['lower',k])o.add(new T.Mesh(gear(item),r.head.material))
 }
 fitNeck(r)
 for(const n of [r.head,r.expression,r.lids,...r.ears])n.layers.mask=0
 r.head.add(o)
 r.r07=o
 const fitted=r.spine.children[0].geometry
 r.faceUpdate=()=>{
 if(!o.visible)return
 if(r.spine.children[0].geometry===original)r.spine.children[0].geometry=fitted
 for(const e of eyes)e.rotation.y=T.MathUtils.clamp(r.expression.rotation.y,-.18,.18)
 const lid=T.MathUtils.clamp(r.lids.visible?r.lids.scale.y:0,0,1)
 for(const n of parts){
 const i=n.morphTargetDictionary.Blink
 if(i!=null)n.morphTargetInfluences[i]=Math.max(0,2*lid-1)
 const h=n.morphTargetDictionary.Half
 if(h!=null)n.morphTargetInfluences[h]=1-Math.abs(2*lid-1)
 }}
}




