import { Euler, Quaternion, Vector3, type Group, type Mesh } from 'three/webgpu';
import { angleDiff, lerp, smoothstep, TAU } from '../core/math';
import type { Gait } from '../sim/Gait';
import type { LibraryPose } from './creatures/LibraryPose';

const yawAxis = new Vector3(0,1,0), across = new Vector3(0,.51,-Math.sqrt(1-.51*.51));
const turn = new Quaternion(), pose = new Quaternion(), angles = new Euler();
const up = new Vector3(), chestUp = new Vector3(), local = new Vector3(), offset = new Vector3();

/** Rotate the gathered body over one shoulder, across the pack, then onto
 * the opposite hip. Tilting the axis keeps the crown away from the floor.
 * All rotations are relative to the rig, never the camera or player root. */
export class ShoulderRoll {
  private phase = 1;
  private side = 1;
  private yaw = 0;

  apply(g:Gait, hips:Group, spine:Group, head:Mesh, thighs:Mesh[], shins:Mesh[],
        boots:Mesh[], upper:Mesh[], lower:Mesh[], ankle:number, calf:number, pack:number, clip?:LibraryPose) {
    const t=g.rollPhase, w=g.roll;
    // Choose the leading shoulder once. Cross the +/-pi seam continuously
    // when the camera turns during the roll.
    if (t<this.phase) {
      this.side=g.travelSide<0?-1:1;
      this.yaw=Math.atan2(g.travelForward*this.side,g.travelSide*this.side);
    } else {
      const goal=Math.atan2(g.travelForward*this.side,g.travelSide*this.side);
      this.yaw+=angleDiff(this.yaw,goal);
    }
    this.phase=t;
    const angle=TAU*t-.55*Math.sin(TAU*t);
    const gather=smoothstep(0,.31,t)*(1-smoothstep(.69,1,t));
    turn.setFromAxisAngle(yawAxis,this.yaw)
      .multiply(pose.setFromAxisAngle(across,this.side*angle))
      .multiply(pose.setFromAxisAngle(yawAxis,this.yaw*(gather-1)));
    hips.quaternion.slerp(pose.identity(),w).premultiply(turn);
    // Keep the directional shoulder axis continuous across inversion.
    // Retarget the roll's compression relative to that axis.
    if(clip)spine.rotateX(-.12*w*Math.min(1,clip.pelvis.y));
    head.quaternion.slerp(pose.setFromEuler(angles.set(-.64,-this.side*.24,0)),w);
    // Sweep the trailing knee a beat later. Keep actual thigh and shin
    // lengths: those same meshes return directly to the planted IK solve.
    for(let i=0;i<2;i++) {
      const sign=i?1:-1, lead=sign*this.side;
      const fold=clip?1-Math.min(1,clip.sides[i].ankle.length()/.83):.64;
      const tuck=1.77+.25*fold+.24*lead*Math.cos(t*Math.PI);
      thighs[i].quaternion.slerp(pose.setFromEuler(angles.set(tuck,-.17*sign,.1*sign)),w);
      shins[i].quaternion.slerp(pose.setFromEuler(angles.set(-2.09-.5*fold,0,0)),w);
      const boot=boots[i];
      boot.quaternion.slerp(pose.setFromEuler(angles.set(.22,-.086*sign,0)),w);
      boot.position.set(0,-ankle,0).applyQuaternion(boot.quaternion);
      boot.position.y-=calf;
    }

    // Project the contacts in local space. A single centre of rotation
    // would plant a tall stag's sleeve underground and float a short owl.
    up.copy(yawAxis).applyQuaternion(pose.copy(hips.quaternion).invert());
    chestUp.copy(up).applyQuaternion(pose.copy(spine.quaternion).invert());
    const shoulderHeight=spine.position.dot(up);
    let lift=Math.max(.175,pack*-chestUp.z-.12*chestUp.y-shoulderHeight);
    for(let i=0;i<2;i++){
      const shoulder=upper[i].position.dot(chestUp)+shoulderHeight;
      const elbow=local.copy(lower[i].position).applyQuaternion(upper[i].quaternion).dot(chestUp)+shoulder;
      const knee=local.copy(shins[i].position).applyQuaternion(thighs[i].quaternion)
        .add(thighs[i].position).dot(up);
      const foot=local.copy(boots[i].position).applyQuaternion(shins[i].quaternion)
        .applyQuaternion(thighs[i].quaternion).dot(up)+knee;
      pose.copy(thighs[i].quaternion).multiply(shins[i].quaternion).multiply(boots[i].quaternion);
      local.copy(up).applyQuaternion(pose.invert());
      const sole=Math.max(.225*local.z,-.088*local.z)+.077*Math.abs(local.x)+Math.max(0,-.127*local.y);
      lift=Math.max(lift,.13-shoulder,.1-elbow,.11-knee,sole-foot);
    }
    offset.set(0,.14,0).applyQuaternion(head.quaternion).add(head.position);
    lift=Math.max(lift,.24-offset.dot(chestUp)-shoulderHeight);
    // Keep the middle of the folded pose travelling along the simulated
    // path. Let the supporting shoulder/boot establish the height.
    offset.set(0,.096,-.17).applyQuaternion(hips.quaternion);
    hips.position.x=lerp(hips.position.x,-offset.x,w);
    hips.position.z=lerp(hips.position.z,-offset.z,w);
    hips.position.y=lerp(hips.position.y,lift,w);
  }
}
