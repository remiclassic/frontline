import {fitNeck,covers,style} from './surface'
import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {goggles,speakingHead} from './src/render/creatures/Faces'
import {once,both} from './src/render/creatures/Fox'
import {characterKit} from './src/render/creatures/Species'
import {coats} from './src/core/Captain'
import {DEFAULT_LOOK} from './src/core/Career'
const cache=new Map(),get=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k)}
const raw=()=>get('raw',async()=>(await new GLTFLoader().loadAsync('/source.glb')).scene)
async function tex(k){
 return get(k,async()=>{let t=await new T.TextureLoader().loadAsync('/textures/'+k+'.webp');t.flipY=false;if(k.startsWith('0'))t.colorSpace=T.SRGBColorSpace;return t})
}
function paint(g,coat,pattern){
 const c=coats[coat],a=g.attributes.position,v=[]
 for(let i=0;i<a.count;i++){
 const x=Math.abs(a.getX(i)),y=a.getY(i),z=a.getZ(i)
 let col=new T.Color(0xffffff)
 if((z>-.109||y>.153)&&y>0){
 if(c)col.lerp(new T.Color(c.fur).multiplyScalar(2.1),.72)
 if(({striped:Math.sin(142*z+40*y)>.5,brindle:Math.sin(203*x+81*z+4*Math.cos(60*y))>.36,mask:y>.115&&y<.178&&z<0,spotted:Math.sin(134*z)*Math.cos(137*y)>.63,piebald:x+y+.04*Math.sin(z*71)>.248})[pattern]){
 if(pattern==='piebald')col.setRGB(2,2.4,3);else col.multiplyScalar(.38)
 }}
 v.push(...col.toArray())
 }
 g.setAttribute('color',new T.Float32BufferAttribute(v,3))
}
async function model(mode,l,coat,pattern){
 if(mode==='S'){
 const o=(await get('seven',async()=>(await new GLTFLoader().loadAsync('/Rivet07.glb')).scene)).clone()
 o.rotation.y=Math.PI;o.scale.setScalar(.365);o.position.set(0,.034,.006);return o}
 if(mode==='B'){const o=(await raw()).clone();o.rotation.y=Math.PI;o.scale.setScalar(.365);o.position.set(0,.034,.006);return o}
 const base=await get('base'+l,async()=>(await new GLTFLoader().loadAsync('/fit05/L'+l+'.glb')).scene)
 const o=base.clone(),d=mode==='D'
 let map,normalMap=null
 if(d){map=await tex(l<2?'0-1024':'0-512');if(l===0)normalMap=await tex('2-1024')}
 else (await get('prior',async()=>(await new GLTFLoader().loadAsync('/prior.glb')).scene)).traverse(n=>{if(n.material?.map)({map,normalMap}=n.material)})
 o.traverse(n=>{
 if(!n.isMesh)return
 if(n.material.name.startsWith('Mouth')){n.material=get('liner',()=>new T.MeshBasicMaterial({color:0x331b20,side:T.DoubleSide}));return}
 const eye=n.name.startsWith('Eye'),custom=!eye&&(coat!=='natural'||pattern!=='plain')
 if(custom){n.geometry=n.geometry.clone();paint(n.geometry,coat,pattern)}
 n.material=get([map.uuid,!!normalMap,eye,custom].join(),()=>style(new T.MeshStandardMaterial({map,normalMap,normalScale:new T.Vector2(.42,.42),roughness:eye?.48:.92,metalness:0,vertexColors:custom})))
 })
 return o
}
function gear(hat){
 return get('hat'+hat,()=>{
 const g=once('v2Goggles',a=>goggles(a,false,both)).clone().scale(.00116,.00115,.00105)
 if(hat==='standard'||hat==='lower'){
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
 const x=p.getX(i),y=p.getY(i),z=p.getZ(i),rear=T.MathUtils.smoothstep(z,-.069,.068)
 const low=hat==='lower'?1-rear:0
 p.setXYZ(i,x*(1-.105*rear),y-(.033+(y-.272)*.26)*low-.022*rear-.021*Math.exp(-((z+.002)**2)/.0023),z*(1-(.135+.1*T.MathUtils.smoothstep(Math.abs(x),.015,.092))*rear)-.009*low)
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
export async function attach(r,mode,l=0,{coat='natural',pattern='plain',helmet='standard',glasses=true}={}){
 if(mode==='A'){
 r.head.geometry=speakingHead('otter',r.head.geometry);r.head.updateMorphTargets()
 return {sync:({jaw})=>{if(r.head.morphTargetInfluences)r.head.morphTargetInfluences[0]=jaw}}
 }
 if(!['standard','cap','beret','boonie','visor'].includes(helmet))throw Error('Native head sculpt required')
 const o=(await get([mode,l,coat,pattern].join(),()=>model(mode,l,coat,pattern))).clone(),eyes=[],parts=[]
 if(mode!=='B')for(const k of [...(glasses?[helmet==='standard'?'standard':'lower']:[]),...(helmet==='standard'?[]:[helmet])])o.add(new T.Mesh(gear(k),r.head.material))
 o.traverse(n=>{if(n.name.startsWith('Eye'))eyes.push(n);if(n.morphTargetDictionary)parts.push(n)})
 for(const n of [r.head,r.expression,r.lids,...r.ears])n.layers.mask=0
 r.head.add(o)
 if(mode==='S'){
 fitNeck(r)
 return {o,eyes,parts,sync({gaze,brow}){
 for(const e of eyes)e.rotation.y=gaze
 const values=window.speechPose()
 values.Brow=Math.max(values.Brow||0,brow)
 for(const n of parts)for(const [k,i] of Object.entries(n.morphTargetDictionary))n.morphTargetInfluences[i]=values[k]||0
 }}}
 if(helmet!=='standard'&&mode!=='B')for(const part of parts){
 const src=part.geometry
 part.geometry=get('tuck'+src.uuid,()=>{
 const g=src.clone(),a=g.attributes.position
 for(let i=0;i<a.count;i++){
 const x=Math.abs(a.getX(i)),y=a.getY(i)+.034
 const ear=T.MathUtils.smoothstep(x,.064,.095)
 a.setY(i,a.getY(i)-.017*ear*T.MathUtils.smoothstep(y,.165,.248))
 }
 return g
 })
 }
 const lid=mode==='B'?null:covers(eyes,coats[coat]);if(lid)fitNeck(r)
 return {o,eyes,parts,sync({jaw=0,gaze=0,brow=0,speed=0}){
 if(mode==='B')return
 const Blink=r.lids.visible?r.lids.scale.y:0
 for(const e of eyes){e.rotation.y=gaze+4*r.expression.rotation.y;lid.value=Blink}
 const ear=i=>Math.min(1,Math.abs(r.ears[i].rotation.x+.12)*1.7)
 const values={Blink,Jaw:jaw,Brow:brow+(r.expression.scale.y-1)*5,EarL:ear(1)*(helmet==='standard'?1:.65),EarR:ear(0)*(helmet==='standard'?1:.65),Whiskers:Math.min(1,speed*.095+jaw*.45)}
 for(const n of parts)for(const [k,i] of Object.entries(n.morphTargetDictionary))n.morphTargetInfluences[i]=values[k]??0
 }}
}
export async function stage(){
 const gpu=new URLSearchParams(location.search).has('gpu'),renderer=new T.WebGPURenderer({forceWebGL:!gpu,antialias:true})
 await renderer.init();document.body.prepend(renderer.domElement)
 const scene=new T.Scene(),key=new T.DirectionalLight(0xffedd6,2),rim=new T.DirectionalLight(0xb1daff,2.3)
 key.position.set(-3,5,-4);rim.position.set(2,3,4)
 scene.add(key,rim,new T.HemisphereLight(0xfffaff,0xb8c1d1,1.56));scene.background=new T.Color(0x293843)
 const {gl,device}=renderer.backend
 const api=gl?'WebGL2':'WebGPU',a=device?.adapterInfo
 return {renderer,scene,api,hardware:gl?gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL):[a?.vendor,a?.architecture,a?.description,a?.device]}
}










