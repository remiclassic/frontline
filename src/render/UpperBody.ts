import { Bone, Group, Mesh, Quaternion, Vector3, Euler } from 'three/webgpu';
import { clamp, damp, smoothstep } from '../core/math';
import type { Soldier } from '../sim/Soldier';
import type { RigInput } from './SoldierRig';
import type { Figure } from './creatures/Figure';
import type { ActionLayers } from './ActionLayers';

// Cyclic, distance-clocked poses. Right contact, weight acceptance,
// passing position, toe-off and flight. Shoulder leads the equipment.
// phase, chest yaw, chest roll, lift, forward reach, equipment rise, cant
type Pose=readonly [number,number,number,number,number,number,number];
const travel:Pose[]=[
  [0, -.072,.009,-.006, .020,-.004, .052],
  [.135,-.049,-.021,-.015,.029,-.018,.030],
  [.31,.023,-.037,.008,.008,.003,-.016],
  [.45,.071,-.011,.013,-.014,.015,-.047],
  [.5,.072,-.009,.006,-.020,.010,-.052],
  [.635,.049,.021,-.004,-.029,-.016,-.03],
  [.81,-.023,.037,-.012,-.008,.003,.016],
  [.95,-.071,.011,-.009,.014,.011,.047],
  [1,-.072,.009,-.006,.020,-.004,.052]
];
// Nonuniform cubic interpolation, with a common tangent at the loop seam.
function sample(phase:number,dst:Float32Array){
  const p=phase/(2*Math.PI),u=p-Math.floor(p);
  let j=1;
  while(u>travel[j][0])j++;
  const a=travel[j-1],b=travel[j],l=travel[j-2]??travel[7],r=travel[j+1]??travel[1];
  const h=b[0]-a[0],t=(u-a[0])/h,s=1-t;
  const m=h*t*s*s/(b[0]-l[0]+(j===1?1:0)),n=h*t*t*s/(r[0]-a[0]+(j===8?1:0));
  for(let i=1;i<=6;i++)dst[i]=a[i]+(b[i]-a[i])*t*t*(3-2*t)+m*(b[i]-l[i])-n*(r[i]-a[i]);
}
const turn=new Euler(0,0,0,'YXZ'),q=new Quaternion();
const lever=new Vector3();

/** Forward kinematics for the girdle. Arm and head targets stay in the
 * original chest frame so external constraints can be solved in that frame
 * without double-applying chest rotation. The authored pivots also drive
 * the collar and neck of the rigid, interchangeable wardrobe. */
export class UpperBody {
  readonly chest=new Bone();
  readonly neck=new Bone();
  readonly clavicles=[new Bone(),new Bone()];
  private readonly pose=new Float32Array(7);
  readonly hinge=new Vector3();
  private readonly offset=new Vector3();
  private focus=0;
  private weight=0;
  private reach=0;
  private turn=0;
  private last=0;
  private initialized=false;
  constructor(spine:Group){
    this.chest.name='Thorax';
    this.neck.name='Neck';
    this.clavicles[0].name='Left clavicle';this.clavicles[1].name='Right clavicle';
    spine.add(this.chest);
    this.chest.add(this.neck,...this.clavicles);
  }
  poseShoulders(s:Soldier,I:RigInput,f:Figure|undefined,upper:Mesh[],layers:ActionLayers,sk:number,
                free:number,offDuty:boolean,warp:boolean){
    const g=s.gait,arm=f?.shoulder??.25,height=f?.torso??1,dt=I.dt;
    const control=offDuty?0:free;
    const focus=clamp(Math.max(I.aim??s.aimWeight,I.kick,s.wallBrace),0,1);
    const snap=warp||I.t<this.last||!this.initialized;
    this.last=I.t;this.initialized=true;
    this.focus=snap?focus:damp(this.focus,focus,focus>this.focus?26:11,dt);
    const moving=I.move*(.35+.65*smoothstep(1,5.2,g.speed))*(1-.85*this.focus);
    this.weight=snap?moving:damp(this.weight,moving,16,dt);
    const arc=clamp(g.turnRate*.017,-.095,.095);
    this.turn=snap?arc:damp(this.turn,arc,16,dt);
    const reach=I.reviving||s.dragging||s.vaulting?1:0;
    this.reach=snap?reach:damp(this.reach,reach,14,dt);
    const a=this.pose,w=this.weight*control;
    sample(s.walkPhase,a);
    const facing=g.active?g.forward:1;
    const load=control*(.46*layers.reload+.33*layers.look+.39*sk);
    const yaw=a[1]*w*facing+control*(this.turn-.054*this.focus+.073*load);
    const roll=a[2]*w-.034*load;
    const pitch=control*(.045*I.kick-.065*g.brake-.045*this.reach);
    this.chest.position.set(0,.285*height,0);
    this.chest.quaternion.setFromEuler(turn.set(pitch,yaw,roll));
    this.neck.position.set(0,.21*height,0);
    this.neck.quaternion.copy(this.chest.quaternion).invert();
    for(let i=0;i<2;i++){
      const side=i?1:-1,bone=this.clavicles[i];
      bone.position.set(side*.27*arm,.185*height,0);
      const lift=side*a[3]*w+control*(.014*this.focus+.012*I.kick+.009*sk)+(i?.009:-.018)*load;
      const forward=side*a[4]*w*facing+control*(.021*this.reach+(i?.004:.032)*this.focus)+(i?-.022:.035)*load;
      const radius=arm*.73;
      bone.rotation.set(0,side*forward/radius,side*lift/radius,'YXZ');
      upper[i].position.set(side*radius,0,0).applyQuaternion(bone.quaternion)
        .add(bone.position).applyQuaternion(this.chest.quaternion).add(this.chest.position);
    }
    // Follow the turn with the equipment. Slide the torso inside a stable
    // sight line while focused. Damping is applied to intent, never to IK.
    this.offset.set((.017*a[6]+.026*g.lateral)*w,
      a[5]*w-.018*control*g.brake,.018*control*g.brake);
  }
  follow(item:Mesh,free:number,sk:number){
    if(!free)return;
    item.position.addScaledVector(this.offset,free);
    const w=this.weight*free*(.52+.48*sk);
    q.setFromEuler(turn.set(this.pose[5]*2.6*w,
      this.turn*(1-this.focus)*free*.63+this.pose[1]*w*.34,this.pose[6]*w));
    item.quaternion.premultiply(q);
  }
  neckOffset(head:Mesh){
    head.position.sub(this.hinge);
    this.hinge.copy(this.neck.position).applyQuaternion(this.chest.quaternion).sub(this.neck.position);
    head.position.add(this.hinge);
  }
  collar(cloth:Mesh){
    // Keep the waistband at the hip. Apply a fraction of the upper
    // correction to the outer coat, leaving room for species follow-through.
    cloth.quaternion.identity().slerp(this.chest.quaternion,.48);
    lever.copy(this.chest.position).applyQuaternion(cloth.quaternion);
    cloth.position.subVectors(this.chest.position,lever);
  }
}
