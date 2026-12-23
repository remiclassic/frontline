import {paintAtlas, portraitSuffix} from './WoodlandBark'
import * as T from 'three/webgpu'
import {vec2,texture,attribute,uv,screenCoordinate,mix,vec3,frontFacing} from 'three/tsl'
import {LOOK,treeMat} from '../render/Look'

const dir='./maple/refined/'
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
   p[i*3+j]=view.getInt16(pos+2*j,true)/2850
   n[i*3+j]=view.getInt8(pos+6+j)
   c[i*3+j]=view.getUint8(pos+9+j)
  }
  tex[2*i]=view.getUint16(pos+12,true);tex[2*i+1]=65535-view.getUint16(pos+14,true)
  motion[i*2]=Math.round(255*Math.max(0,p[i*3+1]/10-.23)**2*.67)
  if(tex[2*i+1]>16384||tex[2*i]<32768)motion[i*2+1]=Math.round(56*((1-tex[2*i+1]/65535)*4%1))
 }
 const g=new T.BufferGeometry()
 for(const [key,arr,s] of [['position',p,3],['normal',n,3],['color',c,3],['uv',tex,2],['treeMotion',motion,2]])
  g.setAttribute(key,new T.BufferAttribute(arr,s,key!=='position'))
 g.setIndex(new T.BufferAttribute(new Uint16Array(bytes,8+16*count,size),1))
 g.computeBoundingBox();g.computeBoundingSphere()
 g.userData.fading=true
 return paintAtlas(g,'maple')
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
 g.userData.oakPortrait=true;g.userData.multi=true;g.userData.maple32=true
 return g
}
function distant(map){
 const m=new T.MeshBasicNodeMaterial()
 map.colorSpace=T.SRGBColorSpace
 const t=texture(map,uv().add(attribute('oakTile','vec2')).mul(vec2(.125,.25)))
 m.colorNode=t.rgb.mul(1.072).mul(mix(vec3(1),vec3(.08,.14,.26),LOOK.night.clamp(0,1)));m.maskNode=t.a.greaterThan(.39)
 return m
}


// Reuse the approved pigment, leaf mask and vertex AO. A cool diffuse
// fill restores the lit planes without lifting every shadow to one value.
function nightMaple(lib,touch=false){
 const night=LOOK.night.clamp(0,1)
 const near=lib.material(0,touch)
 const bark=uv().y.lessThan(.25).and(uv().x.greaterThan(.5))
 const fill=bark.select(vec3(.056,.093,.146),vec3(.029,.058,.084))
 near.emissiveNode=near.colorNode.mul(fill).mul(night)
 for(const m of new Set([lib.material(2,touch),lib.material(3,touch)])){
  m.colorNode=m.colorNode.mul(vec3(1).add(night.mul(vec3(.28,.32,.26))))
 }
}

async function library(compact){
 const loader=new T.TextureLoader()
 const [meshes,atlas,forest,small]=await Promise.all([
   compact?load('mobile').then(g=>[g,g]):Promise.all([load('play'),load('standard')]),
   loader.loadAsync(dir+(compact?'mobile.webp':'paint.png')),
   !compact&&loader.loadAsync(dir+'forest'+portraitSuffix),
   loader.loadAsync(dir+'far'+portraitSuffix)
 ])
 const m=treeMat.clone(),pigment=texture(atlas,uv())
 m.side=T.DoubleSide;m.emissiveNode=null;m.roughness=.96;m.roughnessNode=null
 m.maskNode=pigment.a.greaterThan(.46).and(frontFacing.or(uv().y.greaterThan(.25)).or(uv().x.lessThan(.5)))
 m.colorNode=treeMat.colorNode.mul(pigment.rgb.pow(1.18).mul(1.73))
 const xy=screenCoordinate.xy.floor()
 const threshold=xy.x.mul(.06711056).add(xy.y.mul(.00583715)).fract().mul(52.982).fract()
 m.maskShadowNode=m.maskNode.and(attribute('shadowWeight','float').greaterThan(threshold))
 const far=distant(small)
 const materials=[m,m,forest?distant(forest):far,far,far]
 const lib={material:i=>materials[i],geo:i=>i<2?meshes[i].clone():portrait(i===2)}
 nightMaple(lib,compact)
 return lib
}
let lib
export async function prepareMaple(compact){
 try {lib=await library(compact)}
 catch(error){lib=undefined;console.warn('Maple unavailable, using field maples',error)}
}
export function mapleReady(){return !!lib}
export function campMaple(touch,mats){
 const views=new Int8Array(mats.length/16).fill(-1)
 const yaw=Float32Array.from(views,(_,i)=>Math.atan2(mats[16*i+8],mats[16*i+10]))
 const geos=[0,1,2,3,4].map(i=>lib.geo(i,touch))
 const materials=geos.map((_,i)=>lib.material(i,touch))
 for(const g of geos.slice(0,2))g.setAttribute('shadowWeight',new T.InstancedBufferAttribute(new Float32Array(views.length).fill(1),1))
 for(const g of geos.slice(2))g.setAttribute('oakTile',new T.InstancedBufferAttribute(new Float32Array(2*views.length),2))
 return {
  rangeScale:1,fadeShadows,geos,materials,shadow:[true,!touch,false,false,false],grass:false,stagger:true,hysteresis:1.5,
  oakView(i,band,j,a){
   const angle=(Math.atan2(a[16*j+8],a[16*j+10])-yaw[i])*16/Math.PI
   const prev=views[i],delta=angle-prev
   const view=prev>=0&&Math.abs(delta-32*Math.round(delta/32))<.61?prev:(Math.round(angle)+32)%32
   views[i]=view
   geos[band].attributes.oakTile.setXY(j,view%8,3-Math.floor(view/8))
  }
 }
}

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
