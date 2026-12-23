import {Euler,Quaternion,Vector3} from 'three/webgpu';
import {tailSections} from '../render/creatures/Tails';
import {smoothstep} from '../core/math';

const sections=[0,1,2].map(i=>tailSections('otter',i));
// The knockdown and Protector layers move the hips after secondary motion.
// Rotate about the base to preserve follow-through at the other two joints.
export class SandClearance{
 rest=new Quaternion().setFromEuler(new Euler(0,-.54,-Math.PI/2,'YXZ'));
 flat=new Quaternion();
 point=new Vector3();
 axis=new Vector3();
 center=new Vector3();
 joint=new Quaternion();
 rotation=new Quaternion();
 inverse=new Quaternion();
 apply(r){
  const parts=r.tail,hips=r.hips;
  if(parts.length!==3||r.character!=='otter')return;
  const anchor=parts[0];
  const low=1-smoothstep(.227,.454,hips.position.y);
  if(low){
   // Lay the sweep on its side before the pelvis pins the first section.
   const inv=this.inverse.copy(hips.quaternion).invert();
   anchor.position.lerp(this.point.set(-.079,Math.max(-.127,.107-hips.position.y),.026).applyQuaternion(inv),low);
   anchor.quaternion.slerp(this.rotation.multiplyQuaternions(inv,this.rest),low);
   parts[1].quaternion.slerp(this.flat,low);
   parts[2].quaternion.slerp(this.flat,low);
  }
  const y=this.point.copy(parts[0].position).applyQuaternion(hips.quaternion).y+
   hips.position.y+r.root.position.y;
  if(y>.87)return;
  const center=this.center.set(0,0,0);
  const joint=this.joint.copy(hips.quaternion);
  // Sweep to the side of the knees when landing on the back.
  const side=-smoothstep(.16,.93,-this.point.y/.113);
  const dx=Math.sin(1.4*side-.56),dz=Math.cos(1.4*side-.56);
  let lift=0;
  for(let j=0;j<3;j++){
   if(j)center.add(this.point.copy(parts[j].position).applyQuaternion(joint));
   joint.multiply(parts[j].quaternion);
   for(const [height,depth,radius] of sections[j]){
    const offset=this.point.set(0,height,depth).applyQuaternion(joint).add(center);
    const floor=radius+.009-y;
    if(offset.y>=floor)continue;
    const reach=offset.x*dx+offset.z*dz;
    const span=Math.hypot(offset.y,reach);
    if(span<.08)continue;
    lift=Math.max(lift,Math.asin(Math.min(1,floor/span))-Math.atan2(offset.y,reach));
   }
  }
  if(!lift&&!low)return;
  this.axis.set(-dz,0,dx).applyQuaternion(this.inverse.copy(hips.quaternion).invert());
  parts[0].quaternion.premultiply(this.rotation.setFromAxisAngle(this.axis,Math.min(1.96,lift)));
  parts[0].updateWorldMatrix(true,true);
 }
}


