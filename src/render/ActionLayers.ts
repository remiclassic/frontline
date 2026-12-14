import { Vector3 } from 'three/webgpu';
import { clamp, damp, smoothstep } from '../core/math';
import type { Soldier } from '../sim/Soldier';
import type { RigInput } from './SoldierRig';

// Shared authored tracks in spine space. Key time is a fraction of the
// simulation action, not a frame index. Each track owns only the named paw.
type Key=readonly [time:number,x:number,y:number,z:number,weight:number];
const tactical:Key[]=[
  [0,0,0,0,0],[.12,-.08,.315,-.36,1],[.27,-.14,.17,-.31,1],
  [.42,-.22,.016,-.155,1],[.56,-.205,.096,-.28,1],[.74,-.086,.32,-.325,1],
  [.85,-.081,.345,-.347,1],[1,0,0,0,0]
];
const empty:Key[]=[
  [0,0,0,0,0],[.1,-.093,.313,-.35,1],[.22,-.148,.09,-.33,1],
  [.32,-.247,.017,-.18,1],[.47,-.2,.135,-.318,1],[.64,-.079,.316,-.36,1],
  [.71,-.08,.35,-.35,1],[.8,-.12,.438,-.293,1],[.88,-.13,.419,-.18,1],[1,0,0,0,0]
];
const cast:Key[]=[
  [0,0,0,0,0],[.18,.365,.65,-.135,1],[.4,.262,.64,-.477,1],
  [.57,.092,.458,-.482,1],[.77,.035,.25,-.345,1],[1,0,0,0,0]
];
const retrieve:Key[]=[
  [0,0,0,0,0],[.24,-.262,.118,-.32,1],[.48,-.24,.046,-.384,1],
  [.76,-.13,.25,-.255,1],[1,0,0,0,0]
];

/** Endpoints fade into the live socket instead of sweeping through zero. */
function sample(keys:Key[],u:number,target:Vector3) {
  if(u<=0||u>=1)return 0;
  let i=1;
  while(keys[i][0]<u)i++;
  const a=keys[i-1], b=keys[i], k=smoothstep(a[0],b[0],u);
  const t=!a[4]?1:!b[4]?0:k;
  target.set(a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2]),a[3]+t*(b[3]-a[3]));
  return a[4]+(b[4]-a[4])*k;
}

export class ActionLayers {
  aim=0;
  wall=0;
  look=0;
  inspectPhase=0;
  swap=0;
  toss=0;
  reload=0;
  pickup=0;
  private inspectAt=-Infinity;
  private cancelled=-Infinity;
  private pickupAt=-Infinity;
  private swapAt=-Infinity;
  private slot=-1;
  private previous=-1;
  private holster=false;
  heldSlot=0;
  private spawn=-1;
  private time=-Infinity;
  private readonly right=new Vector3();
  private readonly left=new Vector3();

  inspect(t:number){this.inspectAt=t;}
  retrieve(t:number){this.pickupAt=t;}
  switchItem(){this.holster=true;}
  update(s:Soldier,I:RigInput,blocked:boolean){
    const {dt,t}=I;
    if(t<this.time||s.spawnCount!==this.spawn){
      this.slot=this.heldSlot=s.cur;
      this.previous=-1;this.holster=false;
      this.swapAt=this.cancelled=-Infinity;
      this.look=this.aim=this.wall=this.reload=this.toss=this.pickup=0;
      this.spawn=s.spawnCount;
    }
    this.time=t;
    if(this.slot!==s.cur){
      this.previous=this.holster?this.heldSlot:-1;
      this.holster=false;
      // An interrupt starts at the hand's current height on the lowering arc.
      this.slot=s.cur;this.swapAt=t-Math.asin(this.swap)*(.32*s.handling.swap)/Math.PI;
    }
    const age=(t-this.swapAt)/(.32*s.handling.swap);
    this.heldSlot=!blocked&&age<.43&&s.slots[this.previous]?this.previous:s.cur;
    this.swap=blocked||age<0||age>1?0:Math.sin(age*Math.PI);
    const throwWeight=blocked?0:sample(cast,(t-s.throwAt)/.42,this.right);
    this.toss=throwWeight;
    const reloading=!blocked&&s.reloadT>0&&s.slot.def.reload>0;
    const active=blocked||reloading||s.sprinting||this.swap>0||throwWeight>0||I.using;
    const aim=active?0:I.aim??s.aimWeight;
    this.aim=damp(this.aim,aim,28,dt);
    const obstruction=active?0:(I.obstruction??0)*(1-.82*this.aim);
    this.wall=damp(this.wall,obstruction,obstruction>this.wall?25:9,dt);
    const start=Math.max(s.inspectAt,this.inspectAt);
    if(active||aim>.12||s.lastShotT>start||s.gait.mode==='dodge')this.cancelled=start;
    const check=(t-start)/2.8;
    this.inspectPhase=clamp(check,0,1);
    const inspect=start>this.cancelled?smoothstep(0,.17,check)*(1-smoothstep(.76,1,check)):0;
    this.look=damp(this.look,inspect,18,dt);
    if(reloading){
      this.reload=sample(s.slot.ammo? tactical:empty,clamp(1-s.reloadT/s.slot.def.reload,0,1),this.left);
    }else this.reload=damp(this.reload,0,22,dt);
    this.pickup=active||this.reload>.005?0:sample(retrieve,(t-this.pickupAt)/.54,this.left);
  }
  solve(hands:Vector3[]){
    if(this.reload>.005||this.pickup)hands[0].lerp(this.left,Math.max(this.reload,this.pickup));
    if(this.toss)hands[1].lerp(this.right,this.toss);
  }
}
