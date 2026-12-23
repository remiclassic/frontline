import { paintAtlas, portraitSuffix } from '../src/world/WoodlandBark';
// Review-only runtime. One geometry per band, one active band per instance.
import * as T from 'three/webgpu'
import {vec2,texture,attribute,uv,screenCoordinate,uniform,mix,vec3,frontFacing} from 'three/tsl'
import {LOOK} from '../src/render/Look'
import {VegLod} from '../src/render/VegLod'
import {paintedMaster} from './oak8c-paint'
const dir='/docs/maple-refined/'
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
// A world-space tree can cross a band before its neighbours. Apply the
// shadow test only in the shadow pass, never to the painted silhouette.
let compactShadow=false
export function shadowProfile(enabled,compact=false){compactShadow=compact}
function distant(map){
 const m=new T.MeshBasicNodeMaterial()
 map.colorSpace=T.SRGBColorSpace
 const t=texture(map,uv().add(attribute('oakTile','vec2')).mul(vec2(.125,.25)))
 m.colorNode=t.rgb.mul(1.072).mul(mix(vec3(1),vec3(.08,.14,.26),LOOK.night.clamp(0,1)));m.maskNode=t.a.greaterThan(.39)
 return m
}
export class ReviewLod extends VegLod{
 add(levels,mats,...args){
  const batch=super.add(levels,mats,...args)
  if(levels.geos[2]?.userData.multi){
   const g=this.groups.at(-1)
   g.fading=!!levels.geos[0].userData.fading
   if(g.fading)for(const m of batch.slice(0,2)){
    m.geometry.setAttribute('shadowWeight',new T.InstancedBufferAttribute(new Float32Array(g.n).fill(1),1))
   }
   g.views=new Int8Array(g.n).fill(-1)
   g.azimuth=Float32Array.from(g.views,(_,i)=>Math.atan2(mats[16*i+8],mats[16*i+10]))
   for(const m of batch.slice(2)){
    m.geometry=m.geometry.clone()
    m.geometry.setAttribute('oakTile',new T.InstancedBufferAttribute(new Float32Array(2*g.n),2))
   }
  }
  return batch
 }
 update(dt,cam,force=false){
  this.written=0
  super.update(dt,cam,force)
  // Refresh weights continuously when moving between sector sorts.
  if(!force&&!this.written&&this.fadeEye?.equals(cam)&&this.fadeCompact===compactShadow)return
  this.fadeEye??=new T.Vector3()
  this.fadeEye.copy(cam)
  this.fadeCompact=compactShadow
  for(const g of this.groups){
   if(!g.fading||g.stale||(!g.counts[0]&&!g.counts[1]))continue
   const last=compactShadow?0:1
   const limit=this.r.near*(compactShadow?.55:1.06)*this.projection*(g.levels.rangeScale??1)
   const stop=limit-(g.levels.hysteresis??0)-1
   if(this.written||force||!g.casters){
    g.casters=[]
    const count=[0,0]
    for(let i=0;i<g.n;i++){
     const band=g.membership[i]
     if(band===0||band===1)g.casters.push({i,band,slot:count[band]++})
    }
   }
   for(const {i,band,slot} of g.casters){
    if(band>last)continue
    const attr=g.meshes[band].geometry.attributes.shadowWeight
    const distance=Math.hypot(g.xz[2*i]-cam.x,g.xz[2*i+1]-cam.z,g.mats[16*i+13]+4-cam.y)*g.distanceFactor[i]
    const t=band===last?Math.max(0,Math.min(1,(stop-distance)/(.34*limit))):1
    const weight=Math.fround(t*t*(3-2*t))
    if(weight!==attr.getX(slot)){attr.setX(slot,weight);attr.needsUpdate=true}
   }
  }
  if(!this.written)return
  for(const g of this.groups){
   if(!g.views||g.stale)continue
   const cursor=[0,0,0,0,0]
   for(let i=0;i<g.n;i++){
    const band=g.membership[i]
    if(band<2)continue
    const m=g.meshes[band],j=cursor[band]++,a=m.instanceMatrix.array
    const count=m.geometry.userData.maple32?32:16,cols=count/4
    const angle=(Math.atan2(a[16*j+8],a[16*j+10])-g.azimuth[i])*count/(2*Math.PI)
    const prev=g.views[i],delta=angle-prev
    const view=prev>=0&&Math.abs(delta-count*Math.round(delta/count))<.61?prev:(Math.round(angle)+count)%count
    g.views[i]=view
    m.geometry.attributes.oakTile.setXY(j,view%cols,3-Math.floor(view/cols))
   }
   for(const m of g.meshes.slice(2))if(m.count)m.geometry.attributes.oakTile.needsUpdate=true
  }
 }
}
// Studio comparisons request both profiles. Single profile scenes only
// fetch the assets they can display.
export async function library(bake=false,profile='both'){
 const desktop=profile!=='mobile',compact=profile!=='desktop'
 const loader=new T.TextureLoader()
 const [play,standard,mobile,full,small,...portraits]=await Promise.all([
  desktop&&load('play'),desktop&&load('standard'),compact&&load('mobile'),
  desktop&&loader.loadAsync(dir+'paint.png'),compact&&loader.loadAsync(dir+'mobile.webp'),
  desktop&&!bake&&loader.loadAsync(dir+'forest'+portraitSuffix),!bake&&loader.loadAsync(dir+'far'+portraitSuffix)])
 function paint(map){
  const m=paintedMaster(map.image)
  m.maskNode=m.maskNode.and(frontFacing.or(uv().y.greaterThan(.25)).or(uv().x.lessThan(.5)))
  // Interleaved gradient noise is fixed to the light's texels. All
  // overlapping leaves use the same threshold at each shadow pixel.
  const xy=screenCoordinate.xy.floor()
  const threshold=xy.x.mul(.06711056).add(xy.y.mul(.00583715)).fract().mul(52.982).fract()
  m.maskShadowNode=m.maskNode.and(attribute('shadowWeight','float').greaterThan(threshold))
  return m
 }
 const high=full&&paint(full),low=small&&paint(small),far=portraits.map(t=>t&&distant(t))
 const meshes=[play,standard,portrait(true),portrait(false),portrait(false)]
 return {
  geo:(level,touch=!desktop)=>touch&&level<2?mobile.clone():meshes[level].clone(),
  material:(level,touch=!desktop)=>level<2?touch?low:high:far[Number(touch||level>2)]
 }
}




