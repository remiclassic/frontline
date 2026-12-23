import { paintAtlas, portraitSuffix } from './WoodlandBark';
import * as T from 'three/webgpu'
import {texture,attribute,uv,frontFacing,mix,vec3} from 'three/tsl'
import {treeMat,LOOK} from '../render/Look'

const dir='./ironwood/v8n1/'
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
   p[i*3+j]=view.getInt16(pos+2*j,true)/3000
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
 return paintAtlas(g,'oak')
}
function portrait(relief){
 const pos=[],tex=[],indices=[]
 const rows=relief?[[-.24,2.4,0],[2.35,1.72,0],[3.46,5.72,.22],[5.65,6.34,.39],[7.73,5.32,.31],[9.96,2.82,0]]:
 [[-.24,2.4,0],[2.4,1.9,0],[3.6,6.32,0],[7.6,6.32,0],[9.96,3.2,0]]
 const cols=relief?3:2
 for(const [i,[y,w,z]] of rows.entries())for(let j=0;j<cols;j++){
  const x=(2*j/(cols-1)-1)*w
  pos.push(x,y,x===0?z:0)
  tex.push(.5+x/13.84,.5+(y-4.9)/13.84)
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
 const far=[portrait(true),portrait(false),portrait(false)]
 for(const g of far)g.setAttribute('oakTile',new T.InstancedBufferAttribute(new Float32Array(2*views.length),2))
 return {
  geos:[...meshes,...far],materials,shadow:[true,!touch,false,false,false],grass:false,stagger:true,hysteresis:1.5,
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
export function oakReady(touch){return active?.touch===touch}
export function campOak(touch,mats){
 return active?.touch===touch ? sector(active.meshes,active.materials,mats,touch) : undefined
}
export async function prepareOak(touch){
 if(active?.touch===touch||new URLSearchParams(location.search).getAll('legacyTree').some(v=>v.split(',').includes('oak')))return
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
  m.maskNode=pigment.a.greaterThan(.46).and(frontFacing.or(uv().y.greaterThan(.25)).or(uv().x.lessThan(.5)))
  m.colorNode=treeMat.colorNode.mul(pigment.rgb.pow(1.18).mul(1.73))
  const far=distant(small)
  active={touch,meshes,materials:[m,m,large?distant(large):far,far,far]}
 }catch(error){console.warn('Ironwood unavailable, using legacy oaks',error)}
}
