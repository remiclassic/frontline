// A deterministic daylight clearing. The map benchmarks use real world slots instead.
import {botanical,plantLevels} from '/src/world/Botanical'
import {floorModel} from '/src/world/ForestFloor'
import {hash2} from '/src/core/math'
import {LOOK} from '/src/render/Look'
const {T,scene,cam,r,key,sky,botanicalMaterial}=window.benchContext
const rand=(a,b)=>hash2(a,b,121)
scene.clear()
r.setSize(1440,900)
cam.aspect=1.6;cam.fov=52;cam.updateProjectionMatrix()
cam.position.set(0,2.4,15);cam.lookAt(0,4.4,-7)
scene.background=new T.Color(0xc4e1ee)
scene.fog=new T.FogExp2(0xb9d6e8,.017)
key.position.set(-35,30,11);key.intensity=3.1
key.castShadow=true;key.shadow.mapSize.set(2048,2048)
Object.assign(key.shadow.camera,{left:-33,right:33,top:33,bottom:-33,far:115})
key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.035
r.shadowMap.enabled=true
sky.intensity=1.22;LOOK.sunDir.value.copy(key.position).normalize()
scene.add(key,sky)
const path=z=>Math.sin(z*.22)*2.8
const hill=(x,z)=>.56*Math.sin(.26*x+.14*z)+Math.cos(.33*z)*.38+.078*Math.abs(x)+Math.max(0,-z-20)*.16
const ground=new T.PlaneGeometry(160,160,155,155).rotateX(-Math.PI/2)
const p=ground.attributes.position,c=[]
for(let i=0;i<p.count;i++){
 const x=p.getX(i),z=p.getZ(i)
 p.setY(i,hill(x,z))
 const color=new T.Color(Math.abs(x-path(z))<1.38+rand(i,1)*.5?0xad8957:0x739346)
 color.multiplyScalar(.79+.28*rand(i,2)).toArray(c,i*3)
}
ground.setAttribute('color',new T.Float32BufferAttribute(c,3));ground.computeVertexNormals()
const floor=new T.Mesh(ground,new T.MeshStandardMaterial({vertexColors:true}))
floor.receiveShadow=true;scene.add(floor)
const oakStudy=new URLSearchParams(location.search).has('botanicalV2')
const names=new URLSearchParams(location.search).has('botanicalV3')?['oak','fir','oak','maple','oak','wisteria','pine','birch','apple']:oakStudy?['oak']:['broad','fir','oak','maple','lilac','wisteria','pine','birch','apple']
const blocks=new Map(),m=new T.Matrix4()
function put(geo,material,id,x,y,z,a,s,h=s){
 if(!blocks.has(id))blocks.set(id,{geo:geo(),material,list:[]})
 blocks.get(id).list.push(m.makeRotationY(a).scale(new T.Vector3(s,h,s)).setPosition(x,y,z).clone())
}
for(let i=-12;i<=12;i++)for(let j=-2;j<14;j++){
 const x=i*5.4+rand(i,j)*4-2,z=-j*5.4+rand(j+74,i)*3
 if(Math.abs(x-path(z))<3.7||z>4&&Math.abs(x)<7)continue
 const habit=names[Math.floor(rand(i,j+26)*names.length)]
 const level=z< -23?2:z< -7?1:0
 const k=.8+.37*rand(i+19,j)
 put(()=>botanical(habit,level,66+names.indexOf(habit)),botanicalMaterial(habit,level),habit+level,x,hill(x,z)-.12,z,rand(j,i)*6.28,k)
}
if(oakStudy)put(()=>botanical('oak',0,66),botanicalMaterial('oak',0),'portrait',-3.5,hill(-3.5,-3)-.09,-3,0,.94)
const grass=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),rock=new T.MeshStandardMaterial({color:0x83765b})
for(let i=0;i<8400;i++){
 const z=15-48*rand(i,0),x=rand(1,i)*48-24
 if(Math.abs(x-path(z))<1.8)continue
 const s=.11+.32*rand(5,i)
 if(i%19===0)put(()=>new T.DodecahedronGeometry(),rock,'stone',x,hill(x,z),z,i,s*1.6,s*.8)
 else {
  const type=i%29===0?'flower':i%17===0?'fern':i%43===0?'bush':'grass'
  const k=(.43+2.5*s)*(type==='grass'?1.4:.83)
  put(()=>floorModel(type,false,false),grass,type,x,hill(x,z)-.025,z,i,k)
 }
}
for(const {geo,material,list} of blocks.values()){
 if(oakStudy&&geo.userData.stages){
  const veg=window.oakTrail??=new window.benchContext.VegLod()
  const geos=plantLevels('oak',66,false,false,'mature')
  const mats=new Float32Array(list.length*16)
  list.forEach((m,i)=>m.toArray(mats,i*16))
  const batch=veg.add({geos,shadow:[true,true,false,false,false],grass:false,stagger:true,hysteresis:1.5},mats,new Float32Array(list.length*3).fill(1),material,true)
  batch.forEach((mesh,i)=>{mesh.material=botanicalMaterial('oak',i);mesh.receiveShadow=true;scene.add(mesh)})
  geo.dispose()
  continue
 }
 const batch=new T.InstancedMesh(geo,material,list.length)
 list.forEach((m,i)=>batch.setMatrixAt(i,m))
 batch.castShadow=batch.receiveShadow=true;scene.add(batch)
}
if(oakStudy){
  window.oakTrail.update(.1,cam.position,true)
  window.oakLight=LOOK
 }
 r.render(scene,cam)
