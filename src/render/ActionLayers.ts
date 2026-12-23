import { Vector3 } from 'three/webgpu';
import { reloadPhase } from './ReloadPhase';
import { styleFor } from './viewmodel/Clips';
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

export const STOW_END=.39, DRAW_START=.51;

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
  reloadPhase=-1;
  pickup=0;
  private inspectAt=-Infinity;
  private cancelled=-Infinity;
  private pickupAt=-Infinity;
  private swapAt=-Infinity;
  private slot=-1;
  private requested=false;
  private requestedAt?:number;
  private slotId='';
  private previousId='';
  private holstered=false;
  fromEmpty=false;
  fromSlot=-1;
  swapPhase=1;
  heldSlot=0;
  private spawn=-1;
  private time=-Infinity;
  private readonly right=new Vector3();
  private readonly left=new Vector3();

  inspect(t:number){this.inspectAt=t;}
  retrieve(t:number){this.pickupAt=t;}
  pickupTime(t:number){return clamp((t-this.pickupAt)/.54,0,1);}
  switchItem(t?:number){this.requested=true;this.requestedAt=t;}
  update(s:Soldier,I:RigInput,blocked:boolean){
    const {dt,t}=I;
    const fresh=t<this.time||s.spawnCount!==this.spawn;
    if(fresh){
      this.slot=this.heldSlot=s.cur;
      this.cancelled=-Infinity;
      this.look=this.aim=this.wall=this.reload=this.toss=this.pickup=0;
      this.spawn=s.spawnCount;
    }
    const duration=.32*s.handling.swap;
    const changed=this.slot!==s.cur||this.holstered!==s.holstered;
    const cancel=fresh||blocked||I.using||s.reloadT>0||t-s.throwAt<.42||s.gait.wallRun>0||
      t-this.time>.25||dt>.25||(!changed&&this.slotId!==s.slot.def.id)||
      (this.fromSlot>=0&&s.slots[this.fromSlot]?.def.id!==this.previousId);
    if(cancel||(changed&&(!this.requested&&!I.playback||s.holstered&&this.holstered))){
      this.fromSlot=-1;
    }else if(changed){
      // Preserve the leg that's on screen. A stow ends with a hand
      // dropping to the side, a draw starts with the reverse reach.
      const age=this.swapPhase;
      const stowing=this.fromSlot>=0&&!this.fromEmpty&&age<STOW_END;
      const empty=this.fromSlot<0?this.holstered:!stowing&&(this.holstered||age<DRAW_START);
      let phase=0;
      if(empty){
        if(s.holstered){
          // Return to rest before the incoming item has left its mount.
          phase=1-(1-STOW_END)*Math.min(1,age/DRAW_START);
          this.fromSlot=this.slot;
          this.previousId=this.slotId;
        }else{
          if(this.holstered&&this.fromSlot===s.cur)phase=DRAW_START*(1-age)/(1-STOW_END);
          this.fromSlot=s.cur;
          this.previousId=s.slot.def.id;
        }
      }else{
        if(stowing)phase=age;
        else{
          this.fromSlot=this.slot;
          this.previousId=this.slotId;
          phase=STOW_END*(1-age)/(1-DRAW_START);
        }
        if(!s.holstered&&s.cur===this.fromSlot)phase=1-(1-DRAW_START)*Math.min(1,phase/STOW_END);
      }
      this.fromEmpty=empty&&!s.holstered;
      this.swapAt=(this.requestedAt??t)-phase*duration;
    }
    // Zoom and construction also emit switch. Consume a same-slot event now.
    this.requested=false;
    this.requestedAt=undefined;
    this.time=t;
    this.holstered=s.holstered;
    this.slot=s.cur;
    this.slotId=s.slot.def.id;
    if(this.fromSlot>=0&&s.slots[this.fromSlot]?.def.id!==this.previousId)this.fromSlot=-1;
    const age=this.swapPhase=this.fromSlot<0?1:clamp((t-this.swapAt)/duration,0,1);
    if(age>=1){this.fromSlot=-1;this.fromEmpty=false;}
    this.heldSlot=this.fromSlot>=0&&age<STOW_END?this.fromSlot:s.cur;
    this.swap=this.fromSlot<0?0:Math.sin(age*Math.PI);
    const throwWeight=blocked?0:sample(cast,(t-s.throwAt)/.42,this.right);
    this.toss=throwWeight;
    this.reloadPhase=blocked?-1:reloadPhase(s,t);
    const reloading=this.reloadPhase>=0;
    const active=blocked||s.holstered||reloading||s.sprinting||this.swap>0||throwWeight>0||I.using;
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
      const phase=this.reloadPhase, style=styleFor(s.slot.def.id);
      this.reload=sample(s.slot.ammo? tactical:empty,phase,this.left);
      const outward=smoothstep(.17,.3,phase)*(1-smoothstep(.32,.43,phase));
      const inward=smoothstep(.41,.5,phase)*(1-smoothstep(.53,.625,phase));
      this.left.x-=outward*(style.swing-1)*.105+inward*(style.arc-1)*.14;
      this.left.z+=outward*style.twist*.038;
    }else this.reload=damp(this.reload,0,22,dt);
    this.pickup=active||this.reload>.005?0:sample(retrieve,this.pickupTime(t+(I.sampleOffset??0)),this.left);
  }
  solve(hands:Vector3[]){
    if(this.reload>.005||this.pickup)hands[0].lerp(this.left,Math.max(this.reload,this.pickup));
    if(this.toss)hands[1].lerp(this.right,this.toss);
  }
}
