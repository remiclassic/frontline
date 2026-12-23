import { paintAtlas, portraitSuffix } from './WoodlandBark';
import * as T from 'three/webgpu'
import {screenCoordinate,texture,attribute,uv,frontFacing,mix,vec3} from 'three/tsl'
import {treeMat,LOOK} from '../render/Look'

const dir='./wisteria/v1/'
async function load(name){
 const response=await fetch(dir+name+'.bin')
 if(!response.ok)throw Error(name)
 const bytes=await response.arrayBuffer(),view=new DataView(bytes)
 const count=view.getUint32(0,true),size=view.getUint32(4,true)
 if(bytes.byteLength!==8+16*count+size*2)throw Error('Invalid mesh')
 const p=new Float32Array(count*3),n=new Int8Array(count*3),c=new Uint8Array(count*3)
 const tex=new Uint16Array(count*2),motion=new Uint8Array(count*2)
 for(let i=0;i<count;i++){
  const pos=8+16*i
  for(let j=0;j<3;j++){
   p[i*3+j]=view.getInt16(pos+2*j,true)/2700
   n[i*3+j]=view.getInt8(pos+6+j)
   c[i*3+j]=view.getUint8(pos+9+j)
  }
  tex[2*i]=view.getUint16(pos+12,true);tex[2*i+1]=65535-view.getUint16(pos+14,true)
  motion[i*2]=Math.round(255*Math.max(0,p[i*3+1]/10-.23)**2*.67)
  if(tex[2*i+1]>16384||tex[2*i]<21845||tex[2*i]>43690)motion[i*2+1]=Math.round(56*((1-tex[2*i+1]/65535)*4%1))
 }
 const g=new T.BufferGeometry()
 for(const [key,arr,s] of [['position',p,3],['normal',n,3],['color',c,3],['uv',tex,2],['treeMotion',motion,2]])
  g.setAttribute(key,new T.BufferAttribute(arr,s,key!=='position'))
 g.setIndex(new T.BufferAttribute(new Uint16Array(bytes,8+16*count,size),1))
 g.computeBoundingBox();g.computeBoundingSphere()
 g.userData.fading=true
 return paintAtlas(g,'wisteria')
}
function portrait(relief){
 const pos=[],tex=[],indices=[]
 const rows=relief?[[-.32,2.55,0],[1.65,2.2,0],[2.95,6.36,.14],[6.6,6.71,.32],[9.2,5.62,.2],[11.4,3.3,0]]:
 [[-.32,2.55,0],[1.44,2.5,0],[3,6.6,0],[8.8,6.74,0],[11.4,3.45,0]]
 const cols=relief?3:2
 for(const [i,[y,w,z]] of rows.entries())for(let j=0;j<cols;j++){
  const x=(2*j/(cols-1)-1)*w
  pos.push(x,y,x===0?z:0)
  tex.push(.5+x/13.84,.5+(y-5.45)/13.84)
  const k=i*cols+j
  if(i&&j)indices.push(k-cols-1,k-cols,k-1,k-1,k-cols,k)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 g.setAttribute('oakTile',new T.InstancedBufferAttribute(new Float32Array([0,3]),2))
 g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 g.userData.oakPortrait=true;g.userData.multi=true
 return g
}
function distant(map){
 const m=new T.MeshBasicNodeMaterial()
 map.colorSpace=T.SRGBColorSpace
 const t=texture(map,uv().add(attribute('oakTile','vec2')).mul(.25))
 const light=mix(vec3(1),vec3(.08,.14,.26),LOOK.night.clamp(0,1))
 m.colorNode=t.rgb.mul(light);m.maskNode=t.a.greaterThan(.39)
 return m
}

// Each sector owns its tile attributes. Reuse the shared atlas and material.
function sector(meshes,materials,mats,touch){
 const views=new Int8Array(mats.length/16).fill(-1)
 const yaw=Float32Array.from(views,(_,i)=>Math.atan2(mats[16*i+8],mats[16*i+10]))
 // Each band has independent instance data, including on compact devices.
 const near=meshes.map(source=>{
  const g=source.clone()
  g.setAttribute('shadowWeight',new T.InstancedBufferAttribute(new Float32Array(views.length).fill(1),1))
  return g
 })
 const far=[portrait(!touch),portrait(false),portrait(false)]
 for(const g of far)g.setAttribute('oakTile',new T.InstancedBufferAttribute(new Float32Array(2*views.length),2))
 return {
  rangeScale:1.22, fadeShadows,
  geos:[...near,...far],materials,shadow:[true,!touch,false,false,false],grass:false,stagger:true,hysteresis:1.5,
  oakView(i,band,j,a){
   const angle=(Math.atan2(a[16*j+8],a[16*j+10])-yaw[i])*8/Math.PI
   const prev=views[i],delta=angle-prev
   const view=prev>=0&&Math.abs(delta-16*Math.round(delta/16))<.61?prev:(Math.round(angle)+16)%16
   views[i]=view
   far[band-2].attributes.oakTile.setXY(j,view%4,3-Math.floor(view/4))
  }
 }
}
let active
export function pinkReady(touch){return active?.touch===touch}
export function campPink(touch,mats){
 return active?.touch===touch ? sector(active.meshes,active.materials,mats,touch) : undefined
}
export async function preparePink(touch){
 if(active?.touch===touch||new URLSearchParams(location.search).getAll('legacyTree').some(v=>v.split(',').includes('wisteria')))return
 try{
  const loader=new T.TextureLoader()
  const [meshes,paint,small,large]=await Promise.all([
   touch?load('mobile').then(g=>[g,g]):Promise.all([load('play'),load('standard')]),
   loader.loadAsync(dir+(touch?'mobile.webp':'paint.png')),
   loader.loadAsync(dir+'far'+portraitSuffix),
   touch?null:loader.loadAsync(dir+'forest'+portraitSuffix)
  ])
  const m=treeMat.clone(),pigment=texture(paint,uv())
  m.side=T.DoubleSide;m.emissiveNode=null;m.roughness=.96;m.roughnessNode=null
  m.maskNode=pigment.a.greaterThan(.46).and(frontFacing.or(uv().y.greaterThan(.25)).or(uv().x.lessThan(1/3)).or(uv().x.greaterThan(2/3)))
  m.colorNode=treeMat.colorNode.mul(pigment.rgb.pow(1.18).mul(1.73))
  // Interleaved gradient noise is fixed to the light's texels. All
  // overlapping leaves use the same threshold at each shadow pixel.
  const xy=screenCoordinate.xy.floor()
  const threshold=xy.x.mul(.06711056).add(xy.y.mul(.00583715)).fract().mul(52.982).fract()
  m.maskShadowNode=m.maskNode.and(attribute('shadowWeight','float').greaterThan(threshold))
  const far=distant(small)
  active={touch,meshes,materials:[m,m,large?distant(large):far,far,far]}
 }catch(error){console.warn('Pink Wisteria unavailable, using original trees',error)}
}

// The final casting band reaches zero before either direction of the switch.
function fadeShadows(g,cam,range){
 const last=g.levels.shadow[1]?1:0
 const limit=range*(last===0?.55:1.06)*g.levels.rangeScale
 const stop=limit-g.levels.hysteresis-1
 let a=0,b=0
 for(let i=0;i<g.n;i++){
  const band=g.membership[i]
  if(band<0||band>last)continue
  const slot=g.slots?g.slots[i]:band===0?a++:b++
  const attr=g.meshes[band].geometry.attributes.shadowWeight
  const distance=Math.hypot(g.xz[2*i]-cam.x,g.xz[2*i+1]-cam.z,g.mats[16*i+13]+4-cam.y)*g.distanceFactor[i]
  const t=band===last?Math.max(0,Math.min(1,(stop-distance)/(.34*limit))):1
  const weight=Math.fround(t*t*(3-2*t))
  if(weight!==attr.getX(slot)){attr.setX(slot,weight);attr.needsUpdate=true}
 }
}
