import { Euler, MathUtils, Quaternion, Vector3, type Group } from 'three/webgpu';
import { arsenalItem, type Family } from '../../core/Arsenal';

// Original camera-space clips. Times are fractions of the gameplay action,
// translations are millimetres and XYZ angles are in degrees. Compile once
// so the player only samples the active intervals, including on a slow seek.
type Key=[time:number,x:number,y:number,z:number,pitch:number,yaw:number,roll:number];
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
  apply(root:Group,keys:Clip,phase:number,weight:number){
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

// A short pickup, a timed presentation, the catch and a quiet return.
// The second clip holds its reveal longer, then catches the weight lower.
const field=clip(origin,[.055,8,-12,8,-3,-2,4],[.19,-47,31,16,9,13,-27],
  [.32,-57,23,29,6,14,-23],[.49,-39,14,49,4,10,-18],[.67,-52,29,11,9,13,-26],
  [.75,-44,42,2,6,9,-22],[.85,-35,21,11,6,7,-17],[.955,3,-5,-5,-1,-1,3],rest);
const loaded=clip(origin,[.08,5,-18,0,-4,-2,3],[.22,-72,12,24,11,12,-20],
  [.38,-66,8,33,6,14,-17],[.53,-57,-2,52,4,8,-9],[.71,-76,21,27,10,14,-23],
  [.76,-72,33,25,6,12,-20],[.88,-56,9,20,4,8,-14],[.975,3,-6,-3,-1,0,1],rest);
const quick=clip(origin,[.05,13,-3,9,-2,0,3],[.16,-48,29,33,11,17,-36],
  [.28,-38,32,45,8,14,-32],[.45,-19,22,51,5,11,-25],[.68,-54,27,24,10,18,-34],
  [.755,-42,45,19,7,13,-27],[.82,-33,21,17,3,11,-17],[.94,4,-5,-6,-3,-2,2],rest);
const crest=clip(origin,[.06,5,-7,0,-3,-1,4],[.19,-51,27,16,8,15,-18],
  [.35,-76,16,35,4,17,-30],[.51,-53,7,53,3,14,-16],[.69,-48,24,20,6,10,-18],
  [.75,-47,37,14,4,9,-14],[.84,-52,23,20,7,10,-21],[.965,3,-5,-4,-1,-1,2],rest);
export const catchEmpty=clip(origin,[.73,0,0,0,0,0,0],[.81,7,-25,34,-6,-2,7],
  [.885,-4,4,-9,3,1,-4],rest);

// Inspect has two composed holds separated by a brisk wrist turnover.
const reveal=clip(origin,[.055,13,-13,16,-3,-3,-6],[.235,-75,8,-46,6,29,42],
  [.355,-81,13,-52,7,31,45],[.535,-83,25,-70,6,28,-22],
  [.71,-66,23,-55,3,23,-27],[.795,-59,10,-46,1,19,-21],
  [.94,6,-7,8,-2,-2,3],rest);
const flourish=clip(origin,[.055,11,-14,13,-4,-3,5],[.21,-105,22,-68,14,44,-39],
  [.35,-112,27,-73,15,48,-41],[.54,-84,8,-119,11,-15,29],
  [.71,-71,11,-113,13,-17,32],[.82,-45,21,-62,7,13,16],
  [.955,4,-5,3,-1,-3,-2],rest);
const showpiece=clip(origin,[.06,13,-11,11,-3,-4,-5],[.21,-53,32,-46,5,24,33],
  [.35,-55,33,-42,7,27,36],[.525,-99,21,-49,9,41,-28],
  [.73,-97,17,-43,8,39,-31],[.83,-76,15,-29,6,31,-19],
  [.955,3,-5,4,-2,-3,3],rest);
const draw=clip([0,-59,-430,75,-39,21,28],[.68,-17,-36,26,4,4,7],
  [.87,3,6,-5,1,-1,-2],rest);
const lift=clip([0,82,-450,53,-48,-17,-25],[.66,39,-67,49,-9,-7,-9],
  [.9,-4,5,-5,1,2,2],rest);
export const stow=clip(origin,[.21,9,-7,3,-2,-2,-3],[1,77,-477,60,-39,-15,-23]);
export const slash=clip(origin,[.105,32,21,41,11,-8,1],[.33,-209,48,-153,-33,65,-25],
  [.475,-222,11,-134,-35,84,-34],[.7,-83,-54,-11,-24,39,-10],[.935,6,1,4,4,-3,0],rest);

// The hand and the moving prop use one beat sheet. Exact gameplay duration
// still comes from the live slot. Different shot responses are visual only.
interface Style {
  reload:Clip; inspect:Clip; draw:Clip;
  take:number; returnAt:number; swing:number; recoil:number;
}
const standard:Style={reload:field,inspect:reveal,draw,take:.21,returnAt:.755,swing:1,recoil:1};
const swift:Style={reload:quick,inspect:showpiece,draw,take:.175,returnAt:.74,swing:.78,recoil:.82};
const hefty:Style={reload:loaded,inspect:reveal,draw:lift,take:.235,returnAt:.765,swing:1.12,recoil:1.22};
const ornate:Style={reload:crest,inspect:showpiece,draw:lift,take:.205,returnAt:.76,swing:1.06,recoil:1.14};
const flowing:Style={...ornate,recoil:.10};
const byFamily:Record<Family,Style>={
  assault:standard,battle:{...standard,draw:lift,swing:1.07,recoil:1.17},
  carbine:{...standard,take:.19,recoil:.91},smg:swift,
  marksman:{...standard,recoil:1.12},sniper:{...hefty,inspect:showpiece,recoil:1.32},
  light:{...hefty,recoil:1.03},heavy:hefty,shotgun:{...ornate,draw,recoil:1.33},
  launcher:ornate,hunt:{...ornate,draw},pistol:{...swift,swing:.65,recoil:1.1},
  melee:{...standard,inspect:flourish},
};
export function styleFor(id:string){
  if(id==='emberwake')return flowing;
  if(id==='shatterbell')return ornate;
  const item=arsenalItem(id);
  return item?byFamily[item.family]:standard;
}
