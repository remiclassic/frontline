import { Euler, Vector3 } from 'three/webgpu';
import { angleDiff, clamp, damp, lerp, smoothstep, yawTo } from '../core/math';
import { raySphere } from '../world/Colliders';
import { award, localPoint } from './ColossusPlatforms';
import type { IronColossus } from './Colossus';
import type { Match } from './Match';

export const MAX_REACH_FLIERS = 5;
export const MAX_REACH_BOLTS = 6;
const orientation = new Euler(0,0,0,'YXZ');
const point = new Vector3();

/** A run through the pass has a lead-in, a single cast, and a banking climb
 * out of the valley. The same pose drives the body, wing contacts and muzzle. */
export class ReachFlier {
  readonly pos = new Vector3();
  readonly velocity = new Vector3();
  readonly maxHp: number;
  hp: number;
  readonly radius: number;
  readonly speed: number;
  readonly life: number;
  readonly cast: number;
  readonly windup: number;
  age = 0;
  yaw = 0;
  pitch = 0;
  roll = 0;
  charge = 0;
  firedAt = -Infinity;
  hitAt = -Infinity;
  downAt = -Infinity;
  falling = false;
  fallTime = 0;

  constructor(readonly id: number, readonly kind: 'kite'|'roc', readonly slot: number,
              readonly side: number, readonly pattern: number, readonly center: Vector3) {
    const heavy = kind==='roc';
    this.hp=this.maxHp=heavy ? 100 : 60;
    this.radius=heavy ? 8.7 : 5.8;
    this.speed=heavy ? 22 : 26 + slot % 3;
    this.life=452 / this.speed;
    this.cast=136 / this.speed;
    this.windup=heavy ? 2.8 : 2;
  }
}

export function flierPoint(f: ReachFlier, out: Vector3, x: number, y: number, z: number) {
  orientation.set(f.pitch,f.yaw,f.roll);
  return out.set(x,y,z).applyEuler(orientation).add(f.pos);
}

export class ReachBolt {
  readonly start = new Vector3();
  readonly pos = new Vector3();
  readonly velocity = new Vector3();
  readonly target = new Vector3();
  readonly duration = 1.45;
  age = 0;

  constructor(readonly source: ReachFlier) {
    flierPoint(source,this.start,0,0,source.kind==='roc' ? -10.5 : -7);
    this.pos.copy(this.start);
    this.velocity.copy(source.velocity);
  }
}

/** Raise the approach above the citadel, gate towers and the moving sanctuary
 * gears. The lower western pass leaves room for close runs above the deck. */
function flightFloor(x: number) {
  return 92 + 27*smoothstep(110,200,x)
    + 10*smoothstep(80,18,Math.abs(x-244))
    + 21*smoothstep(96,25,Math.abs(x-380))
    + 36*smoothstep(114,25,Math.abs(x-605));
}

/** Smoothly shorten the ends of the run before the sheer east and west walls. */
function valleyX(x: number) {
  const d = Math.max(0,Math.abs(x)-690);
  return d ? Math.sign(x)*(690+d/(1+d/62)) : x;
}

/** Only the guided assault owns a raid. No calls to the match RNG, no new
 * soldiers or vehicles in the ground battle, and at most five animated hulls. */
export class ReachRaid {
  readonly craft: ReachFlier[] = [];
  readonly bolts: ReachBolt[] = [];
  readonly impact = new Vector3();
  impactAt = -Infinity;
  scatteredAt = -Infinity;
  impacts = 0;
  kills = 0;
  wave = 0;
  private serial = 0;
  private sector = -1;
  private nextWave = 2;
  private nextShip = 0;
  private size = 0;
  private slot = 0;
  private wasSeated = false;
  private heavyReported = false;

  constructor(private m: Match, private u: IronColossus) {}

  get incoming() {
    let n = 0;
    for (const f of this.craft) if (!f.falling) n++;
    return n;
  }
  get warning() {
    let left = Infinity;
    for (const f of this.craft) if (f.charge > 0) left = Math.min(left, f.cast-f.age+1.45);
    for (const b of this.bolts) left = Math.min(left,b.duration-b.age);
    return left;
  }

  /** Unit direction, distances in metres. Retain the closest hit and respect
   * any nearer scenery limit supplied by the turret. */
  trace(ox:number,oy:number,oz:number,dx:number,dy:number,dz:number,max=500,padding=0) {
    let craft: ReachFlier | undefined, t = max;
    for (const f of this.craft) {
      if (f.falling) continue;
      const p = f.pos;
      let d = raySphere(ox,oy,oz,dx,dy,dz,p.x,p.y,p.z,f.radius+padding);
      const scale = f.kind === 'roc' ? 1.5 : 1;
      for (let wing=-1; wing<=1; wing+=2) {
        flierPoint(f,point,6*scale*wing,0,1.2*scale);
        d = Math.min(d,raySphere(ox,oy,oz,dx,dy,dz,point.x,point.y,point.z,2.5*scale+padding));
      }
      if (d < t) { t=d; craft=f; }
    }
    return craft ? {craft,t} : undefined;
  }

  /** A bolt draws power from its source until impact. A last-second takedown
   * still counts as a save, even after the pilot has already broken away. */
  hit(f: ReachFlier, damage: number) {
    if (this.m.over || f.falling || !(damage>0) || !Number.isFinite(damage) || !this.craft.includes(f)) return false;
    f.hitAt=this.m.time;
    f.hp=Math.max(0,f.hp-damage);
    if (f.hp>0) {
      this.m.ev.emit('repairSpark',f.pos);
      return false;
    }
    this.drop(f);
    this.kills++;
    const heavy=f.kind==='roc';
    award(this.m,this.m.player,heavy ? 120 : 60, heavy ? 'Roc down' : 'Kite down');
    return true;
  }

  /** Toppling the enemy carrier breaks the link to its whole wing. */
  scatter() {
    this.scatteredAt=this.m.time;
    this.slot=this.size;
    this.bolts.length=0;
    for (const f of this.craft) if (!f.falling) this.drop(f);
  }

  private drop(f: ReachFlier) {
    f.hp=0;
    f.charge=0;
    f.downAt=this.m.time;
    f.falling=true;
    f.velocity.y=Math.min(-5,f.velocity.y-5);
    for (let i=this.bolts.length-1;i>=0;i--) if (this.bolts[i].source===f) {
      this.m.ev.emit('repairSpark',this.bolts[i].pos);
      this.bolts.splice(i,1);
    }
    const heavy=f.kind==='roc';
    this.m.ev.emit('explosion',{x:f.pos.x,y:f.pos.y,z:f.pos.z,r:heavy ? 11 : 7,big:heavy});
  }

  private form(dt: number, seated: boolean) {
    if (!seated && !this.u.active) { this.wasSeated=false; return; }
    const assault=this.m.colossus!.assault!;
    if (this.sector!==this.u.target) {
      this.sector=this.u.target;
      this.nextWave=Math.min(this.nextWave,3);
    }
    const assembling=this.slot<this.size;
    if (seated && !assembling) {
      // A crew joining late should get an inbound pass even when the last
      // pair are still climbing away behind the station.
      if (!this.wasSeated && !this.craft.some(f=>!f.falling && f.firedAt===-Infinity))
        this.nextWave=Math.min(this.nextWave,.3);
      else if (!this.incoming) this.nextWave=Math.min(this.nextWave,2.4);
    }
    this.wasSeated=seated;
    this.nextWave-=dt;
    this.nextShip-=dt;
    // Let the crew hear the warning when the wheel starts slipping.
    if (assault.chains.phase==='slipping' || this.craft.length>=MAX_REACH_FLIERS ||
        this.m.time-this.scatteredAt<6) return;
    if (!assembling) {
      if (this.nextWave>0) return;
      this.wave++;
      const quiet=this.sector===3;
      this.size = quiet && !seated ? 1 : this.sector>=5 ? 4 : this.sector>=2 || this.wave>1 ? 3 : 2;
      this.slot=0;
      this.nextShip=0;
      this.nextWave=seated ? 15 : quiet ? 50 : 34;
      if (this.wave===1 && !assault.chains.blocked)
        this.m.ev.emit('radio',{name:'Lookout',team:0,text:'Kites over the pass! Take a turret and cover the deck.'});
    }
    if (this.nextShip>0) return;
    const slot=this.slot++, pattern=(this.wave-1)%3;
    const side=(slot+this.wave)%2 ? 1 : -1;
    const heavy=slot===1 && (this.sector>=4 || this.wave%3===0);
    if (heavy && !this.heavyReported && !assault.chains.blocked) {
      this.heavyReported=true;
      this.m.ev.emit('radio',{name:'Lookout',team:0,text:'A Roc! Bring it down before that glow reaches us!'});
    }
    const f=new ReachFlier(++this.serial,heavy?'roc':'kite',slot,side,pattern,this.u.pos.clone());
    this.path(f,0,f.pos);
    this.path(f,.02,f.velocity).sub(f.pos).multiplyScalar(50);
    f.yaw=yawTo(f.velocity.x,f.velocity.z);
    f.pitch=Math.atan2(f.velocity.y, Math.hypot(f.velocity.x,f.velocity.z));
    this.craft.push(f);
    this.nextShip=pattern===1 && slot%2===0 ? .85 : 2.1;
  }

  private path(f: ReachFlier, age: number, out: Vector3) {
    const run=age*f.speed, t=run/218;
    const x=valleyX(f.center.x+218-run);
    const climb=smoothstep(.96,1.86,t), dive=smoothstep(.86,0,t);
    // A head-on run, a pair crossing each other's wakes and a wide hook.
    // Stagger altitude on the crossing pair and split the wings on exit.
    const pattern=(f.pattern+(f.slot>>1))%3;
    const lane=pattern===0 ? 15+19*dive+58*climb :
      pattern===1 ? lerp(95,-62,smoothstep(.06,1.36,t)) :
      68-49*Math.sin(Math.min(1,t/1.8)*Math.PI);
    const z=clamp(f.center.z,-40,40)+f.side*(lane+4*Math.sin(t*6+f.slot));
    const y=flightFloor(x)+37*dive+69*climb+f.slot*7+(f.kind==='roc'?6:0);
    return out.set(x,Math.max(y,this.m.terrain.heightAt(x,z)+20),z);
  }

  private fly(f: ReachFlier, dt: number) {
    // Follow the march gently without snapping to a transport or a rescue.
    f.center.x=damp(f.center.x,this.u.pos.x,1.5,dt);
    f.center.z=damp(f.center.z,this.u.pos.z,1.5,dt);
    this.path(f,f.age,point);
    f.velocity.subVectors(point,f.pos).multiplyScalar(1/dt);
    f.pos.copy(point);
    const v=f.velocity, yaw=yawTo(v.x,v.z), turn=angleDiff(f.yaw,yaw)/dt;
    f.roll=damp(f.roll,clamp(turn*1.75+.11*Math.sin(f.age*1.4),-1,1),3.5,dt);
    f.yaw=yaw;
    f.pitch=Math.atan2(v.y,Math.hypot(v.x,v.z));
    if (f.firedAt===-Infinity) {
      f.charge=clamp(1+(f.age-f.cast)/f.windup,0,1);
      if (f.age>=f.cast) {
        f.charge=0;
        f.firedAt=this.m.time;
        if (this.bolts.length<MAX_REACH_BOLTS) {
          const b=new ReachBolt(f);
          this.target(b);
          this.bolts.push(b);
        }
      }
    }
    return f.age>=f.life;
  }

  private fall(f: ReachFlier, dt: number) {
    f.fallTime+=dt;
    const drag=Math.exp(-.24*dt);
    f.velocity.x*=drag; f.velocity.z*=drag;
    f.velocity.y-=18*dt;
    f.pos.addScaledVector(f.velocity,dt);
    f.pitch=damp(f.pitch,-1.24,1.6,dt);
    f.roll+=f.side*dt*(1.8+f.fallTime);
    if (f.fallTime<2.8 && f.pos.y>Math.max(0,this.m.terrain.heightAt(f.pos.x,f.pos.z))+3) return false;
    this.m.ev.emit('explosion',{x:f.pos.x,y:f.pos.y,z:f.pos.z,r:f.kind==='roc'?14:9,big:true});
    return true;
  }

  private target(b: ReachBolt) {
    localPoint(this.u,b.target,b.source.side*10,this.u.deck.y-this.u.pos.y-4,-12);
  }

  private advanceBolt(b: ReachBolt,dt: number) {
    b.age+=dt;
    this.target(b);
    const t=Math.min(1,b.age/b.duration);
    point.lerpVectors(b.start,b.target,t);
    point.y+=20*t*(1-t);
    b.velocity.subVectors(point,b.pos).multiplyScalar(1/dt);
    b.pos.copy(point);
    if (t<1) return false;
    const u=this.u;
    this.impacts++;
    this.impactAt=this.m.time;
    this.impact.copy(b.pos);
    this.m.ev.emit('explosion',{x:b.pos.x,y:b.pos.y,z:b.pos.z,r:4,big:false});
    if (u.active) {
      // The emergency reserve keeps the march, the ward, and the ground-only
      // route viable even if the player never mans a turret.
      const ward=u.shieldUntil>this.m.time && u.hp.shield>=20;
      const cost=(b.source.kind==='roc'?14:8)*(ward?.5:1);
      u.power-=Math.min(cost,Math.max(0,u.power-36));
      u.hp.armor-=Math.min(cost,Math.max(0,u.hp.armor-55));
    }
    return true;
  }

  tick(dt: number, seated = this.m.colossus!.assault!.turrets.seated) {
    if (!(dt>0) || this.m.over) return;
    const assault=this.m.colossus!.assault!;
    if (assault.revealing) {
      this.craft.length=this.bolts.length=0;
      return;
    }
    this.form(dt,seated);
    for (let i=this.bolts.length-1;i>=0;i--)
      if (this.advanceBolt(this.bolts[i],dt)) this.bolts.splice(i,1);
    for (let i=this.craft.length-1;i>=0;i--) {
      const f=this.craft[i];
      f.age+=dt;
      if (f.falling ? this.fall(f,dt) : this.fly(f,dt)) this.craft.splice(i,1);
    }
  }
}
