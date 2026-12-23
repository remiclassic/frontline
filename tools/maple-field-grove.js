import {LOOK} from '../src/render/Look'
const {T,scene,cam,r,key,sky,VegLod,treeMat,treeLevels}=window.benchContext
const {geo,material}=window.fieldStudy
const mobile=false,rows=[],pictures={}
r.setSize(800,450)
cam.aspect=800/450;cam.fov=55;cam.updateProjectionMatrix()
cam.position.set(0,6,0);cam.lookAt(0,4,-42);cam.updateMatrixWorld()
key.castShadow=true;key.shadow.mapSize.set(1024,1024)
Object.assign(key.shadow.camera,{left:-30,right:30,top:30,bottom:-30,far:100})
key.shadow.camera.updateProjectionMatrix()
key.position.set(-12,30,-2);key.target.position.set(0,0,-18)
r.info.autoReset=false;r.shadowMap.enabled=true
{
 const night=window.night

 const ids=['maple','broad','birch','wisteria','pine','fir','larch','cedar']
 for(const test of ['live','autumn']){
  cam.position.set(0,6,0)
  const veg=new VegLod(),meshes=[]
  const option=test
  scene.clear();scene.add(key,sky,key.target)
  ids.forEach((id,k)=>{
   const n=Math.ceil((1000-k)/ids.length)
   const geos=id==='maple'?
    [0,1,2,3,4].map(i=>geo(option,mobile?Math.max(i,1):i,mobile)):treeLevels(id,false,66,mobile)
   const brush=i=>{
    const m=id==='maple'?material(option,i,mobile):treeMat
    return m
   }
   const mats=new Float32Array(n*16),m=new T.Matrix4()
   for(let j=0;j<n;j++){
    const i=j*ids.length+k,d=Math.floor(Math.sqrt(i)),column=i-d*d-d
    m.makeRotationY(i*1.4).setPosition(column*5.3,0,-11-d*5.6).toArray(mats,j*16)
   }
   const batch=veg.add({geos,shadow:[true,true,false,false,false],grass:false,stagger:true,hysteresis:1.5},mats,new Float32Array(n*3).fill(1),brush(0),true)
   batch.forEach((m,i)=>m.material=brush(i))
   meshes.push(...batch)
  })
  scene.add(...meshes);veg.update(.1,cam.position,true)

   LOOK.night.value=Number(night);LOOK.sunVis.value=Number(!night)
   LOOK.sunDir.value.copy(key.position).normalize()
   key.color.set(night?0xabcaff:0xffedcc);key.intensity=night?.67:3.15
   sky.color.set(night?0x7898db:0xe4f3ff);sky.groundColor.set(night?0x554470:0xc6a4a3);sky.intensity=night?.55:1.24
   const floor=new T.Mesh(new T.PlaneGeometry(600,600),new T.MeshStandardMaterial({color:night?0x394e4b:0x729049}))
   floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
   scene.background=new T.Color(night?0x142341:0xa7d6f4);scene.fog=new T.FogExp2(night?0x263558:0xacc9d2,.008)
   r.setSize(1600,900)
   for(const [pose,x,y,z,aim] of [['trail',2.4,1.68,3,4.65],['path',14,1.68,-11,5.2],['stand',12,26,14,1]]){
    cam.position.set(x,y,z);cam.lookAt(pose==="path"?10.6:0,aim,pose==="trail"?-11:pose==="path"?-22.2:-47);cam.updateMatrixWorld()
    veg.update(.2,cam.position,true)
    r.render(scene,cam)
    rows.push({test,night,pose,eye:cam.position.toArray(),counts:meshes.map(m=>m.count)})
    pictures[test+'-'+pose+(night?23:12)]=r.domElement.toDataURL('image/webp',.95).split(',')[1]
   }

 }
}
window.results={rows,pictures}
