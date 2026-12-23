import { Euler, Quaternion, Vector3, type Object3D } from 'three/webgpu';
import { clamp, lerp, smoothstep } from '../core/math';

const angles=new Euler();
const rotation=new Quaternion(), chest=new Quaternion();
const axis=new Vector3();

/** Use the same entry beat as the two hands. The hip initiates the roll,
 * the shoulder follows, and the recovering side clears the surface. */
export function swimTorso(hips:Object3D,spine:Object3D,torso:number,phase:number,drive:number,weight:number){
  const bob=Math.sin(2*phase-.66);
  const pitch=lerp(-.18,-1.27,drive)+(.013+.021*drive)*bob;
  const arch=.145*drive;
  const hipRoll=-.16*Math.sin(phase+.83)*drive;
  const shoulderRoll=-.235*Math.sin(phase+.52)*drive;
  chest.setFromEuler(angles.set(pitch-arch,hipRoll,0,'XYZ'));
  hips.quaternion.slerp(chest,weight);
  spine.quaternion.slerp(rotation.setFromEuler(angles.set(arch,shoulderRoll,.038*Math.sin(phase)*drive,'XYZ')),weight);
  // Match.infantryFloor places the actor root 1.14 m below the water.
  // Compensate for each torso length as the swimmer rises to tread.
  chest.multiply(rotation);
  const rise=axis.set(0,.47*torso,0).applyQuaternion(chest).y;
  const waterline=1.14-.04*(1-drive)+(.026-.006*drive)*bob;
  hips.position.y=lerp(hips.position.y,waterline-rise,weight);
  hips.position.x+=.018*Math.sin(phase-.47)*weight*drive;
}

/** A six-beat flutter kick. Hip flexion starts each downbeat and the
 * knee unfolds as the foot passes, so the ankle trails the thigh. The
 * chain uses the rig's actual segment lengths, even for short swimmers. */
export function swimLeg(thigh:Object3D,shin:Object3D,boot:Object3D,side:number,phase:number,drive:number,weight:number){
  const turn=phase+(side>0?Math.PI:0);
  const beat=3*turn;
  const thighPitch=lerp(.67+.26*Math.sin(turn),.13+.215*Math.sin(beat),drive);
  const sweep=lerp(.28+.15*Math.cos(turn),.045+.023*Math.sin(beat-.61),drive);
  const open=lerp(.34+.18*Math.sin(turn-.8),.045,drive);
  thigh.quaternion.slerp(rotation.setFromEuler(angles.set(thighPitch,-side*open,side*sweep,'YXZ')),weight);
  const bend=lerp(1.18+.34*Math.cos(turn-.53),.28+.194*Math.cos(beat-.13),drive);
  shin.quaternion.slerp(rotation.setFromEuler(angles.set(-bend,0,0,'XYZ')),weight);
  const point=lerp(.48+.23*Math.sin(turn-.85),1.03+.13*Math.cos(beat-.62),drive);
  boot.quaternion.slerp(rotation.setFromEuler(angles.set(-point,-side*.075,side*.055,'XYZ')),weight);
}

/** Keep the eyes forward through the shoulder roll. The head turns into
 * the pocket beside the raised shoulder for a breath, then settles. */
export function swimHead(head:Object3D,hips:Object3D,spine:Object3D,phase:number,drive:number,weight:number,look:number){
  const breathe=smoothstep(.1,1,Math.cos(phase+2.16))*drive;
  const pitch=clamp(look*.48,-.19,.36)-.28*drive+.23*breathe;
  rotation.setFromEuler(angles.set(pitch,.54*breathe,.105*breathe,'YXZ'));
  chest.multiplyQuaternions(hips.quaternion,spine.quaternion).invert();
  head.quaternion.slerp(chest.multiply(rotation),weight);
}
