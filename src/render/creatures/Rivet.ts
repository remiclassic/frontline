import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {goggles} from './Faces'
import {once,both} from './Fox'
import {characterKit} from './Species'

import {DEFAULT_LOOK} from '../../core/Career'
import {RivetLook,fittedGear,wearsGoggles} from './RivetLook'
import {defaults,type Appearance} from '../../core/Captain'
import {SpeechTrack,shapes} from './SpeechTrack'
const cache=new Map<string,T.BufferGeometry>(),get=(k:string,f:()=>T.BufferGeometry)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k)!}
function gear(hat:string){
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
 const kit=(helmet:string)=>characterKit('otter',0,'nwc',false,{...DEFAULT_LOOK,helmet}).head
 const start=kit('standard').attributes.position.count,h=kit(hat),out=new T.BufferGeometry()
 for(const [k,v] of Object.entries(h.attributes))out.setAttribute(k,new T.BufferAttribute(v.array.slice(start*v.itemSize),v.itemSize,v.normalized))
 if(!out.attributes.position.count)throw Error('No hat mesh '+hat)
  out.scale(1.14,1,1.07).translate(0,.021,0)
 const v=out.attributes.position
 for(let i=0;i<v.count;i++)v.setY(i,v.getY(i)-.018*T.MathUtils.smoothstep(v.getZ(i),-.075,.105))
 out.computeVertexNormals();return out
 })
}
const neckCache=new WeakMap<T.BufferGeometry,T.BufferGeometry>()
export function fitNeck(cloth:T.Mesh){
 const src=cloth.geometry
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
 cloth.geometry=neckCache.get(src)!
}

// A Captain's chosen facial details always take precedence over the stock sculpt.
const faceOptions=['gender','face','whiskers','coat','secondary','pattern','marking','left','right','ears','cheeks','hood','notch','scar','earring','eyewear','tuft','ornament','keepsake'] as const
export function stockFace(style?:Appearance){
 return !style || (style.species==='otter' && faceOptions.every(k=>style[k]===undefined||style[k]===defaults[k]))
}
let template:Promise<T.Group>|undefined
function load(){
 return template??=new GLTFLoader().loadAsync('/Rivet07.glb').then(({scene})=>{
   const dict:Record<string,number>={}
   scene.traverse(n=>Object.assign(dict,(n as T.Mesh).morphTargetDictionary))
   if(![...shapes,'Blink','Half','Brow','Frown','Jaw'].every(k=>k in dict))throw Error('Missing speech shapes')
   return scene
 }).catch(e=>{template=undefined;throw e})
}

export class Rivet {
 readonly ready:Promise<void>
 readonly speech=new SpeechTrack()
 activity(t:number,reduced:boolean,active:boolean){
   this.update(false,active?(reduced?.15:.24+.12*Math.sin(t*23)+.06*Math.sin(t*41)):0)
 }
 private look=new RivetLook()
 private customGear?:T.BufferGeometry
 private disposed=false
 private near=true
 private model?:T.Group
 private parts:T.Mesh[]=[]
 private eyes:T.Object3D[]=[]
 private native:T.Mesh[]
 private original?:T.BufferGeometry
 private fitted?:T.BufferGeometry
 constructor(private head:T.Mesh,private expression:T.Mesh,private lids:T.Mesh,ears:T.Mesh[],private cloth:T.Mesh,hat:string,style?:Appearance){
   this.native=[head,expression,lids,...ears]
   for(const m of this.native)m.userData.rivetPart=true
   this.ready=load().then(base=>{
     if(this.disposed)return
     const model=base.clone()
     model.rotation.y=Math.PI
     model.scale.setScalar(.365)
     model.position.set(0,.034,.006)
     model.traverse(n=>{if((n as T.Mesh).isMesh)n.castShadow=head.castShadow})
     const group=new T.Group()
     group.name='Rivet07'
     group.add(model)
     this.look.apply(model,group,hat,stockFace(style)?undefined:style,head.material)
     const pieces:T.BufferGeometry[]=[]
     if(wearsGoggles(hat,style))pieces.push(gear(hat==='standard'?'standard':'lower'))
     if(['cap','boonie','beret','visor'].includes(hat))pieces.push(gear(hat))
     else if(hat!=='standard'){
       this.customGear=fittedGear(hat,style?.eyewear)
       if(!this.customGear)throw Error('Unrecognized headgear')
       pieces.push(this.customGear)
     }
     for(const geometry of pieces){
       const piece=new T.Mesh(geometry,head.material)
       piece.castShadow=head.castShadow
       group.add(piece)
     }
     group.traverse(n=>{
       n.userData.rivetPart=true
       if(n.name.startsWith('Eye'))this.eyes.push(n)
       if((n as T.Mesh).morphTargetDictionary)this.parts.push(n as T.Mesh)
     })
     this.model=group
     head.add(group)
     this.detail(this.near)
     this.update(false)
   }).catch(e=>{
     this.dispose()
     console.warn('Using native Rivet',e)
   })
 }
 detail(near:boolean){
   this.near=near
   if(!this.model)return
   this.model.visible=near
   for(const m of this.native)m.layers.mask=near?0:1
   if(!near&&this.original&&this.cloth.geometry===this.fitted)this.cloth.geometry=this.original
 }
 update(dead:boolean,jaw=0){
   if(dead)this.speech.stop()
   if(!this.model||!this.near||this.disposed)return
   if(this.cloth.geometry!==this.fitted){
     this.original=this.cloth.geometry
     fitNeck(this.cloth)
     this.fitted=this.cloth.geometry
   }
   for(const eye of this.eyes)eye.rotation.y=T.MathUtils.clamp(this.expression.rotation.y,-.18,.18)
   const lid=T.MathUtils.clamp(this.lids.visible?this.lids.scale.y:0,0,1)
   const brow=(this.expression.scale.y-1)*5
   const values:Record<string,number>={
     Blink:Math.max(0,2*lid-1),Half:1-Math.abs(2*lid-1),
     Brow:T.MathUtils.clamp(brow,0,1),Frown:T.MathUtils.clamp(-brow,0,1),
     ...(dead?{}:this.speech.sample()??{Jaw:jaw})
   }
   for(const m of this.parts)for(const [k,i] of Object.entries(m.morphTargetDictionary!))
      m.morphTargetInfluences![i]=values[k]??0
 }
 dispose(){
   if(this.disposed)return
   this.disposed=true
   this.speech.stop()
   this.detail(false)
   this.model?.removeFromParent()
   this.look.dispose()
   this.customGear?.dispose()
   this.model=undefined
   this.parts=[];this.eyes=[]
 }
}
