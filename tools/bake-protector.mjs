import {FBXLoader} from 'three/addons/loaders/FBXLoader.js'
import {AnimationMixer,Vector3,Quaternion,Matrix4,Euler,LoopOnce} from 'three'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

// Run with the Protector_UE4 in-place FBX directory from Unreal.
const folder=process.argv[2]
const tracks={}
for(const key of ['Common_Idle','Defense_Start','Defense_Loop','Defense_Hit','Defense_Counterattack01','Attack01','Attack04','Attack06','Attack08','Dodge_F','Dodge_B','Dodge_L','Dodge_R','Hit_F']){
  const file='Protector_'+key+'.fbx'
  const bytes=readFileSync(join(folder,file))
  const rig=new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  const [clip]=rig.animations,mixer=new AnimationMixer(rig)
  const action=mixer.clipAction(clip).setLoop(LoopOnce,1)
  action.clampWhenFinished=true
  action.play()
  const count=Math.round(clip.duration*30),samples=[]
  for(let i=0;i<=count;i++){
    mixer.setTime(clip.duration*i/count)
    rig.updateMatrixWorld(true)
    function point(name){
      const {x,y,z}=rig.getObjectByName(name).getWorldPosition(new Vector3())
      return new Vector3(-z,y,x).multiplyScalar(.01)
    }
    const hips=point('pelvis'),up=point('neck_01').sub(hips).normalize()
    const back=point('upperarm_r').sub(point('upperarm_l')).cross(up).normalize()
    const frame=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(up.clone().cross(back),up,back))
    const e=new Euler().setFromQuaternion(frame,'YXZ')
    // The arena supplies the actual spin. Project the clip's heading
    // onto the lateral axis so crossing +/- pi never flips the chest.
    const row=[e.x,Math.sin(e.y)*.64,e.z,hips.y]
    frame.invert()
    for(const side of ['r','l']){
      const shoulder=point('upperarm_'+side),elbow=point('lowerarm_'+side),hand=point('hand_'+side)
      const span=shoulder.distanceTo(elbow)+elbow.distanceTo(hand)
      row.push(...hand.sub(shoulder).applyQuaternion(frame).divideScalar(span).toArray(),
        ...elbow.sub(shoulder).applyQuaternion(frame).normalize().toArray())
    }
    if(!row.every(Number.isFinite))throw Error(key)
    samples.push(row.map(x=>Math.round(x*10000)))
  }
  tracks[key]=samples
  console.log(key,count,samples.filter((_,i)=>i%4===0).map(r=>Math.round(r[6]/100)).join(','))
}
writeFileSync('src/render/protectorTracks.json',JSON.stringify(tracks))
