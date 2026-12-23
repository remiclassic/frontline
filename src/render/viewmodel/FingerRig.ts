import { Bone, MathUtils, Matrix4, Skeleton, SkinnedMesh, Vector3 } from 'three/webgpu';
import type { Grip } from './Poses';
import type { Paw } from './Paws';

const names=['Index','Middle','Ring','Little','Thumb'];
const hinges=[0,2,3];
const delay=[-.17,-.045,.075,.19,-.105];
const curl=[.36,.52,.31];

// Skin the detailed glove on top of its authored contact shapes. The joints
// follow each blended knuckle, so going from a foregrip to a flat hand does
// not force the digits to rotate around the old contact points.
export class FingerRig {
  readonly skeleton:Skeleton;
  private readonly centres=Array.from({length:25},()=>new Vector3());
  constructor(mesh:SkinnedMesh){
    const palm=new Bone(),bones=[palm];
    palm.name='Palm';
    mesh.add(palm);
    for(const name of names){
      let parent=palm;
      for(const part of ['base','middle','tip']){
        const bone=new Bone();
        bone.name=name+' '+part;
        parent.add(bone);
        bones.push(bone);
        parent=bone;
      }
    }
    this.skeleton=new Skeleton(bones);
    mesh.bind(this.skeleton,new Matrix4());
  }

  solve(pose:Paw,weights:number[],grip:Grip,open:number,spin:number,transfer:number,press:number,water:number){
    const {bones,boneInverses}=this.skeleton;
    const points=this.centres;
    let base=1;
    for(let i=0;i<weights.length;i++)base-=weights[i];
    for(let i=0;i<25;i++){
      points[i].copy(pose.joints[i]).multiplyScalar(base);
      for(let j=0;j<weights.length;j++)if(weights[j])points[i].addScaledVector(pose.targets[j][i],weights[j]);
    }
    const upright=grip==='wrap'||grip==='small'||grip==='cup';
    // Relax from the index across to the pinky. Reverse that order as the
    // load comes home. Preserve firm contact at both ends of a transfer.
    const release=4*open*(1-open)*(1-water)*(1-spin);
    const fan=open*(1-water)*(1-transfer)*(1-spin);
    const float=4*transfer*(1-transfer);
    const clearance=MathUtils.smoothstep(open,.64,.98)*(1-transfer);
    for(let finger=0;finger<5;finger++){
      const thumb=finger===4;
      const lead=delay[finger];
      const spread=(1.5-finger)*(.041*fan+.067*spin);
      const gripCurl=release*lead+.095*float*lead;
      const palmCurl=fan*(.026+.038*finger);
      const twirl=finger===0?0:spin*(.055+.037*finger);
      for(let joint=0;joint<3;joint++){
        const i=finger*5+hinges[joint],index=1+finger*3+joint;
        const bone=bones[index],p=points[i];
        bone.position.copy(p);
        if(joint)bone.position.sub(points[finger*5+hinges[joint-1]]);
        boneInverses[index].makeTranslation(-p.x,-p.y,-p.z);
        const bend=(gripCurl*(1+.33*joint)+palmCurl+twirl)*curl[joint];
        const splay=joint===0?spread:0;
        if(thumb){
          // Oppose the fingers from the base and fold the end pad last.
          const turn=fan*.12+spin*.16+release*.08;
          bone.rotation.set(joint?bend:turn,0,joint===0?-turn*.62:bend);
        }else if(upright){
          const index=finger===0;
          const trigger=index?press*curl[joint]:0;
          bone.rotation.set(index&&spin?0:splay,bend-trigger,0);
        }else{
          // The fingertips are already wrapped around the underside in
          // the contact shape. Wait for clearance before curling them in.
          bone.rotation.set(splay*clearance,0,-(bend>0?bend*clearance:bend));
        }
      }
    }
  }

  // Evaluate the same cumulative bends used by the vertex shader, without
  // needing the camera or a previous render frame for contact tests.
  joint(i:number,out:Vector3){
    const finger=Math.floor(i/5),part=i%5;
    out.copy(this.centres[i]);
    for(let j=2;j>=0;j--)if(part>hinges[j]){
      const p=this.centres[finger*5+hinges[j]];
      out.sub(p).applyQuaternion(this.skeleton.bones[1+finger*3+j].quaternion).add(p);
    }
    return out;
  }
}
