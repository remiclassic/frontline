import { amberStride } from '../world/atlas/Amber';
import { DEFAULT_MECH, MECH_COST, MECH_FRAMES, type MechLoadout } from '../core/Mechs';
import { angleDiff, clamp, damp, yawTo } from '../core/math';
import { HQ, MAP_HALF, WATER_Y } from '../world/Layout';
import type { Match } from './Match';
import type { Soldier } from './Soldier';
import { Vehicle } from './Vehicle';

export const mechEye = (v: Vehicle) => v.spec.height * .87;

export const MECH_DESCENT=2.6, MECH_BRAKE=.75, MECH_SETTLE=.9;
export interface MechDrop {
  x:number; y:number; z:number; yaw:number;
  impact:number;
  caller:Soldier; spawn:number;
  phase:'inbound'|'braking'|'landed'|'online';
}

/** Seconds relative to ground contact. The two arcs meet at 31 m/s.
 * The jets arrest the fall but leave a final 7 m/s for the suspension. */
export function dropAltitude(t:number) {
  if(t>=0)return 0;
  const s=clamp(-t,0,MECH_DESCENT);
  if(s<=MECH_BRAKE)return s*(7+8*(s/MECH_BRAKE)**2);
  const coast=s-MECH_BRAKE;
  return 15*MECH_BRAKE+coast*(31-4*coast);
}

function onFoot(p:Soldier) {
  return p.state==='alive' && !p.vehicle && !p.airborne && !p.swimming &&
    !p.vaulting && !p.climbing && p.knockdownT<=0 && !p.dragging;
}

interface Stride {
  vx:number; vz:number;
  target:Vehicle|null; scan:number; aimAt:number;
  path:number[]; next:number; routeAt:number;
}

function company(team:number,slot:number): MechLoadout {
  const frames = ['assault','scout','siege','support','assault','scout'] as const;
  return {frame:frames[slot%frames.length], paint:team?'crimson':'royal', crest:team?'stag':'tower', charm:'none'};
}

/** Keep the fleet stable from the first replay sample. A stored frame has no
 * presence in the world until its owner deploys it. */
export class MechBay {
  readonly personal: Vehicle;
  private readonly hangar = new Map<Soldier, Vehicle>();
  private readonly motion = new Map<Vehicle, Stride>();
  /** Retain the original site and time for battle film seeks after boarding. */
  drop?:MechDrop;
  get called() { return !!this.drop; }
  get arriving() { return this.drop && this.drop.phase!=='online' ? this.drop : undefined; }
  private announced = false;
  get score() { return Math.max(0,Math.floor(this.m.playerSummary().score)); }
  get ready() { return !this.arena && !this.called && (this.announced || this.score >= MECH_COST); }

  constructor(private m:Match, readonly arena:boolean, next:()=>number) {
    for (const s of arena ? m.soldiers : [m.player]) {
      const outfit = s.isPlayer ? {...(m.opts.mech ?? DEFAULT_MECH)} : company(s.team,m.teams[s.team].indexOf(s));
      const f = MECH_FRAMES[outfit.frame];
      const v = new Vehicle(next(), {team:s.team,type:'apc',...HQ[s.team],yaw:0});
      v.mech = outfit;
      v.spec = {...v.spec, name:f.name+' mech', role:f.effect, hp:f.hp, height:f.height,
        hx:f.width, hz:f.width*.84, maxSpeed:f.speed, accel:26, seats:1, ammo:f.clip, tickets:0,
        bulletFactor:.24, cam:[10.5,f.height+1.45]};
      v.seats = [null];
      v.reserved = true;
      v.alive = false;
      v.pos.y = -1000;
      this.hangar.set(s,v);
      m.vehicles.push(v);
    }
    this.personal = this.hangar.get(m.player)!;
  }

  private clear(v:Vehicle,x:number,y:number,z:number) {
    const m=this.m,r=v.spec.hx+.15;
    const height=v.spec.height+(this.arena?.4:dropAltitude(-MECH_DESCENT));
    return !m.nav.isBlocked(x,z) && !m.col.resolveCircle({x,z},r,y,height,.35) &&
      !m.vehicles.some(o=>o.alive && Math.hypot(x-o.pos.x,z-o.pos.z)<r+Math.hypot(o.spec.hx,o.spec.hz));
  }

  /** Arena starts spread around the pad. On foot, search a fan in sight of
   * the caller, with room to watch the approach and a clear sky overhead. */
  landing(s:Soldier,x:number,z:number,yaw:number) {
    const m=this.m, v=this.arena ? this.hangar.get(s)! : this.personal;
    for(let i=0;i<(this.arena?97:36);i++){
      const side=Math.floor(i/4);
      const a=yaw+(this.arena?i*2.399963:Math.ceil(side/2)*(side%2?1:-1)*.22);
      const r=this.arena?(i===0?0:3.6+Math.floor((i-1)/8)*1.6):[8.2,10,6.4,4.6][i%4];
      const px=x-Math.sin(a)*r,pz=z-Math.cos(a)*r;
      if(Math.max(Math.abs(px),Math.abs(pz))>MAP_HALF-4) continue;
      const y=m.terrain.heightAt(px,pz);
      if(y<WATER_Y-.25 || !this.clear(v,px,y,pz))continue;
      if(!this.arena && (m.reachableSupply(s,px,y,pz,11)===Infinity ||
        m.soldiers.some(o=>!o.vehicle && o.state!=='dead' && Math.hypot(px-o.pos.x,pz-o.pos.z)<v.spec.hx+.6)))continue;
      return {x:px,z:pz,yaw};
    }
  }

  private place(v:Vehicle, point:{x:number;z:number;yaw:number}) {
    v.reset();
    v.pos.set(point.x,this.m.terrain.heightAt(point.x,point.z),point.z);
    v.turretYaw=v.yaw=point.yaw;
    v.turretPitch=-.035;
    this.motion.set(v,{vx:0,vz:0,target:null,scan:0,aimAt:0,path:[],next:0,routeAt:0});
  }

  deploy(s:Soldier, point:{x:number;z:number;yaw:number}) {
    const m=this.m,v=this.arena?this.hangar.get(s)!:this.personal;
    this.place(v,point);
    if(!m.enterVehicle(s,v)) { v.alive=false; return false; }
    s.pos.copy(v.pos);
    m.ev.emit('vehicleRespawn',v);
    return true;
  }

  call(yaw=this.m.player.yaw) {
    const m=this.m,p=m.player;
    if(this.arena || m.over) return false;
    if(this.arriving){m.notice('Mech drop in progress');return false;}
    if(this.called){ m.notice(this.personal.alive?'Your mech is already in the field':'Mech lost · one call per battle'); return false; }
    if(!this.ready){ m.notice('Mech call · '+this.score+' / '+MECH_COST+' score'); return false; }
    if(!onFoot(p)){
      m.notice('Call your mech on foot from firm ground'); return false;
    }
    const point=this.landing(p,p.pos.x,p.pos.z,yaw);
    if(!point){ m.notice('Face clear ground to call your mech'); return false; }
    this.drop={...point,y:m.terrain.heightAt(point.x,point.z),impact:m.time+MECH_DESCENT,
      caller:p,spawn:p.spawnCount,phase:'inbound'};
    m.ev.emit('mechInbound',this.drop);
    return true;
  }

  private approach(d:MechDrop) {
    const m=this.m,v=this.personal,t=m.time-d.impact;
    if(d.phase==='inbound' && t>=-MECH_BRAKE){
      d.phase='braking';
      m.ev.emit('mechBrake',d);
    }
    if(d.phase==='braking' && t>=0){
      // A vehicle or a new structure may have crossed into the drop zone.
      if(!this.clear(v,d.x,d.y,d.z)){
        this.drop=undefined;
        m.notice('Landing blocked · call your mech again');
        return;
      }
      this.place(v,d);
      d.phase='landed';
      m.ev.emit('vehicleRespawn',v);
      m.ev.emit('mechDrop',v);
    }
    if(d.phase==='landed' && t>=MECH_SETTLE){
      d.phase='online';
      if(!v.alive)return;
      const p=m.player;
      if(p===d.caller && p.spawnCount===d.spawn && onFoot(p) &&
        m.reachableSupply(p,v.pos.x,v.pos.y,v.pos.z,12)<Infinity && m.enterVehicle(p,v))p.pos.copy(v.pos);
      m.ev.emit('mechOnline',v);
    }
  }

  activate(v:Vehicle) {
    const m=this.m,p=v.driver;
    if(!v.mech || !p || !v.alive || m.over || v.abilityReady>m.time) return false;
    const f=MECH_FRAMES[v.mech.frame];
    v.abilityReady=m.time+f.cooldown*(m.fleet?.drive(v)==='relay'?.85:1);
    v.abilityUntil=m.time+f.duration;
    let spotted=0;
    if(v.mech.frame==='scout'){
      for(const q of m.vehicles){
        if(!q.alive || !q.occupied || q.team===v.team || q.pos.distanceToSquared(v.pos)>95**2)continue;
        m.addMark(v.team,'vehicle',q.pos.x,q.pos.y+q.spec.height+1,q.pos.z,p.name,q.spec.name,8,null,q);
        spotted++;
      }
      for(const e of m.teams[1-v.team]){
        if(e.state!=='alive' || e.vehicle || e.dist2(v)>95**2)continue;
        m.addMark(v.team,'infantry',e.pos.x,e.pos.y+2,e.pos.z,p.name,'Contact',8,e);
        spotted++;
      }
    }
    if(p.isPlayer) m.notice(f.ability+(v.mech.frame==='scout'?' · '+spotted+' contacts':''),true);
    m.ev.emit('mechPulse',v);
    return true;
  }

  update(dt:number) {
    if(!this.arena){
      if(this.arriving)this.approach(this.arriving);
      if(!this.announced && this.ready){
        this.announced=true;
        this.m.ev.emit('mechReady',this.personal);
      }
      return;
    }
    for(const s of this.m.soldiers) {
      if(!s.ai)continue;
      if(s.state==='dead' && s.respawnT<=0 && this.m.tickets[s.team]>0)this.m.spawn(s,'hq');
      if(s.vehicle?.alive)this.pilot(s.vehicle,this.motion.get(s.vehicle)!,dt);
    }
  }

  /** A biped can strafe independently of the turret. Rotate the pelvis toward
   * travel and reverse the stride when backing up, keeping the torso forward. */
  walk(v:Vehicle,dt:number) {
    if(!v.alive)return;
    const m=this.m, b=this.motion.get(v)!, frame=v.mech!.frame;
    v.cooldown=Math.max(0,v.cooldown-dt);
    if(!v.cooldown && !v.ammo) v.ammo=v.spec.ammo;
    if(!v.driver)v.throttle=v.steerIn=0;
    const boost=v.abilityUntil>m.time;
    if(boost && frame==='support' && v.driver){
      for(const ally of m.vehicles){
        if(!ally.alive || ally.team!==v.team || ally.hp>=ally.spec.hp || ally.pos.distanceToSquared(v.pos)>22**2)continue;
        const repaired=Math.min(ally.spec.hp-ally.hp,60*dt*(v.driver.loot?.repair??1));
        ally.hp+=repaired;
        if (ally!==v) m.fieldSupport(v.driver,'repair',repaired);
        if(Math.floor(m.time*3)!==Math.floor((m.time-dt)*3))m.ev.emit('repairSpark',{x:ally.pos.x,y:ally.pos.y+1.8,z:ally.pos.z});
      }
    }
    const c=Math.cos(v.turretYaw),s=Math.sin(v.turretYaw);
    const length=Math.max(1,Math.hypot(v.throttle,v.steerIn));
    const heat=m.battle.map==='amber'?amberStride(m.time,v.pos.x,v.pos.z):1;
    const max=v.spec.maxSpeed*heat*(boost && frame==='assault'?1.47:1)*(v.driver?.loot?.vehicleSpeed(v)??1)/length;
    const response=m.fleet?.drive(v)==='stride'?10:8;
    b.vx=damp(b.vx,(-s*v.throttle-c*v.steerIn)*max,response,dt);
    b.vz=damp(b.vz,(-c*v.throttle+s*v.steerIn)*max,response,dt);
    const reverse=b.vx*s+b.vz*c>.05;
    const face=Math.hypot(b.vx,b.vz)>.4?yawTo(b.vx,b.vz)+(reverse?Math.PI:0):v.turretYaw;
    v.steer=clamp(angleDiff(v.yaw,face),-1,1);
    v.yaw+=clamp(angleDiff(v.yaw,face),-dt*5,dt*5);
    const p=v.pos,r=v.spec.hx, next={x:p.x+b.vx*dt,z:p.z+b.vz*dt};
    for(const other of m.vehicles){
      if(other===v || !other.alive || Math.abs(other.pos.y-p.y)>4)continue;
      const dx=next.x-other.pos.x,dz=next.z-other.pos.z,d=Math.hypot(dx,dz);
      const gap=r+other.spec.hx+.25;
      if(d<gap && d>.001){
        const push=(gap-d)*(other.mech && other.driver?.ai ? .6:1)/d;
        next.x+=dx*push;next.z+=dz*push;
      }
    }
    m.props.resolve(v,next,r,.55,b.vx,b.vz);
    const x=clamp(next.x,4-MAP_HALF,MAP_HALF-4),z=clamp(next.z,4-MAP_HALF,MAP_HALF-4);
    const y=m.groundAt(x,z,p.y+.65);
    const travel=Math.hypot(x-p.x,z-p.z);
    if(y>=WATER_Y-1.25 && Math.abs(y-p.y)<1.35){
      p.set(x,y,z);
      v.speed=(reverse?-1:1)*Math.min(travel/Math.max(.001,dt),v.spec.maxSpeed*1.5);
      const prev=v.wheelSpin;
      v.wheelSpin+=Math.min(travel*1.75,dt*13);
      if(v.driver && Math.floor(prev/Math.PI)!==Math.floor(v.wheelSpin/Math.PI))m.ev.emit('mechStep',v);
    }else v.speed=0;
    if(v.driver){v.driver.pos.copy(p);v.driver.yaw=v.turretYaw;}
  }

  /** Pilots choose a lane and a visible target separately. A defended point
   * can keep moving under fire, and cover breaks target acquisition. */
  private pilot(v:Vehicle,b:Stride,dt:number) {
    const m=this.m, t=m.time, pilot=v.driver!, p=v.pos, y=p.y+mechEye(v);
    if(t>=b.scan || b.target && !b.target.alive){
      b.scan=t+.23;
      let best=155, target:Vehicle|null=null;
      for(const e of m.vehicles){
        if(!e.alive || e.team===v.team)continue;
        const dx=e.pos.x-p.x, dz=e.pos.z-p.z, dy=e.pos.y+e.spec.height*.57-y;
        const d=Math.hypot(dx,dy,dz);
        if(d>=best || d<.01 || m.trace(v.team,p.x,y,p.z,dx/d,dy/d,dz/d,d,v).vehicle!==e)continue;
        best=d; target=e;
      }
      if(b.target!==target) b.aimAt=t+.5*pilot.ai!.reactMul;
      b.target=target;
      if(t>=v.abilityReady && (v.mech!.frame==='support'?v.hp<v.spec.hp*.8:!!target))this.activate(v);
    }
    const slot=m.teams[v.team].indexOf(pilot);
    if(t>=b.routeAt){
      b.routeAt=t+1.8+slot*.13;
      let goal=HQ[1-v.team];
      if(m.objectives.length){
        const lane=(slot+pilot.deaths)%m.objectives.length;
        const o=m.objectives[lane];
        const dest=o.owner!==v.team || o.contested || slot<2 ? o :
          m.objectives.find(q=>q.contested || q.owner!==v.team)??o;
        goal=dest.def;
      }else{
        let nearest=Infinity;
        for(const e of m.vehicles)if(e.team!==v.team && e.alive){
          const d=e.pos.distanceToSquared(p);
          if(d<nearest){goal=e.pos;nearest=d;}
        }
      }
      const tx=goal.x+Math.sin(slot*2.4)*5, tz=goal.z+Math.cos(slot*2.4)*5;
      b.path=m.nav.findPath(p.x,p.z,tx,tz,true);
      b.next=0;
    }
    while(b.next+2<b.path.length && Math.hypot(b.path[b.next]-p.x,b.path[b.next+1]-p.z)<4)b.next+=2;
    const dx=(b.path[b.next]??p.x)-p.x, dz=(b.path[b.next+1]??p.z)-p.z;
    const d=Math.hypot(dx,dz);
    let vx=dx/Math.max(3,d),vz=dz/Math.max(3,d);
    let yaw=yawTo(dx,dz), pitch=-.04;
    const e=b.target;
    if(e){
      const x=e.pos.x-p.x,z=e.pos.z-p.z,dist=Math.hypot(x,z);
      const scatter=pilot.ai!.aimMul*.026;
      yaw=yawTo(x,z)+Math.sin(t*3.7+slot)*scatter;
      pitch=Math.atan2(e.pos.y+e.spec.height*.57-y,dist)+Math.cos(t*3.3+slot)*scatter;
      if(dist<30 && (!m.objectives.length || d<6)){
        const side=Math.sin(t*1.25+slot)*.65;
        vx=Math.cos(yaw)*side; vz=-Math.sin(yaw)*side;
      }
    }else if(d<1)yaw=v.turretYaw;
    v.turretYaw+=clamp(angleDiff(v.turretYaw,yaw),-dt*2.8,dt*2.8);
    v.turretPitch=damp(v.turretPitch,pitch,9,dt);
    const sn=Math.sin(v.turretYaw),cs=Math.cos(v.turretYaw);
    v.throttle=-vx*sn-vz*cs; v.steerIn=-vx*cs+vz*sn;
    if(e && t>b.aimAt && Math.abs(angleDiff(v.turretYaw,yaw))<.035 && !v.cooldown){
      m.fireCannon(v,pilot);
      if(v.ammo%4===0)b.aimAt=t+.45*pilot.ai!.reactMul;
    }
  }
}
