import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import { raySphere } from '../world/Colliders';
import { seatTransform } from '../render/SeatLayout';
import type { Soldier } from './Soldier';
import type { Vehicle } from './Vehicle';

const angles=new Euler(0,0,0,'YXZ'), inverse=new Quaternion();
const origin=new Vector3(), direction=new Vector3(), seat=new Vector3();
const result={soldier:null as Soldier|null,t:0,head:false};

// Solid portions of the cabin in local space. Windows and open gun stations
// must not inherit the oversized movement box used for vehicle collisions.
type Panel=[halfWidth:number,bottom:number,top:number,front:number,back:number,centerX?:number];
const panels:Record<string,Panel[]>={
  rover:[[.96,.32,1.18,-2.12,2.06]],
  atv:[[.5,.28,.94,-1.11,1.17]],
  sidecar:[[.89,.25,.83,-.94,1.01]],
  truck:[[1.21,.4,1.58,-3.67,3.38],[1.24,2.6,2.84,-3.42,-1.31]],
  recovery:[[1.18,.4,1.54,-2.91,2.88],[1.22,2.59,2.85,-2.52,-.43],[.82,1.5,1.92,-.43,.48]],
  medic:[[1.18,.4,1.58,-3.26,2.82],[1.22,2.59,2.85,-3,2.83],
    [.064,1.56,2.64,.35,1.33,-1.12],[.064,1.56,2.64,.35,1.33,1.12]],
  tank:[[1.94,.12,1.51,-3.87,3.51],[1.13,1.51,2.43,-1.51,.94]],
  apc:[[1.76,.32,1.73,-3.52,3.04],[.86,1.73,2.46,-1.23,.59]],
  amphibian:[[1.18,.3,1.5,-2.53,2.31],[1.08,2.68,2.91,-1.83,.04]],
  boat:[[1.22,.05,.92,-3.82,3.32],[1.04,2.48,2.7,-.06,1.94]],
  heli:[[1.12,.63,1.31,-3.24,2.14],[1.13,2.49,2.84,-2.72,2.12]],
  plane:[[.55,.67,1.81,-2.8,1.22],[1.49,3,3.18,-1.69,-.05]],
  airship:[[1.24,.27,1.04,-2.71,2.71],[1.25,2.72,7.91,-2.63,2.63]],
  train:[[1.32,.46,2.12,-4,4],[1,1,2.98,-3.92,0],[1.41,3.45,3.65,-.08,4.05]],
  ferry:[[1.58,0,1.49,-4,4]]
};

function blocked([w,low,high,front,back,x=0]:Panel,t:number){
  const sx=1/(direction.x||1e-12),sy=1/(direction.y||1e-12),sz=1/(direction.z||1e-12);
  const a=(x-w-origin.x)*sx,b=(x+w-origin.x)*sx,c=(low-origin.y)*sy,d=(high-origin.y)*sy;
  const e=(front-origin.z)*sz,f=(back-origin.z)*sz;
  return Math.max(0,Math.min(a,b),Math.min(c,d),Math.min(e,f))<=
    Math.min(t,Math.max(a,b),Math.max(c,d),Math.max(e,f));
}

/** Scratch result is consumed immediately by Match.trace. */
export function traceCrew(v:Vehicle,targets:readonly Soldier[],shooter:Soldier|undefined,
    ox:number,oy:number,oz:number,dx:number,dy:number,dz:number,max:number,custom=false){
  const id=v.freighter?'ferry':v.variant==='standard'?v.type:v.variant;
  inverse.setFromEuler(angles.set(v.freighter?0:v.pitch,v.yaw,v.freighter?0:v.roll)).invert();
  origin.set(ox,oy,oz).sub(v.pos).applyQuaternion(inverse);
  direction.set(dx,dy,dz).applyQuaternion(inverse);
  result.soldier=null;result.t=max;
  for(let i=0;i<v.seats.length;i++){
    const s=v.seats[i];
    if(!s||s===shooter||s.state!=='alive'||!targets.includes(s)||(custom&&s.team!==shooter?.team))continue;
    const yaw=seatTransform(v,i,seat);
    const x=seat.x-.056*Math.sin(yaw),z=seat.z-.056*Math.cos(yaw);
    const h=raySphere(origin.x,origin.y,origin.z,direction.x,direction.y,direction.z,x,seat.y+1.19,z,.226);
    const b=raySphere(origin.x,origin.y,origin.z,direction.x,direction.y,direction.z,seat.x,seat.y+.834,seat.z,.291);
    const t=Math.min(h,b);
    if(t>=result.t)continue;
    result.t=t;result.head=h<b;result.soldier=s;
  }
  if(!result.soldier)return null;
  for(const panel of panels[id])if(blocked(panel,result.t))return null;
  return result;
}
