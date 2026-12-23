import { Vector3 } from 'three/webgpu';
import { clamp, damp, dampAngle, lerp, smoothstep, yawTo } from '../core/math';
import { HQ, MAP, MAP_HALF, sideSign, WATER_Y } from '../world/Layout';
import type { Collider } from '../world/Colliders';
import type { Match } from './Match';
import type { Soldier } from './Soldier';

export interface Dropship {
  /** World position of the deck centre. Local -Z is forward, +X is starboard. */
  team: number;
  pos: Vector3;
  yaw: number;
}

export interface DropRider {
  s: Soldier;
  team: number;
  slot: number;
  phase: 'aboard' | 'gliding' | 'landed';
  landed: boolean;
  progress: number;
  canopy: number;
  bank: number;
  heading: number;
  /** Validated touchdown marker. The flight path eases towards it. */
  target: Vector3;
  readonly start: Vector3;
  readonly aim: Vector3;
  readonly seat: Vector3;
  readonly origin: Vector3;
  depart: number;
}

const jumpWindow = 4, flight = 8.4, cruise = 14;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const separation = 15;

/** Cubic with prescribed endpoint velocities in metres per interval. */
function approach(from:number, to:number, velocity:number, finish:number, t:number) {
  const u=1-t;
  return lerp(from,to,t*t*(3-2*t)) + u*t*(u*velocity-t*finish);
}

/** Skyfall's opening runs on its own clock. The live soldiers stay aboard,
 * jump in pairs, and rejoin the normal simulation together at touchdown. */
export class Skydrop {
  phase: 'waiting' | 'aboard' | 'gliding' | 'landed' = 'waiting';
  time = 0;
  readonly ships: Dropship[] = [];
  readonly riders: DropRider[] = [];
  readonly player: DropRider;
  private readonly bases: Vector3[] = [];
  private readonly nearby: Collider[] = [];
  private readonly goal;
  private readonly height: number;
  private readonly distance: number;
  private readonly wish = new Vector3();
  private readonly checked = new Vector3();
  private readonly input = new Vector3();
  private readonly controls=new Map<DropRider,{input:Vector3,wish:Vector3,checked:Vector3}>();
  steerRider(s:Soldier,right:number,forward:number,yaw:number){
    const rider=this.riders.find(r=>r.s===s);
    if(!rider)return;
    if(rider===this.player){this.steer(right,forward,yaw);return;}
    let control=this.controls.get(rider);
    if(!control){
      control={input:new Vector3(),wish:rider.start.clone(),checked:rider.start.clone()};
      this.controls.set(rider,control);
    }
    const c=Math.cos(yaw),sin=Math.sin(yaw);
    control.input.set(right*c-forward*sin,0,-right*sin-forward*c).clampLength(0,1);
  }
  private touchdown = Infinity;

  constructor(private m: Match) {
    this.goal = m.objectives[0].def;
    const {x,z,r} = this.goal;
    // Keep both ships over the playfield even on offset compact objectives.
    this.distance = Math.max(95,Math.min(148,MAP_HALF-Math.abs(x)-12));
    const depth = Math.max(35,r+13);
    let high = m.terrain.heightAt(x,z);
    for (const team of [0,1]) {
      const dir = sideSign(team);
      this.ships.push({team, pos:new Vector3(), yaw:this.yaw(team)});
      this.bases.push(this.clearSpot(team,x-dir*(depth+19),z+dir*4));
      const squad = m.teams[team];
      for (let slot=0; slot<squad.length; slot++) {
        const s=squad[slot], row=Math.floor(slot/2), side=slot%2 ? 1 : -1;
        // The forward pairs fan out on the same side of the cabin they left.
        const seat = new Vector3(side*1.08,0,Math.min(3.5,Math.ceil(squad.length/2)*.7)-1.4*row);
        const spread = 5 + 8*(row%3);
        const behind = depth + (row>=3 ? 10 : 0) - (row%3===1 ? 4 : 0);
        // Split the second pair between the side entrances so a four-rider
        // squad can contest all three lanes without crossing the middle first.
        const wing = row===1 && MAP.skyfall ? (dir*side<0 ? MAP.skyfall.north : MAP.skyfall.south) : undefined;
        const target = this.clearSpot(team,x-dir*(wing?.[0]??behind),z+dir*side*(wing?.[1]??spread));
        this.riders.push({
          s, team, slot, seat, phase:'aboard', landed:false, progress:0, canopy:0, bank:0, heading:this.yaw(team),
          target, start:target.clone(), aim:target.clone(), origin:new Vector3(), depart:Infinity,
        });
        high = Math.max(high,target.y);
      }
      for (let i=0; i<=8; i++)
        high = Math.max(high,m.terrain.heightAt(x-dir*this.distance*i/8,z+dir*separation));
    }
    this.player = this.riders.find(r=>r.s===m.player)!;
    this.checked.copy(this.player.start);
    this.wish.copy(this.player.start);
    this.height = high + 67;
    this.flyShips();
  }

  get active() { return this.phase!=='landed'; }
  get jumpIn() { return this.phase==='gliding'||this.phase==='landed' ? 0 : Math.max(0,jumpWindow-this.time); }
  yaw(team:number) { return -sideSign(team)*Math.PI/2; }
  base(team:number) { return this.bases[team].clone(); }

  /** Narrow terrain ledges, trees, covered passages, and the upper storeys
   * of buildings all disqualify an otherwise walkable landing cell. */
  private floor(x:number, z:number, radius:number) {
    const {terrain,nav,col} = this.m;
    if (Math.max(Math.abs(x),Math.abs(z))>MAP_HALF-4 || nav.isBlocked(x,z)) return;
    const y=terrain.heightAt(x,z);
    if (!(y>WATER_Y+.18) || col.resolveCircle({x,z},radius,y,150,.06)) return;
    for (const sign of [-1,1]) {
      const h=terrain.heightAt(x+sign*1.25,z), k=terrain.heightAt(x,z+sign*1.25);
      if (Math.min(h,k)<WATER_Y+.1 || Math.max(Math.abs(y-h),Math.abs(y-k))>.68) return;
    }
    return y;
  }

  /** Expand around the requested point, preferring the team's half, clear
   * approach columns and a direct walking route back to the objective. */
  private clearSpot(team:number, cx:number, cz:number, moving?:DropRider, reinforcement?:Soldier) {
    const {x:gx,z:gz,r}=this.goal, dir=sideSign(team);
    const existing = moving?.target;
    const samples = existing ? 90 : 860;
    let fallback:Vector3|undefined;
    for (let i=0; i<samples; i++) {
      const angle = i*goldenAngle, radius = Math.sqrt(i)*(existing ? 1.24 : 2.62);
      const x=cx+dir*Math.cos(angle)*radius, z=cz+dir*Math.sin(angle)*radius;
      if ((gx-x)*dir < Math.max(14,r*.65) || Math.hypot(gx-x,gz-z)<r+3) continue;
      const y=this.floor(x,z,i<80 ? 1.75 : .92);
      if (y===undefined) continue;
      if (reinforcement) {
        if (this.m.soldiers.some(s=>s!==reinforcement && s.state!=='dead' &&
          (s.pos.x-x)**2+(s.pos.z-z)**2<2.2**2)) continue;
      } else if (this.riders.some(q=>q!==moving &&
        (q.target.x-x)**2+(q.target.z-z)**2<(i<90 ? 6.2 : 3.6)**2)) continue;
      const path=this.m.nav.walkingRoute(x,z,gx,gz);
      if (!path.length) continue;
      const p=new Vector3(x,y,z);
      fallback ??= p;
      if (reinforcement && this.m.enemyNear(team,x,z,i<90 ? 20 : 10)) continue;
      let length=0, px=x, pz=z;
      for(let k=0; k<path.length; k+=2) {
        length+=Math.hypot(path[k]-px,path[k+1]-pz);
        px=path[k]; pz=path[k+1];
      }
      if (length<Math.hypot(gx-x,gz-z)*1.9+12) return p;
    }
    if (fallback) return fallback;
    if (existing) return existing;
    // A custom field can put the hill almost at the waterline or map edge.
    // Widen the search to both shores without relaxing dry-ground checks.
    for(let i=0; i<1800; i++) {
      const a=i*goldenAngle, d=15+Math.sqrt(i)*3.5;
      const x=gx+dir*d*Math.cos(a), z=gz+dir*d*Math.sin(a);
      const y=this.floor(x,z,.72);
      if (y===undefined || this.riders.some(q=>(q.target.x-x)**2+(q.target.z-z)**2<3**2)) continue;
      if (this.m.nav.walkingRoute(x,z,gx,gz).length) return new Vector3(x,y,z);
    }
    // A disconnected custom objective may have no dry approach. Return to
    // the same dry staging area that was validated for map deployment.
    const hq=HQ[team];
    for (let i=0; i<300; i++) {
      const x=hq.x+dir*Math.cos(i*goldenAngle)*Math.sqrt(i)*1.4;
      const z=hq.z+dir*Math.sin(i*goldenAngle)*Math.sqrt(i)*1.4;
      const y=this.floor(x,z,.72);
      if (y===undefined || this.riders.some(q=>(q.target.x-x)**2+(q.target.z-z)**2<3**2)) continue;
      return new Vector3(x,y,z);
    }
    return new Vector3(hq.x,this.m.terrain.heightAt(hq.x,hq.z),hq.z);
  }

  /** Reinforcements use the same terrain checks as the original formation.
   * Rotate the preferred point each life, then check today's live obstacles. */
  spawn(s:Soldier) {
    const b=this.bases[s.team], a=(s.id+3*s.spawnCount)*goldenAngle;
    return this.clearSpot(s.team,b.x+Math.cos(a)*9,b.z+Math.sin(a)*13,undefined,s);
  }

  launch() {
    if (this.phase!=='waiting' || this.m.player.state!=='alive') return false;
    this.phase='aboard';
    for (const r of this.riders) {
      if (r.s.state!=='alive') this.m.spawn(r.s,'hq');
      r.s.yaw=r.heading;
      this.aboard(r);
    }
    return true;
  }

  jump() {
    if (this.phase!=='aboard') return false;
    this.phase='gliding';
    this.touchdown=this.time+flight;
    for (const r of this.riders) {
      r.depart=this.time+Math.floor(r.slot/2)*.135+(r.slot%2)*.06;
      r.origin.copy(r.s.pos);
      r.origin.x+=sideSign(r.team)*cruise*(r.depart-this.time);
    }
    return true;
  }

  /** Camera-relative axes. Steering is continuous while held and fades
   * before the landing flare so the last chosen patch stays reachable. */
  steer(right:number, forward:number, yaw:number) {
    const c=Math.cos(yaw), s=Math.sin(yaw);
    this.input.set(right*c-forward*s,0,-right*s-forward*c).clampLength(0,1);
  }

  private flyShips() {
    for (const ship of this.ships) {
      const dir=sideSign(ship.team);
      ship.pos.set(this.goal.x+dir*(cruise*this.time-this.distance),this.height,this.goal.z+dir*separation);
    }
  }

  private aboard(r:DropRider) {
    const ship=this.ships[r.team], dir=sideSign(r.team);
    r.s.pos.set(ship.pos.x-dir*r.seat.z,ship.pos.y,ship.pos.z+dir*r.seat.x);
    if (!r.s.isPlayer) r.s.yaw=ship.yaw+Math.sign(r.seat.x)*.36;
  }

  private guide(dt:number,r=this.player,input=this.input,wish=this.wish,checked=this.checked) {
    const force=smoothstep(.16,.67,this.time-r.depart)*smoothstep(2.42,3.18,this.touchdown-this.time);
    if (force>0 && input.lengthSq()) {
      wish.sub(r.start).addScaledVector(input,dt*10*force).clampLength(0,25).add(r.start);
      if (wish.distanceToSquared(checked)>.48) {
        checked.copy(wish);
        r.target.copy(this.clearSpot(r.team,wish.x,wish.z,r));
      }
    }
    const right=input.z*sideSign(r.team);
    r.bank=damp(r.bank,-right*.42*force,7,dt);
    r.aim.lerp(r.target,1-Math.exp(-dt*6.5));
  }

  /** Highest nearby solid. Blend in the height of approaching obstacles so
   * a glider clears the roofline before crossing its leading edge. */
  private clearance(x:number,z:number) {
    const {col,terrain}=this.m;
    const ground=terrain.heightAt(x,z);
    let floor=ground;
    for (const c of col.near(x,z,12,this.nearby)) {
      if (c.y1<=floor) continue;
      const dx=x-c.x, dz=z-c.z;
      const d=c.kind ? Math.hypot(dx,dz)-c.r :
        Math.hypot(Math.max(0,Math.abs(dx*c.c-dz*c.s)-c.hx),Math.max(0,Math.abs(dx*c.s+dz*c.c)-c.hz));
      floor=Math.max(floor,lerp(ground,c.y1+.65,smoothstep(12,.72,d)));
    }
    return floor;
  }

  private glide(r:DropRider, dt:number) {
    const {s,origin,aim}=r, dir=sideSign(r.team), side=Math.sign(r.seat.x);
    const t=this.time-r.depart, remaining=this.touchdown-this.time, duration=this.touchdown-r.depart;
    if (remaining<=0) {
      s.pos.copy(r.target);
      r.landed=true;
      r.phase='landed';
      r.progress=1;
      r.canopy=r.bank=0;
      s.airborne=false;
      s.gait.step(s,dt,0,0,0);
      if (!s.isPlayer) s.yaw=yawTo(this.goal.x-s.pos.x,this.goal.z-s.pos.z);
      return;
    }
    s.airborne=true;
    r.phase='gliding';
    r.progress=t/duration;
    r.canopy=smoothstep(1.06,1.56,t)*smoothstep(.03,.48,remaining);
    const {x:ox,y:oy,z:oz}=s.pos;
    const leap=1.12, row=Math.floor(r.slot/2);
    // Fan pairs out after clearing the rails so the second and third
    // sails open beside the first. The front rows carry more momentum.
    const across=side*dir*(row%3)*4.6, along=dir*(row>=3 ? 3.8 : -.85);
    const split=smoothstep(.24,1.68,t);
    // Jump the rail while retaining deck velocity. Pull the canopy only
    // once the rider is below the keel and clear of the side rotors.
    if (t<=leap) {
      s.pos.set(origin.x+dir*cruise*t+along*split,origin.y+t*(6.8-9.92*t),origin.z+side*dir*7.3*t+across*split);
    } else {
      const travel=duration-leap-1.17, u=clamp((t-leap)/travel,0,1);
      const x=approach(origin.x+dir*cruise*leap+along*split,aim.x,dir*cruise*travel,0,u);
      const z=approach(origin.z+dir*side*7.3*leap+across*split,aim.z,dir*side*3*travel,0,u);
      const y=approach(origin.y+leap*(6.8-9.92*leap),aim.y,-13*(duration-leap),-2*(duration-leap),(t-leap)/(duration-leap));
      const height=this.clearance(x,z);
      s.pos.set(x,Math.max(y,lerp(aim.y,height,smoothstep(0,1.17,remaining))),z);
      if (Math.hypot(x-ox,z-oz)>.01) r.heading=dampAngle(r.heading,yawTo(x-ox,z-oz),5,dt);
      if (remaining<1.8) r.heading=dampAngle(r.heading,yawTo(this.goal.x-x,this.goal.z-z),4,dt);
      if (!s.isPlayer) {
        s.yaw=r.heading;
        r.bank=.21*side*Math.sin(4*u)*smoothstep(0,.32,u)*smoothstep(1,.7,u);
      }
    }
    s.gait.step(s,dt,s.pos.x-ox,s.pos.z-oz,s.pos.y-oy);
  }

  update(dt:number) {
    if (!this.active || !(dt>0)) return;
    if (this.phase==='waiting') {
      if (this.m.player.ai && !this.m.player.spawnCount) this.m.spawn(this.m.player,'hq');
      if (!this.launch()) return;
    }
    // Integrate the steering and the release instant identically even at a
    // low frame rate. Neither the battle timer nor the ticket clock runs here.
    while(dt>1e-8 && this.active) {
      const step=Math.min(dt,1/60,this.phase==='aboard' ? this.jumpIn : this.touchdown-this.time);
      dt-=step;
      this.time+=step;
      this.flyShips();
      if (this.phase==='aboard' && this.jumpIn<1e-8) {
        for (const r of this.riders) this.aboard(r);
        this.jump();
      }
      if (this.phase==='gliding'){
        this.guide(step);
        for(const [r,c] of this.controls)this.guide(step,r,c.input,c.wish,c.checked);
      }
      for (const r of this.riders) {
        if (this.time<r.depart) this.aboard(r);
        else this.glide(r,step);
      }
      if (this.time>=this.touchdown) this.phase='landed';
    }
  }
}
