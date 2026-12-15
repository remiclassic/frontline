import { Euler, Vector3 } from 'three/webgpu';
import { clamp, smoothstep, yawTo } from '../core/math';
import { award, localPoint } from './ColossusPlatforms';
import type { IronColossus } from './Colossus';
import type { Match } from './Match';
import type { ReachChains } from './ReachChains';
import { ReachRaid, type ReachFlier } from './ReachRaid';
import { ReachRival } from './ReachRival';

type Side=0|1;
type Purpose='board'|'free'|'trip';
export interface ReachStation {
  readonly pos:Vector3;
  readonly deck:boolean;
  yaw:number;
  pitch:number;
}
export interface ReachTarget {
  readonly pos:Vector3;
  readonly kind:Purpose;
  readonly side:Side;
  label:string;
}
export interface ReachLine {
  from:Vector3;
  to:Vector3;
  kind:Purpose;
  progress:number;
  tension:number;
}
export interface ReachShot {from:Vector3;to:Vector3;age:number;hit:boolean}
const target=(kind:Purpose,label:string,side:Side=0):ReachTarget=>({kind,label,side,pos:new Vector3()});
const line=(kind:Purpose):ReachLine=>({from:new Vector3(),to:new Vector3(),kind,progress:1,tension:1});
const road=[[-646,9],[-460,8],[-257,7],[156,8],[333,8],[582,7]];
const deckX=5.1, deckZ=-10;
const direction=new Vector3(), offset=new Vector3(), rotation=new Euler(0,0,0,'YXZ');
const obstruction={t:0,nx:0,ny:1,nz:0,mat:0};

/** Two travelling emplacements and a string of ground stations. All cable
 * endpoints, collisions, timers and transfers belong to the simulation. */
export class ReachTurrets {
  readonly stations:ReachStation[]=[];
  readonly raid:ReachRaid;
  readonly rival:ReachRival;
  readonly eye=new Vector3();
  readonly targets:ReachTarget[]=[];
  readonly lines:ReachLine[]=[];
  readonly shots:ReachShot[]=[];
  station?:ReachStation;
  aimed?:ReachTarget;
  locked?:ReachFlier;
  reeling?:ReachTarget;
  progress=0;
  heat=0;
  overheated=false;
  lastShot=-Infinity;
  lastHit=-Infinity;
  lastKill=-Infinity;
  lastCable=-Infinity;
  trips=0;
  tripLeft=0;
  private hooked?:ReachTarget;
  private grip=line('board');
  private anchor=line('trip');
  private snare=line('trip');
  private board=target('board','Board deck');
  private arms=[target('free','Free shield'),target('free','Free palm',1)];
  private legs=[target('trip','Front ankle'),target('trip','Rear ankle',1)];
  private landing=new Vector3();
  private pad=new Vector3();
  private duration=1;
  private birth=0;
  private barrel=1;
  private lifts=[0,0];
  private firing=false;
  private queued=false;
  private releaseAt=0;
  private seatOwner?:Match['player'];
  get seated(){return !!this.station;}
  get boarding(){return this.reeling?.kind==='board';}

  constructor(private m:Match,private u:IronColossus,private chains:ReachChains){
    this.raid=new ReachRaid(m,u);
    this.rival=new ReachRival(m,u);
    for(const side of [0,1]) this.stations.push({deck:true,pos:new Vector3(),yaw:u.yaw,pitch:.16});
    for(const [x,z] of road)this.stations.push({deck:false,
      pos:new Vector3(x,m.terrain.heightAt(x,z),z),yaw:-Math.PI/2,pitch:.22});
    this.place();
    m.ev.on('down',({target})=>{if(target===this.seatOwner)this.leave();});
    m.ev.on('dead',({target})=>{if(target===this.seatOwner)this.leave();});
    m.ev.on('spawn',s=>{if(s===this.seatOwner)this.leave();});
  }

  private place(dt=0){
    for(let i=0;i<2;i++){
      const seat=this.stations[i];
      // Both pedestals telescope above the rails for a clear line down to
      // the chains. The player boards and dismounts at the original footing.
      this.lifts[i]=clamp(this.lifts[i]+(this.station===seat?1:-1)*dt/.72,0,1);
      const lift=3.5*smoothstep(0,1,this.lifts[i]);
      localPoint(this.u,seat.pos,i?deckX:-deckX,this.u.deck.y-this.u.pos.y+lift,deckZ);
      if(this.station!==seat)seat.yaw=this.u.yaw;
    }
    if(this.station){
      this.eye.copy(this.station.pos);
      this.eye.y+=2.15;
    }
  }

  near(){
    const {m}=this,p=m.player,c=m.colossus!;
    if(this.seated || m.over || c.assault?.revealing || !p || p.team!==0 || p.state!=='alive' ||
       p.vehicle || p.dragging || p.draggedBy || p.airborne || p.swimming || p.climbing ||
       p.knockdownT>0 || p.vaulting || c.platforms.locked(p))return;
    const rider=c.platforms.riders.get(p);
    if(rider && rider.surface!=='deck')return;
    for(const seat of this.stations){
      if(seat.deck!==!!rider || Math.abs((seat.deck?this.u.deck.y:seat.pos.y)-p.pos.y)>1.7)continue;
      if((p.pos.x-seat.pos.x)**2+(p.pos.z-seat.pos.z)**2<=(seat.deck?2.25:3.5)**2)return seat;
    }
  }

  /** Keep the walking player clear of the bases without adding moving
   * colliders to the terrain grid used by the infantry. */
  clearBases(){
    const p=this.m.player, rider=this.m.colossus!.platforms.riders.get(p);
    if(this.seated || (rider && rider.surface!=='deck'))return;
    for(const seat of this.stations){
      if(seat.deck!==!!rider || Math.abs((seat.deck?this.u.deck.y:seat.pos.y)-p.pos.y)>2)continue;
      const x=p.pos.x-seat.pos.x,z=p.pos.z-seat.pos.z;
      if(x*x+z*z>=1.22**2)continue;
      const n=Math.hypot(x,z);
      p.pos.x=seat.pos.x+(n?x/n:-1)*1.22;
      p.pos.z=seat.pos.z+(n?z/n:0)*1.22;
    }
  }

  enter(){
    this.place();
    const seat=this.near();
    if(!seat)return false;
    const p=this.m.player;
    this.birth=p.spawnCount;
    this.seatOwner=p;
    this.station=seat;
    const rider=this.m.colossus!.platforms.riders.get(p);
    if(seat.deck && rider){
      // Remember an exit point in the moving deck's frame, not at the
      // roadside position where the player first took the seat.
      this.pad.set(rider.x,0,rider.z);
      rider.x=seat===this.stations[0]?-deckX:deckX;
      rider.z=deckZ;
    }else this.pad.copy(p.pos);
    p.pos.copy(seat.pos);
    p.speed=0;
    this.place();
    this.sockets();
    // On entry face the urgent rescue, the opening grapple, or the next flight.
    const first=this.targets.find(t=>t.kind==='free') ?? (!seat.deck && !this.u.active ? this.board : undefined);
    const aim=first?.pos ?? this.raid.craft.find(f=>!f.falling && f.firedAt===-Infinity)?.pos;
    if(aim){
      offset.subVectors(aim,this.eye);
      seat.yaw=yawTo(offset.x,offset.z);
      seat.pitch=clamp(Math.atan2(offset.y,Math.hypot(offset.x,offset.z)),-1.4,1.4);
    }else{
      seat.yaw=seat.deck?this.u.yaw:-Math.PI/2;
      seat.pitch=.2;
    }
    this.control(seat.yaw,seat.pitch,false,false);
    return true;
  }

  leave(){
    const p=this.seatOwner;
    // A cancelled zip returns to the take-off footing. A new spawn always wins.
    if(p && p.spawnCount===this.birth && !p.vehicle){
      const rider=this.m.colossus!.platforms.riders.get(p);
      if(this.station?.deck && rider?.surface==='deck' && !rider.transfer){
        rider.x=this.pad.x;rider.z=this.pad.z;rider.rise=0;
        localPoint(this.u,p.pos,rider.x,this.u.deck.y-this.u.pos.y,rider.z);
      }else if(!this.station?.deck && !rider){
        p.pos.copy(this.pad);
        p.airborne=false;
      }
    }
    this.seatOwner=this.station=this.reeling=this.aimed=this.locked=this.hooked=undefined;
    this.tripLeft=this.progress=0;
    this.targets.length=this.lines.length=0;
    this.queued=this.firing=false;
  }

  /** The camera and the projectile ray share a single, full-traverse aim. */
  control(yaw:number,pitch:number,fire:boolean,cable:boolean){
    if(!this.station || this.boarding)return;
    this.station.yaw=yaw;
    this.station.pitch=clamp(pitch,-1.4,1.4);
    this.firing=fire;
    this.queued ||= fire && !this.overheated && this.m.time-this.lastShot>=.095;
    this.acquire();
    if(cable && !this.reeling){
      if(this.aimed)this.cast(this.aimed);
      else this.m.notice('Aim at a cable ring to latch on');
    }
  }

  private sockets(){
    const {u,station,chains:c,rival}=this;
    this.targets.length=0;
    if(!station)return;
    const deckY=u.deck.y-u.pos.y;
    if(!station.deck && u.deck.distanceToSquared(this.eye)<340**2){
      localPoint(u,this.board.pos,6,deckY+2.7,12);
      this.targets.push(this.board);
    }
    for(const hand of [0,1] as const){
      const side=c.sides[hand],arm=this.arms[hand];
      if(!side.active || side.lock.distanceToSquared(this.eye)>350**2)continue;
      arm.pos.copy(station.deck?side.lock:side.wrist);
      arm.label=!hand?'Free shield':c.stage==='F'?'Free gate arm':c.stage==='G'?'Free wrist':'Free palm';
      this.targets.push(arm);
    }
    if(!rival.active || rival.fallen)return;
    for(const leg of this.legs){
      leg.pos.copy(rival.ankles[leg.side]);
      if(leg!==this.hooked && rival.unit.pos.distanceToSquared(this.eye)<210**2)this.targets.push(leg);
    }
  }

  private acquire(){
    const s=this.station!,e=this.eye,d=direction.set(0,0,-1).applyEuler(rotation.set(s.pitch,s.yaw,0));
    let best=Math.cos(.245);
    this.aimed=undefined;
    if(!this.reeling)for(const t of this.targets){
      const dot=offset.subVectors(t.pos,e).normalize().dot(d);
      if(dot>best){best=dot;this.aimed=t;}
    }
    this.locked=this.raid.trace(e.x,e.y,e.z,d.x,d.y,d.z,460,2.4)?.craft;
  }

  private cast(t:ReachTarget){
    this.lastCable=this.m.time;
    this.reeling=t;
    this.aimed=undefined;
    this.progress=0;
    const dist=t.pos.distanceTo(this.eye);
    this.duration=t.kind==='board'?clamp(1.35+dist/105,1.6,3.7):t.kind==='free'?1:.65;
    this.grip.kind=t.kind;
    this.grip.progress=this.grip.tension=0;
    this.grip.to.copy(t.pos);
    this.grip.from.set(0,-.52,-1.6).applyEuler(rotation).add(this.eye);
    if(t.kind==='board'){
      this.queued=this.firing=false;
      this.locked=undefined;
    }
  }

  private reel(dt:number){
    const t=this.reeling!,{u,m,grip}=this;
    if(t.kind!=='board' && !this.targets.includes(t)){
      this.reeling=undefined;
      this.progress=0;
      return;
    }
    this.progress=Math.min(1,this.progress+dt/this.duration);
    grip.progress=smoothstep(0,.28,this.progress);
    grip.tension=smoothstep(.25,.78,this.progress);
    grip.to.copy(t.pos);
    if(t.kind==='board'){
      // Clear the armoured flank before coming down beside the starboard seat.
      const v=smoothstep(.22,1,this.progress);
      localPoint(u,this.landing,3.3,u.deck.y-u.pos.y,-10);
      if(v>0){
        m.player.pos.lerpVectors(this.station!.pos,this.landing,v);
        m.player.pos.y+=Math.sin(Math.PI*v)*Math.max(19,(u.deck.y-this.pad.y)*.78);
        m.player.airborne=true;
        this.eye.copy(m.player.pos);
        this.eye.y+=2.15-.5*v;
      }
    }else{
      grip.from.set(0,-.52,-1.6).applyEuler(rotation.set(this.station!.pitch,this.station!.yaw,0)).add(this.eye);
    }
    this.lines.push(grip);
    if(this.progress<1-1e-8)return;
    this.progress=0;
    this.reeling=undefined;
    if(t.kind==='board'){
      const p=m.player,platforms=m.colossus!.platforms;
      platforms.attach(p,u,'deck');
      p.pos.copy(this.landing);
      platforms.constrain(p);
      p.yaw=u.yaw;p.pitch=.08;
      this.leave();
      m.notice('Aboard · Take a deck turret to defend the Colossus',true);
    }else if(t.kind==='free'){
      this.chains.release(t.side,'cable');
    }else if(!this.hooked){
      this.hooked=t;
      this.tripLeft=12;
      m.notice('Cable set · Catch the other ankle!',true);
    }else if(this.hooked!==t){
      this.rival.topple();
      this.hooked=undefined;
      this.tripLeft=0;
      this.trips++;
      this.releaseAt=m.time+4;
      this.raid.scatter();
      this.heat=0;this.overheated=false;
      u.power=100;
      u.wardAt=-Infinity;
      award(m,m.player,200,'Rival toppled');
      m.notice('Giant down · Air wing scattered · Ward recharged',true);
    }
  }

  private shoot(){
    const {m,eye:e,station:s}=this;
    if(!s || this.overheated || m.time-this.lastShot<.095)return;
    this.lastShot=m.time;
    this.queued=false;
    this.heat=Math.min(1,this.heat+.058);
    if(this.heat>=1)this.overheated=true;
    const d=direction.set(0,0,-1).applyEuler(rotation.set(s.pitch,s.yaw,0));
    const ray=this.raid.trace(e.x,e.y,e.z,d.x,d.y,d.z,460,2.4);
    let reach=ray?.t ?? 460;
    if(m.col.raycast(e.x,e.y,e.z,d.x,d.y,d.z,reach,obstruction))reach=obstruction.t;
    reach=Math.min(reach,m.terrain.raycast(e.x,e.y,e.z,d.x,d.y,d.z,reach));
    const hit=!!ray && reach>=ray.t;
    this.barrel=-this.barrel;
    const from=new Vector3(.78*this.barrel,-.45,-2.25).applyEuler(rotation).add(e);
    const to=e.clone().addScaledVector(d,reach);
    this.shots.push({from,to,age:0,hit});
    if(hit){
      this.lastHit=m.time;
      if(this.raid.hit(ray.craft,20))this.lastKill=m.time;
    }else if(reach<460)m.ev.emit('repairSpark',to);
  }

  tick(dt:number){
    if(!(dt>0))return;
    const {m,rival}=this,p=m.player;
    this.place(dt);
    this.raid.tick(dt);
    rival.tick(dt);
    for(let i=this.shots.length-1;i>=0;i--)if((this.shots[i].age+=dt)>.22)this.shots.splice(i,1);
    if(this.overheated || m.time-this.lastShot>.18){
      this.heat=Math.max(0,this.heat-dt*(this.overheated?.53:.58));
      if(this.heat<=.12)this.overheated=false;
    }
    this.lines.length=0;
    if(rival.active && rival.fallen && m.time<this.releaseAt){
      this.snare.from.copy(rival.ankles[0]);
      this.snare.to.copy(rival.ankles[1]);
      this.lines.push(this.snare);
    }
    const seat=this.station;
    if(!seat)return;
    const riding=m.colossus!.platforms.riders.get(p);
    if(m.over || m.colossus!.assault!.revealing || p!==this.seatOwner || p.spawnCount!==this.birth ||
       p.state!=='alive' || p.vehicle || p.knockdownT>0 || p.draggedBy ||
       (seat.deck?riding?.surface!=='deck'||riding.transfer:!!riding)){
      this.leave();return;
    }
    if(riding){
      riding.rise=seat.pos.y-this.u.deck.y;
      p.pos.copy(seat.pos);
    }
    if(this.hooked){
      this.tripLeft=Math.max(0,this.tripLeft-dt);
      if(!rival.active || !this.tripLeft){
        this.hooked=undefined;
        this.tripLeft=0;
        if(this.reeling?.kind==='trip')this.reeling=undefined;
        m.notice('Cable slipped · Catch both ankles again');
      }else{
        this.anchor.from.copy(seat.pos);this.anchor.from.y+=1.3;
        this.anchor.to.copy(rival.ankles[this.hooked.side]);
        this.lines.push(this.anchor);
      }
    }
    this.sockets();
    if(this.reeling){
      this.reel(dt);
      if(!this.reeling)this.sockets();
    }
    if(!this.seated || this.boarding)return;
    this.acquire();
    if(this.firing || this.queued)this.shoot();
  }
}
