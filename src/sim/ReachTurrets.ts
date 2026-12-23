import { Euler, Vector3 } from 'three/webgpu';
import { angleDiff, clamp, damp, lerp, smoothstep, yawTo } from '../core/math';
import { award, localPoint } from './ColossusPlatforms';
import type { IronColossus } from './Colossus';
import type { Match } from './Match';
import type { ReachChains } from './ReachChains';
import { ReachRaid, type ReachFlier } from './ReachRaid';
import { ReachRival } from './ReachRival';
import { ReachFlight } from './ReachFlight';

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
  wrap?:boolean;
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
  readonly flight:ReachFlight;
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
  airTrips=0;
  lastAirTrip=-Infinity;
  orbit=0;
  tripLeft=0;
  private sweep=0;
  private bearing=0;
  private chase=16;
  private drift=0;
  private steady=false;
  private dockYaw=0;
  private dockPitch=0;
  private wrap=Array.from({length:14},()=>({...line('trip'),wrap:true}));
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
  get occupant(){return this.seatOwner;}
  syncSeat(seat:number,owner?:Match['player']){
    this.station=this.stations[seat];
    this.seatOwner=this.station?owner:undefined;
  }
  get seated(){return !!this.station;}
  get boarding(){return this.reeling?.kind==='board';}

  constructor(private m:Match,private u:IronColossus,private chains:ReachChains){
    this.raid=new ReachRaid(m,u);
    this.rival=new ReachRival(m,u);
    this.flight=new ReachFlight(m,u);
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
    if(this.flight.active){
      this.flight.cancel();
      if(p && p.spawnCount===this.birth && !p.vehicle && this.station?.deck && p.state!=='dead')
        this.m.colossus!.platforms.attach(p,this.u,'deck');
    }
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
    this.tripLeft=this.progress=this.orbit=0;
    this.targets.length=this.lines.length=0;
    this.queued=this.firing=false;
  }

  private cut(){
    this.flight.circle=false;
    this.tripLeft=this.progress=this.orbit=this.sweep=0;
    this.hooked=this.aimed=this.reeling=this.locked=undefined;
    this.lines.length=this.targets.length=0;
    this.firing=this.queued=false;
  }

  launch(){
    const s=this.station;
    if(!s || this.reeling || !this.flight.launch(s))return false;
    this.dockYaw=s.yaw;
    this.dockPitch=s.pitch;
    this.drift=0;
    if(s.deck)this.m.colossus!.platforms.detach(this.m.player);
    this.cut();
    this.flightView();
    return true;
  }

  recall(){
    if(!this.flight.recall())return false;
    this.cut();
    return true;
  }

  private flightView(){
    const f=this.flight,s=this.station!;
    const blend=f.phase==='launch'?smoothstep(0,.65,f.progress):
      f.phase==='return'?smoothstep(.97,.46,f.progress):1;
    s.yaw=this.dockYaw+angleDiff(this.dockYaw,f.aimYaw)*blend;
    s.pitch=lerp(this.dockPitch,f.aimPitch,blend);
    // Keep the reticle and the ray on the same axis, even with a banked hull.
    const dive=smoothstep(.12,.8,-s.pitch);
    this.eye.set(this.drift,5.25-.12*Math.abs(this.drift),this.chase+4*dive)
      .applyEuler(rotation.set(s.pitch,s.yaw,0)).add(f.pos);
    const pull=f.phase==='launch'?smoothstep(0,.45,f.progress):
      f.phase==='return'?smoothstep(1,.8,f.progress):1;
    if(pull<1){
      offset.copy(s.pos);offset.y+=2.15;
      this.eye.lerp(offset,1-pull);
    }
  }

  pilot(yaw:number,pitch:number,forward:number,strafe:number,climb:number,boost:boolean,
        fire:boolean,cable:boolean,aspect:number,steady=false){
    const f=this.flight;
    if(!f.active || !this.station)return;
    this.chase=clamp(13/aspect,16,39);
    this.steady=steady || aspect<1.25;
    if(f.phase==='flying')f.control(yaw,pitch,forward,strafe,climb,boost);
    this.flightView();
    if(f.phase==='flying')this.control(f.aimYaw,f.aimPitch,fire,cable);
  }

  /** The camera and the projectile ray share a single, full-traverse aim. */
  control(yaw:number,pitch:number,fire:boolean,cable:boolean){
    if(!this.station || this.boarding || this.flight.active && this.flight.phase!=='flying')return;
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
    if(!station || this.flight.active && this.flight.phase!=='flying')return;
    const deckY=u.deck.y-u.pos.y;
    if(!this.flight.active && !station.deck && u.deck.distanceToSquared(this.eye)<340**2){
      localPoint(u,this.board.pos,6,deckY+2.7,12);
      this.targets.push(this.board);
    }
    for(const hand of [0,1] as const){
      const side=c.sides[hand],arm=this.arms[hand];
      if(!side.active || side.lock.distanceToSquared(this.eye)>350**2)continue;
      arm.pos.copy(station.deck || this.flight.active?side.lock:side.wrist);
      arm.label=!hand?'Free shield':c.stage==='F'?'Free gate arm':c.stage==='G'?'Free wrist':'Free palm';
      this.targets.push(arm);
    }
    if(!rival.active || rival.fallen)return;
    for(const leg of this.legs){
      leg.pos.copy(rival.ankles[leg.side]);
      if(leg!==this.hooked && rival.unit.pos.distanceToSquared(this.flight.active?this.flight.pos:this.eye)<210**2)this.targets.push(leg);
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
    this.locked=this.raid.trace(e.x,e.y,e.z,d.x,d.y,d.z,460,this.flight.active?3.5:2.4)?.craft;
  }

  private hawse(out:Vector3){
    const f=this.flight,s=this.station!;
    if(f.active)return out.set(0,-.82,-2.7).applyEuler(rotation.set(f.pitch,f.yaw,f.roll)).add(f.pos);
    return out.set(0,-.52,-1.6).applyEuler(rotation.set(s.pitch,s.yaw,0)).add(this.eye);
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
    this.hawse(this.grip.from);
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
      this.hawse(grip.from);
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
      if(this.flight.active){
        this.flight.circle=true;
        this.bearing=this.azimuth();
        this.sweep=this.orbit=0;
        this.tripLeft=18;
        m.notice('Cable set · Bank left or right to wrap the legs!',true);
      }else{
        this.tripLeft=12;
        m.notice('Cable set · Catch the other ankle!',true);
      }
    }else if(this.hooked!==t){
      this.topple();
    }
  }

  private azimuth(){
    const p=this.flight.pos,h=this.rival.unit.pos;
    return Math.atan2(p.x-h.x,p.z-h.z);
  }

  private topple(){
    const {m,u,flight:f}=this;
    if(this.rival.fallen || !this.rival.active)return;
    this.rival.topple();
    this.hooked=undefined;
    if(this.reeling?.kind==='trip')this.reeling=undefined;
    this.tripLeft=this.orbit=0;
    f.circle=false;
    this.trips++;
    this.releaseAt=m.time+4;
    this.raid.scatter();
    this.heat=0;this.overheated=false;
    u.power=100;
    u.wardAt=-Infinity;
    if(f.active){
      this.airTrips++;
      this.lastAirTrip=m.time;
      award(m,m.player,400,'Aerial takedown');
      m.notice(u.active?'Giant down · Air wing scattered · Ward recharged':'Giant down · Our Colossus is waking!',true);
    }else{
      award(m,m.player,200,'Rival toppled');
      m.notice('Giant down · Air wing scattered · Ward recharged',true);
    }
  }

  /** Wind one continuous line around the feet. Count signed travel so
   * weaving back and forth unwinds the cable instead of earning a trip. */
  private wind(){
    const f=this.flight,h=this.rival.unit.pos,a=this.anchor;
    const angle=this.azimuth(),change=angleDiff(this.bearing,angle);
    this.bearing=angle;
    if(Math.hypot(f.pos.x-h.x,f.pos.z-h.z)>24)this.sweep+=change;
    this.orbit=clamp(Math.abs(this.sweep)/Math.PI,0,1);
    this.hawse(a.from);
    const start=Math.atan2(a.to.x-h.x,a.to.z-h.z);
    const count=Math.ceil(this.orbit*this.wrap.length);
    for(let i=0;i<count;i++){
      const l=this.wrap[i],theta=start+this.sweep*(i+1)/count;
      l.from.copy(a.to);
      a.to.set(h.x+Math.sin(theta)*23,h.y+6+2*i/this.wrap.length,h.z+Math.cos(theta)*20);
      l.to.copy(a.to);
      this.lines.push(l);
    }
    if(this.orbit>=1)this.topple();
  }

  private shoot(){
    const {m,eye:e,station:s}=this;
    if(!s || this.overheated || m.time-this.lastShot<.095)return;
    this.lastShot=m.time;
    this.queued=false;
    this.heat=Math.min(1,this.heat+.058);
    if(this.heat>=1)this.overheated=true;
    const d=direction.set(0,0,-1).applyEuler(rotation.set(s.pitch,s.yaw,0));
    const f=this.flight;
    const ray=this.raid.trace(e.x,e.y,e.z,d.x,d.y,d.z,460,f.active?3.5:2.4);
    let reach=ray?.t ?? 460;
    if(m.col.raycast(e.x,e.y,e.z,d.x,d.y,d.z,reach,obstruction))reach=obstruction.t;
    reach=Math.min(reach,m.terrain.raycast(e.x,e.y,e.z,d.x,d.y,d.z,reach));
    const hit=!!ray && reach>=ray.t;
    this.barrel=-this.barrel;
    const from=f.active?new Vector3(2.2*this.barrel,-.25,-2.35).applyEuler(rotation.set(f.pitch,f.yaw,f.roll)).add(f.pos):
      new Vector3(.78*this.barrel,-.45,-2.25).applyEuler(rotation).add(e);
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
    const platforms=m.colossus!.platforms,f=this.flight;
    let riding=platforms.riders.get(p);
    if(m.over || m.colossus!.assault!.revealing || p!==this.seatOwner || p.spawnCount!==this.birth ||
       p.state!=='alive' || p.vehicle || p.knockdownT>0 || p.draggedBy ||
       (seat.deck && !f.active?riding?.surface!=='deck'||riding.transfer:!!riding)){
      this.leave();return;
    }
    if(f.active){
      f.tick(dt);
      if(f.active){
        // Ease to an over-wing view to show the line winding round the legs.
        const pan=f.circle && !this.steady?7*clamp(this.sweep*2,-1,1):0;
        this.drift=damp(this.drift,pan,pan?5:2,dt);
        p.pos.copy(f.pos);
        p.airborne=true;
        this.flightView();
        if(f.phase!=='flying')return;
      }else{
        p.airborne=false;
        if(seat.deck){
          platforms.attach(p,this.u,'deck');
          riding=platforms.riders.get(p)!;
          riding.x=seat===this.stations[0]?-deckX:deckX;
          riding.z=deckZ;
        }
        p.pos.copy(seat.pos);
      }
    }
    if(riding){
      riding.rise=seat.pos.y-this.u.deck.y;
      p.pos.copy(seat.pos);
    }
    if(this.hooked){
      this.tripLeft=Math.max(0,this.tripLeft-dt);
      if(!rival.active || rival.fallen || !this.tripLeft ||
         f.active && f.pos.distanceToSquared(rival.unit.pos)>225**2){
        this.hooked=undefined;
        this.tripLeft=this.orbit=0;
        f.circle=false;
        if(this.reeling?.kind==='trip')this.reeling=undefined;
        m.notice(f.active?'Cable slipped · Latch onto an ankle again':'Cable slipped · Catch both ankles again');
      }else{
        this.anchor.from.copy(seat.pos);this.anchor.from.y+=1.3;
        this.anchor.to.copy(rival.ankles[this.hooked.side]);
        if(f.active)this.wind();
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
