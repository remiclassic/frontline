import { Vector3 } from 'three/webgpu';
import { WEAPONS } from '../config';
import { refillDuration } from '../render/ReloadPhase';
import { clamp, damp, smoothstep } from '../core/math';
import { Soldier } from '../sim/Soldier';
import { MovementActions } from '../sim/MovementActions';
import { integrateStride } from '../sim/FootMotion';
import { CROUCH_SPEED } from '../sim/Gait';
import { Vehicle } from '../sim/Vehicle';
import { SeatMotion } from '../render/SeatMotion';
import { CasualtyMotion } from '../render/CasualtyMotion';
import type { RigInput } from '../render/SoldierRig';
import type { CharacterId } from '../render/creatures/Fox';
import { characterLabel } from '../render/creatures/Species';
import type { Door } from '../world/Dynamic';
import type { Emote } from '../warcamp/CampActor';
import { SOCIAL_EMOTES } from '../warcamp/Emotes';

export const TRAVEL=['idle','walk','jog','run','sprint','backpedal','strafe left','strafe right','diagonal','back left','back right','forward left','cobbles',
  'slide','circle','reverse','sprint stop','pivot','crouch','crouch walk','prone','crawl','dodge','jump','vault','window','swim','ladder','trench','stairs','slope'] as const;
export const ACTIONS=['none','aim','fire','aim high','wall aim','reload','empty reload','inspect','switch','throw','melee','use','bandage','pickup','cover',
  'door','revive','drag','carry','board','drive','gunner','moving deck','creature ride','hit left','hit right','blast','knockdown','incapacitated','death',
  'field wave','field point','field cheer','field rally','tag','startle'] as const;
export const CAMP=['unarmed',...SOCIAL_EMOTES.map(e=>e.id),'talk','listen','eat','supplies','study','tinker'] as const;
export type Travel=typeof TRAVEL[number];
export type Action=typeof ACTIONS[number]|typeof CAMP[number];
const signals:Partial<Record<Action,Soldier['gesture']>>={
  'field wave':'wave','field point':'point','field cheer':'cheer','field rally':'signal',tag:'tag',startle:'startle'
};
export type Cast=CharacterId|'rowan';
const speed:Partial<Record<Travel,number>>={walk:1.55,jog:3.1,run:5.1,sprint:7.65,backpedal:-2.6,
  'crouch walk':CROUCH_SPEED,crawl:1.13,circle:4.45,diagonal:3.4,swim:2.3,stairs:1.36,slope:2.1,trench:1.57,jump:3.6};
const secured=new Set<Action>(['door','revive','cover','wall aim','board','drive','gunner','moving deck','creature ride','knockdown','incapacitated','death','sit','eat','dance']);
export const isCamp=(action:Action)=>CAMP.some(q=>q===action);
export const isSeat=(action:Action)=>action==='board'||action==='drive'||action==='gunner';
export const campAction=(action:Action):Emote=>action==='supplies'?'carry':action==='unarmed'?'idle':action==='eat'?'sit':action as Emote;

/** Independent scene inputs for the production simulation and skeleton. No
 * changes to a match, saved outfits, key bindings or inventory. */
export class MotionStudy {
  travelScale=1;
  readonly soldier:Soldier;
  readonly patient=new Soldier(5,'Companion',0,'medic');
  readonly vehicle=new Vehicle(0,{x:0,z:0,yaw:0,team:0,type:'rover'},'sidecar');
  readonly seat=new SeatMotion();
  readonly transfer=new CasualtyMotion();
  readonly deck=new Vector3();
  readonly door:Door={id:0,x:0,y:0,z:-.42,yaw:0,w:1.12,h:2.15,open:false,swing:0,autoT:0,col:null};
  private readonly motion={velX:0,velZ:0,stepX:0,stepZ:0};
  private readonly actions=new MovementActions();
  readonly frame:RigInput={t:0,dt:0,prone:0,crouch:0,lie:0,move:0,kick:0,reviving:false,ground:(x,z)=>this.floor(x,z)};
  readonly travel:Travel;
  readonly session:RigInput={...this.frame,lie:1};
  private last=-1;
  doorEvent=false;
  pickupEvent=false;
  constructor(readonly id:Cast,travel:Travel,readonly action:Action,item:string){
    this.travel=secured.has(action)?'idle':travel;
    const label=characterLabel(id==='rowan'?'stag':id);
    const s=this.soldier=new Soldier(2,label.name,0,label.cls);
    s.isPlayer=true;s.state='alive';s.spawnCount=1;
    const def=WEAPONS[item]??s.slot.def;
    s.slots[0]={def,ammo:action==='empty reload'?0:Math.max(1,def.mag-1),reserve:def.reserve,mode:0};
    if(s.slots[1]?.def.id===def.id)s.slots[1]={def:WEAPONS.rifle,ammo:30,reserve:90,mode:0};
    this.patient.state='down';
    if(isSeat(action))s.pos.x=action==='gunner'?1.36:-1.38;
    s.pos.y=this.floor(s.pos.x,s.pos.z);
  }

  floor(x:number,z:number) {
    if(this.travel==='cobbles')return .038*Math.sin(2.5*z+x)+.051*Math.sin(4*x-2*z)+.019*Math.cos(7*z-3*x);
    if(this.travel==='slope')return x*.103-z*.205;
    if(this.travel==='stairs')return -.174*Math.floor((z+.28)/.56);
    if(this.travel==='trench'){
      const u=Math.abs(((z%8+8)%8)-4);
      return -Math.min(5,Math.max(0,Math.floor((3-u)/.39)))*.19;
    }
    return 0;
  }

  step(dt:number){
    const s=this.soldier,g=s.gait,I=this.frame,m=this.motion,a=this.action,p=this.travel;
    I.dt=dt;I.t+=dt;
    const t=I.t,refill=refillDuration(s.slot.def.id),duration=s.slot.def.reload||refill||2.1;
    const cycle=a==='reload'||a==='empty reload'?duration+1:3.6;
    const r=t%cycle,trigger=r>=.44&&(this.last<.44||this.last>r);
    this.last=r;
    this.pickupEvent=trigger&&a==='pickup';this.doorEvent=trigger&&a==='door';
    this.door.swing=smoothstep(.44,.85,r)*(1-smoothstep(2.1,2.54,r));
    if(a==='door'&&r>=2.1&&r<2.1+dt)this.doorEvent=true;
    if(trigger){
      const gesture=signals[a];
      if(gesture){
        s.gesture=gesture;
        s.gestureUntil=t+(gesture==='tag'?.38:gesture==='startle'?.55:2);
      }
      if(a==='throw')s.throwAt=t;
      if(a==='inspect')s.inspectAt=t;
      if(a==='blast'||a==='hit left'||a==='hit right'||a==='death'||a==='incapacitated'||a==='knockdown')
        s.impact(t,s.pos.x+(a==='hit left'?-1:1),s.pos.z-(a==='blast'?1:0),60,a==='blast');
    }
    s.state=r>.44&&r<2.54?(a==='death'?'dead':a==='incapacitated'?'down':'alive'):'alive';
    s.knockdownT=a==='knockdown'&&r>.44?Math.max(0,2.43-r):0;
    s.lastHurtT=s.impactAt;
    const loading=(a==='reload'||a==='empty reload')&&r>.44;
    s.slot.refillAt=loading&&refill?t-r+.44:undefined;
    s.reloadT=loading&&!refill?Math.max(0,duration+.44-r):0;
    s.treatT=a==='bandage'?1:0;
    if(a==='switch')s.cur=r>.44&&r<2.04&&s.slots.length>1?1:0;
    const high=a==='wall aim'||a==='aim high';
    const lift=high?smoothstep(.55,1.57,r)*(1-smoothstep(2.32,3.12,r)):0;
    const firing=a==='fire'||high&&r>1.3&&r<2.5;
    s.pitch=1.28*lift;
    s.aimWeight=I.aim=damp(s.aimWeight,Number(a==='aim'||a==='fire'||high&&r>.48&&r<2.68),16,dt);
    I.obstruction=a==='cover'?this.door.swing:0;
    s.wallBrace=a==='wall aim'?smoothstep(.15,.57,r)*(1-smoothstep(2.76,3.34,r)):a==='cover'?I.obstruction:0;
    s.wallSide=a==='wall aim'?-1:0;
    // On a side wall the head sweep limits the lean into the surface.
    // The corner example has an open shoulder and can extend fully.
    s.lean=s.wallBrace*(a==='wall aim'?-.21:1);
    if(a==='melee'&&(s.slot.def.id==='sabre'||s.slot.def.id==='winterblade')){
      const interval=60/s.slot.def.rpm;
      if(r>=.32&&r<.32+3*interval&&t-s.lastShotT>=interval){
        s.chainSword(s.slot.def.id,t,interval);
        s.lastShotT=t;
      }
    }else if((firing||a==='melee')&&t-s.lastShotT>(firing?.42:1.15))s.lastShotT=t;
    I.kick=firing?Math.max(0,1-(t-s.lastShotT)*14):0;
    I.reviving=a==='revive';I.patient=I.reviving?this.patient:undefined;
    s.dragging=a==='drag'||a==='carry'?this.patient:null;
    s.carrying=a==='carry'&&r>.5&&r<2.72;I.using=a==='use';
    this.patient.draggedBy=s.dragging?s:null;
    s.vehicle=isSeat(a)&&(a!=='board'||r>.44&&r<2.17)?this.vehicle:null;
    s.seat=s.vehicle?(a==='gunner'?1:0):-1;
    this.vehicle.speed=a==='drive'?7+Math.sin(t*3)*3:0;
    this.vehicle.steer=Math.sin(t*2)*.56;
    this.vehicle.mounts[0].yaw=.7*Math.sin(t*1.4);
    s.sprinting=p==='sprint'||p==='sprint stop'&&r<1.6;
    s.prone=p==='prone'||p==='crawl';
    s.crouch=p==='crouch'||p==='crouch walk'||a==='cover';
    s.climbing=p==='ladder';s.swimming=p==='swim';
    s.ladder=s.climbing?{x:0,z:-.2,y0:0,y1:4.5,yaw:0}:undefined;
    const vault=p==='vault'||p==='window';
    s.vaultPhase=Math.max(0,Math.min(1,(r-.44)/.74));
    s.hauling=a==='supplies';
    s.vaulting=vault&&r>.44&&r<1.18;
    s.airborne=s.vaulting||p==='jump'&&r>.44&&r<1.09;
    let forward=speed[p]??0,side=p==='strafe left'?-3.3:p==='strafe right'?3.3:p==='diagonal'?3.4:0;
    if(p==='slide'){
      forward=r<.75?7.5:r<1.37?9-8*(r-.75):0;
      s.crouch=r>=.75&&r<1.37;
      s.sprinting=r<.75;
    }
    if(p==='reverse')side=r<1.2?5:r<2.4?-5:0;
    if(p==='sprint stop')forward=s.sprinting?7.66:0;
    if(p==='cobbles')forward=1.95;
    if(p==='forward left'){forward=3.4;side=-3.4;}
    if(p==='back left'||p==='back right'){forward=-2.45;side=p==='back left'?-2.45:2.45;}
    forward*=this.travelScale;side*=this.travelScale;
    if(p==='dodge'&&trigger)this.actions.start(s.yaw,1,0);
    if(p==='circle')s.yaw+=dt*1.34;
    if(p==='pivot')s.yaw=Math.PI*smoothstep(.25,1.41,r)*(1-smoothstep(1.9,3.2,r));
    const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
    const vx=side*c-forward*sn,vz=-side*sn-forward*c;
    g.begin(s);g.requestedX=vx;g.requestedZ=vz;
    integrateStride(m,vx,vz,!vx&&!vz?27:s.sprinting?13.5:17,dt);
    this.actions.blend(m,g,s.yaw,dt);
    s.pos.x+=m.stepX;s.pos.z+=m.stepZ;
    if(vault){
      const section=Math.floor(t/cycle);
      s.pos.z=-3*(section+smoothstep(.21,1.48,r));
      s.vaultPoint={x:0,y:.78,z:-1.48-3*section};
    }
    s.pos.y=this.floor(s.pos.x,s.pos.z);
    if(s.airborne){
      const u=(r-.44)/(vault?.74:.65);
      s.pos.y+=4*u*(1-u)*(vault?1.03:.894);
    }
    if(s.climbing)s.pos.y=1.36*(1-Math.cos(1.31*t));
    if(a==='moving deck'){
      I.platform=this.deck.set(Math.sin(t)*1.21,.18*Math.sin(2*t),-.62*t);
      I.platformYaw=s.yaw=.45*Math.sin(t);
      s.pos.copy(this.deck);
    }
    if(a==='moving deck')g.step(s,dt,0,0,0);
    else g.finish(s,dt);
    if(p==='slide'&&s.crouch){
      const elapsed=r-.75;
      g.slidePhase=elapsed/.62;
      g.slide=smoothstep(0,.105,elapsed)*smoothstep(0,.18,.62-elapsed);
      g.travelForward=1;
      g.mode='slide';
    }else if(p==='slide')g.slide=0;
    s.speed=g.speed;
    this.patient.pos.copy(s.pos).addScaledVector(this.direction.set(sn,0,c),I.reviving?-.51:.82);
    this.patient.reviveProg=(t%2)/2;
    const down=s.state!=='alive'||s.knockdownT>0;
    I.lie=damp(I.lie,Number(down),down?7:5,dt);
    I.crouch=damp(I.crouch,Number(s.crouch),10,dt);
    I.prone=damp(I.prone,Number(s.prone),6,dt);
    I.move=damp(I.move,clamp(g.speed/(s.prone?1.2:3.4),0,1),13,dt);
    this.session.t=t;this.session.dt=dt;
  }
  private readonly direction=new Vector3();
}
