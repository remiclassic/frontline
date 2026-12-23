import {FBXLoader} from 'three/addons/loaders/FBXLoader.js'
import {AnimationMixer,Vector3,Matrix4,Quaternion,LoopOnce} from 'three'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

// Protector UE5, 30 Hz. Store the 45 channels used by LibraryPose. The
// simulation owns horizontal travel, including both roots of a finisher.
const clips={},travel={}
function bake(key,folder=''){
  const bytes=readFileSync(join(process.argv[2],folder,'Protector_'+key+'.fbx'))
  const rig=new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  const clip=rig.animations[0],mixer=new AnimationMixer(rig)
  const action=mixer.clipAction(clip).setLoop(LoopOnce,1)
  action.clampWhenFinished=true
  action.play()
  const frames=Math.round(clip.duration*30),samples=[],bones=new Map()
  function point(name){
    if(!bones.has(name))bones.set(name,rig.getObjectByName(name))
    const v=bones.get(name).getWorldPosition(new Vector3())
    return v.set(-v.x,v.y,-v.z).multiplyScalar(.01)
  }
  const root=[]
  for(let i=0;i<=frames;i++){
    mixer.setTime(clip.duration*i/frames)
    rig.updateMatrixWorld(true)
    const pelvis=point('pelvis'),up=point('neck_01').sub(pelvis).normalize()
    if(folder)root.push(Math.round(pelvis.x*100),Math.round(pelvis.z*100))
    const back=point('upperarm_r').sub(point('upperarm_l')).cross(up).normalize()
    const chest=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(up.clone().cross(back),up,back))
    samples.push(0,pelvis.y,0,...chest.toArray())
    const inv=chest.invert()
    for(const s of ['l','r']){
      const p=name=>point(name+'_'+s)
      const arm=p('lowerarm').sub(p('upperarm')).normalize().applyQuaternion(inv)
      const fore=p('hand').sub(p('lowerarm')).normalize().applyQuaternion(inv)
      // Along the closed fist from little finger to index finger.
      const grip=p('index_01').sub(p('pinky_01')).normalize()
      const aim=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),grip)
      const knee=p('calf').sub(p('thigh')).normalize()
      const ankle=p('foot').sub(p('calf')).setLength(.42).addScaledVector(knee,.40031)
      const toe=p('ball').sub(p('foot')).normalize()
      samples.push(...arm.toArray(),...fore.toArray(),...aim.toArray(),...ankle.toArray(),...knee.toArray(),...toe.toArray())
    }
  }
  if(samples.length!==45*(frames+1)||!samples.every(v=>Number.isFinite(v)&&Math.abs(v)<2.048))throw Error(key)
  if(folder)travel[key]=root
  clips[key]=Buffer.from(Int16Array.from(samples,v=>Math.round(v*16000)).buffer).toString('base64')
  console.log(key,frames)
}
for(const w of ['Sword','Axe','Mace'])for(let i=1;i<=3;i++){
  bake(w+'_Execution'+i,'Execution')
  bake(w+'_Executed'+i,'Execution')
}
for(const name of ['Attack_Combo01_1','Attack_Combo01_2','Attack_Combo01_3','Attack_Combo01_4',
  'Attack06','Attack08','Defense_Counterattack01','Defense_Hit','Defense_Loop','Dodge_L','Dodge_R','Dodge_B','Dodge_F'])bake(name)
writeFileSync('src/render/protectorBody.json',JSON.stringify(clips,null,1))
writeFileSync('src/sim/protectorTravel.json',JSON.stringify(travel,null,0))
