import { Euler, MathUtils, Quaternion, Vector3, type Object3D } from 'three/webgpu';
import { tracks, type Key } from './WeaponTracks';
import { moves } from './WeaponMoves';
import { arsenalItem, type Family } from '../../core/Arsenal';

// Original camera-space clips. Times are fractions of the gameplay action,
// translations are millimetres and XYZ angles are in degrees. Compile once
// so the player only samples the active intervals, including on a slow seek.

const origin:Key=[0,0,0,0,0,0,0], rest:Key=[1,0,0,0,0,0,0];
const rad=MathUtils.DEG2RAD;
function clip(...keys:Key[]){
  return keys.map(([time,x,y,z,pitch,yaw,roll])=>({
    time, offset:new Vector3(x,y,z).multiplyScalar(.001),
    rotation:new Quaternion().setFromEuler(new Euler(pitch*rad,yaw*rad,roll*rad,'YXZ')),
  }));
}
type Clip=ReturnType<typeof clip>;
const identity=new Quaternion();
export class AdditivePose {
  private readonly position=new Vector3();
  private readonly rotation=new Quaternion();
  apply(root:Object3D,keys:Clip,phase:number,weight:number){
    if(weight<=0)return;
    let i=1;
    while(i<keys.length-1&&keys[i].time<phase)i++;
    const a=keys[i-1],b=keys[i],k=MathUtils.smoothstep(phase,a.time,b.time);
    this.position.lerpVectors(a.offset,b.offset,k);
    this.rotation.slerpQuaternions(a.rotation,b.rotation,k);
    root.position.addScaledVector(this.position,weight);
    root.quaternion.premultiply(this.rotation.slerp(identity,1-weight));
  }
}

export const catchEmpty=clip(origin,[.73,0,0,0,0,0,0],[.81,7,-25,34,-6,-2,7],
  [.885,-4,4,-9,3,1,-4],rest);

const flourish=clip(origin,[.055,11,-14,13,-4,-3,5],[.21,-105,22,-68,14,44,-39],
  [.35,-112,27,-73,15,48,-41],[.54,-84,8,-119,11,-15,29],
  [.71,-71,11,-113,13,-17,32],[.82,-45,21,-62,7,13,16],
  [.955,4,-5,3,-1,-3,-2],rest);
const draw=clip([0,-59,-430,75,-39,21,28],[.68,-17,-36,26,4,4,7],
  [.87,3,6,-5,1,-1,-2],rest);
const lift=clip([0,82,-450,53,-48,-17,-25],[.66,39,-67,49,-9,-7,-9],
  [.9,-4,5,-5,1,2,2],rest);
export const stow=clip(origin,[.21,9,-7,3,-2,-2,-3],[1,77,-477,60,-39,-15,-23]);
export const slash=clip(origin,[.105,32,21,41,11,-8,1],[.33,-209,48,-153,-33,65,-25],
  [.475,-222,11,-134,-35,84,-34],[.7,-83,-54,-11,-24,39,-10],[.935,6,1,4,4,-3,0],rest);

// Retain each family's draw, weight and response. The two action tracks
// and the moving hand now belong to the item rather than its family.
const byFamily:Record<Family,[Clip,number,number]>={
  assault:[draw,1,1], battle:[lift,1.07,1.17], carbine:[draw,1,.91],
  smg:[draw,.78,.82], marksman:[draw,1,1.12], sniper:[lift,1.12,1.32],
  light:[lift,1.12,1.03], heavy:[lift,1.12,1.22], shotgun:[draw,1.06,1.33],
  launcher:[lift,1.06,1.14], hunt:[draw,1.06,1.14], pistol:[draw,.65,1.1],
  melee:[draw,1,1],
};
function compile(id:keyof typeof moves){
  const family=arsenalItem(id)?.family??'launcher';
  const [draw,swing,recoil]=byFamily[family];
  const m=tracks(id);
  return {
    family, draw, recoil:id==='emberwake'?.1:recoil, swing:swing*m.swing,
    take:m.take, returnAt:.756, twist:m.twist, arc:m.arc, open:m.open, close:m.close,
    reload:clip(origin,...m.reload,rest),
    inspect:clip(origin,...m.inspect,rest),
  };
}
const styles=new Map<string,ReturnType<typeof compile>>();
for(const id of Object.keys(moves) as (keyof typeof moves)[])styles.set(id,compile(id));
const standard=styles.get('rifle')!;
const melee={...standard,inspect:flourish};
export function styleFor(id:string){
  return styles.get(id)??(arsenalItem(id)?.family==='melee'?melee:standard);
}
