import { Vector3 } from 'three/webgpu';
import { angleDiff, clamp, yawTo } from '../core/math';
import { MAT_STONE, MAT_WOOD, raySphere, type Collider, type RayHit } from '../world/Colliders';
import { MAP_HALF, WATER_Y } from '../world/Layout';
import { beastStrike, moves, type BeastAttack, type BeastState } from './BeastEncounter';
import type { Match, TraceResult } from './Match';
import type { Soldier } from './Soldier';
import type { WildDirector } from './WildDirector';

/** Normalized strike positions are shared with the animated warning outlines. */
export const wildMoves = {
  razorbug: {
    sweep: {tell:.42, span:.41, strike:.4, damage:13, radius:1.85, length:0},
  },
  burrower: {
    sweep: {tell:1.06, span:.72, strike:.38, damage:29, radius:3.4, length:0},
  },
  spitter: {
    frost: {tell:1.18,span:1.4,strike:.32,damage:25,radius:26,half:.31},
  },
  ironclaw: {
    sweep: {tell:.96, span:.78, strike:.42, damage:28, radius:4.5, length:0},
    charge: {tell:1.14, span:.88, strike:0, damage:32, radius:2.3, length:17},
  },
} as const;

// Physical radius, aim height and plate durability belong to the species, never to a team.
const species = {
  razorbug: {name:'Razorbug', hp:44, plate:0, radius:.44, height:.52, pace:8.6, turn:8, sense:27},
  burrower: {name:'Burrower', hp:115, plate:0, radius:.76, height:.73, pace:7.3, turn:5, sense:35},
  spitter: {name:'Spitter', hp:176, plate:0, radius:.92, height:1.22, pace:4.9, turn:4.5, sense:46},
  ironclaw: {name:'Ironclaw', hp:410, plate:90, radius:1.22, height:1.45, pace:6.2, turn:4, sense:36},
  thornback: {name:'Thornback', hp:1680, plate:220, radius:2.2, height:3, pace:7.1, turn:2.5, sense:55},
  frostfang: {name:'Frostfang', hp:1450, plate:175, radius:2, height:3, pace:9.2, turn:3.6, sense:60},
  stonemaw: {name:'Stonemaw', hp:3600, plate:340, radius:2.6, height:4.6, pace:5.8, turn:1.8, sense:78},
  stormwing: {name:'Stormwing', hp:970, plate:175, radius:2.1, height:1.6, pace:12.5, turn:2.9, sense:86},
  broodmother: {name:'Broodmother', hp:2150, plate:240, radius:2.75, height:2.6, pace:4.3, turn:1.75, sense:49},
  tidebreaker: {name:'Tidebreaker', hp:2290, plate:240, radius:3.65, height:2.1, pace:8.5, turn:2.55, sense:110},
  nightstalker: {name:'Night Stalker', hp:620, plate:90, radius:1.38, height:2.01, pace:11.7, turn:5, sense:67},
  worldbreaker: {name:'Worldbreaker', hp:5500, plate:410, radius:4.16, height:7.36, pace:6, turn:1.67, sense:99},
} as const;
export type WildId = keyof typeof species;
type Zone = [x:number,y:number,z:number,radius:number];
// In rig space, looking down -Z. First three entries hold the breakable crown and flank plates.
const quadruped:Zone[] = [
  [0,3.8,-3,1.65],[1.6,3.5,-1,1.3],[-1.6,3.5,-1,1.3],[0,3,0,2.25],[0,2.8,1.8,1.7],
  [1.1,1,-1.4,.92],[-1.1,1,-1.4,.92],[1.1,1,1.75,.85],[-1.1,1,1.75,.85],
];
const giant:Zone[]=[
  [0,6.8,-1.4,1.6],[3,6.4,0,1.9],[-3,6.4,0,1.9],[0,4.6,0,2.7],
  [1.4,1.65,0,1.55],[-1.4,1.65,0,1.55],[3.7,3.25,-.9,1.45],[-3.7,3.25,-.9,1.45],
];
const zones:Record<WildId,Zone[]> = {
  razorbug:[[0,.51,-.22,.47],[0,.55,.29,.45]],
  burrower:[[0,.79,-.55,.65],[0,.65,.37,.7]],
  spitter:[[0,1.42,-.93,.53],[0,1.16,-.23,.67],[0,1.34,.61,.83]],
  ironclaw:[[0,1.4,-1.37,.89],[.95,1.65,-.67,.79],[-.95,1.65,-.67,.79],[0,1.44,.32,1.27],[0,1.2,1.24,.91]],
  thornback:quadruped, frostfang:quadruped, nightstalker:quadruped,
  stonemaw:giant,worldbreaker:giant,
  stormwing:[[0,1.7,-1.95,.92],[0,1.56,.05,1.51],[0,1.45,1.63,1.08],
    [-2.22,1.65,0,1.19],[2.22,1.65,0,1.19]],
  broodmother:[[0,2.5,-2.6,1.4],[1.8,2.66,-1.27,1.37],[-1.8,2.66,-1.27,1.37],
    [0,2.45,.4,2.4],[0,2.55,2.15,2.1]],
  tidebreaker:[[0,2.82,-4,1.98],[0,2.25,-1.4,2.3],[0,1.59,1.8,1.96],[0,1,4.4,1.44]],
};
const obstruction:RayHit = {t:0,nx:0,ny:0,nz:0,mat:0};
const step = new Vector3();

// Use the actual collider, including its current stage and orientation. A wide
// gate can be struck at one end while its centre is well outside the impact.
function overlaps(p:Vector3,r:number,height:number,c:Collider|null) {
  if(!c || p.y>c.y1+1 || p.y+height<c.y0) return false;
  const dx=p.x-c.x,dz=p.z-c.z;
  if(dx*dx+dz*dz>(r+c.r)**2) return false;
  if(c.kind===1) return true;
  const x=Math.max(0,Math.abs(dx*c.c-dz*c.s)-c.hx);
  const z=Math.max(0,Math.abs(dx*c.s+dz*c.c)-c.hz);
  return x*x+z*z<=r*r;
}

/** An actor lives in the director's pool. UIDs do not recycle when a body is reused. */
export class WildBeast {
  uid = 0;
  readonly spec;
  readonly name;
  readonly maxHp;
  readonly pos = new Vector3();
  readonly den = new Vector3();
  readonly target = new Vector3();
  private readonly start = new Vector3();
  readonly armor:[number,number,number] = [1,1,1];
  phase:1|2|3 = 1;
  state:BeastState = 'rest';
  attack:BeastAttack = 'sweep';
  hp = 0;
  yaw = 0;
  speed = 0;
  snaredUntil = 0;
  progress = 0;
  prey:Soldier|null = null;
  raiding = false;
  nextSense = 0;
  alertUntil = 0;
  private elapsed = 0;
  private span = 1;
  private turns = 0;
  private followUps = 0;
  private readonly struck = new Set<number>();
  private readonly impacted = new Set<object>();
  private path:number[] = [];
  private pathVersion = 0;
  private leg = 0;
  private repath = 0;
  private stuck = 0;
  private depth = 0;
  private bank?:Vector3;
  private retreat=false;

  constructor(readonly id:WildId) {
    this.spec = species[id];
    this.name = this.spec.name;
    this.maxHp = this.spec.hp;
  }
  get heavy() { return this.spec.radius>=2 || this.id==='nightstalker'; }
  get rigScale() { return this.id==='nightstalker'?.67:this.id==='worldbreaker'?1.6:1; }
  get buried() { return this.depth>=1.18; }
  get move() {
    return this.id==='razorbug' ? wildMoves.razorbug.sweep :
      this.id==='burrower' ? wildMoves.burrower.sweep :
      this.id==='spitter' ? wildMoves.spitter.frost :
      this.id==='ironclaw' ? this.attack==='charge' ? wildMoves.ironclaw.charge : wildMoves.ironclaw.sweep :
      moves[this.attack];
  }
  reset(uid:number, x:number,y:number,z:number, yaw:number) {
    this.uid=uid;
    this.snaredUntil=0;
    this.hp=this.maxHp;
    this.armor.fill(this.spec.plate ? 1 : 0);
    this.phase=1;
    this.depth=0;
    this.bank=undefined;
    this.retreat=false;
    this.pos.set(x,this.id==='stormwing'?y+10:y,z);
    this.den.copy(this.pos);
    this.target.copy(this.pos);
    this.yaw=yaw;
    this.prey=null;
    this.raiding=false;
    this.nextSense=this.alertUntil=this.elapsed=this.turns=this.leg=this.repath=this.stuck=0;
    this.path.length=0;
    this.impacted.clear();
    this.followUps=0;
    this.attack='sweep';
    this.enter('rest',1+uid%5);
    return this;
  }

  trace(r:TraceResult, ox:number,oy:number,oz:number, dx:number,dy:number,dz:number) {
    const u=this.pos.x-ox, v=this.pos.y+this.spec.height-oy, w=this.pos.z-oz;
    const t=u*dx+v*dy+w*dz, reach=this.spec.radius*2.45;
    if (!this.hp || this.buried || t<-reach || t>r.t+reach || u*u+v*v+w*w-t*t>reach*reach) return;
    const c=Math.cos(this.yaw), sn=Math.sin(this.yaw);
    const wind=this.state==='windup'?this.progress:this.state==='attack'?1:this.state==='recover'?1-this.progress:0;
    const articulated=zones[this.id]===quadruped||zones[this.id]===giant;
    const drop=!articulated?0:this.state==='rest'?1:this.state==='stagger'?.55*Math.sin(Math.PI*Math.sqrt(this.progress)):
      zones[this.id]===giant?(this.state==='windup'?0:.72*wind):this.attack==='charge'?.38*wind:0;
    const parts=zones[this.id],scale=this.rigScale;
    for(let i=0;i<parts.length;++i) {
      const [x,y,z,size]=parts[i], radius=size*scale;
      const neck=articulated && !i ? (this.state==='feed'?.7:this.attack==='charge'?.57*wind:0) : 0;
      const a=this.pos.x+(x*c+z*sn)*scale, b=this.pos.y+(y-(i<4?drop+neck:0))*scale, h=this.pos.z+(z*c-x*sn)*scale;
      const dist=raySphere(ox,oy,oz,dx,dy,dz,a,b,h,radius);
      if (dist>=r.t) continue;
      r.t=dist;
      r.type='beast';
      // Retain the actor AND plate across multi-hit traces resolved after the whole volley.
      const count=this.id==='stormwing'||this.id==='tidebreaker'?1:3;
      r.part=this.uid*4+(this.spec.plate && i<count ? i : 3);
      r.head=false;
      r.soldier=r.vehicle=null;
      r.mat=parts===giant||this.id==='ironclaw' ? MAT_STONE : MAT_WOOD;
      r.nx=(ox+dx*dist-a)/radius;
      r.ny=(oy+dy*dist-b)/radius;
      r.nz=(oz+dz*dist-h)/radius;
    }
  }

  private enter(state:BeastState,span=1) {
    this.state=state;
    this.progress=0;
    this.span=span;
    if (state!=='roam' && state!=='pursue') this.speed=0;
    if (state==='attack') {
      this.struck.clear();
      this.impacted.clear();
      this.start.copy(this.pos);
    }
  }
  /** A noise, new territory or evacuation call can bring a pack running.
   * Don't alter an attack once its warning has been painted on the ground. */
  lure(x:number,z:number,until:number) {
    if (!this.hp || this.raiding) return;
    this.den.set(x,0,z);
    this.alertUntil=until;
    this.nextSense=0;
    if (this.state==='roam'||this.state==='feed'||this.state==='rest') {
      this.target.copy(this.den);
      this.enter('roam',13);
    }
  }
  hurt(d:WildDirector, s:Soldier, damage:number, piece:number, direct=true) {
    if(!this.hp || !(damage>0) || d.m.over || d.m.frostfall?.safe(s.pos)) return;
    const plated=piece<3 && this.armor[piece]>0;
    const exposed=piece<3 && !plated;
    if (s.loot && !s.vehicle) damage*=s.loot.strike(exposed,true,direct?this:undefined,plated);
    const power=damage*(s.isPlayer?1:this.heavy?.42:.66);
    this.hp=Math.max(0,this.hp-power*(plated?.48:exposed?1.65:1));
    this.phase=this.hp<this.maxHp*.33?3:this.hp<this.maxHp*.65?2:1;
    if (plated) {
      this.armor[piece]=Math.max(0,this.armor[piece]-power/this.spec.plate);
      if (!this.armor[piece]) {
        this.land(d.m);
        this.followUps=0;
        this.enter('stagger',this.heavy?1.5:.89);
        d.cue('break',this);
      }
    }
    if (!this.hp) {
      this.land(d.m);
      this.enter('fallen',this.heavy?1.5:.7);
      d.cue('fall',this);
      d.opts.onKill(this,s);
    } else this.lure(s.pos.x,s.pos.z,d.m.time+9);
    d.m.ev.emit('hit',{attacker:s,head:exposed,killed:!this.hp,beast:this,part:piece,direct});
  }
  private land(m:Match) {
    if(this.id==='tidebreaker') return;
    // If interrupted in the air, the last safe takeoff point is always reachable.
    if(this.state==='attack' && this.attack==='pounce' && this.progress<moves.pounce.strike)
      this.pos.copy(this.progress<.5 ? this.start : this.target);
    this.depth=0;
    this.pos.y=m.groundAt(this.pos.x,this.pos.z,this.pos.y);
  }

  private breakScenery(m:Match, radius:number) {
    if(m.battle.destruction===false) return;
    const p=this.pos,h=this.spec.height*1.35;
    for (const q of m.dyn.breakables)
      if(q.alive && overlaps(p,radius,h,q.col)) m.breakProp(q);
    if(!this.heavy) return;
    const titan=zones[this.id]===giant;
    const force=this.id==='worldbreaker'?3:titan?2:1;
    // Each charge is integrated in many small steps. Apply structural damage
    // once for the entire charge, independent of tick rate or contact time.
    for (const q of m.dyn.sections) {
      if(!overlaps(p,radius,h,q.col) || this.impacted.has(q)) continue;
      const levels=q.kind==='pine'||q.kind==='crate'?3:q.kind==='span'?force-1:
        titan||this.attack==='charge'?force:0;
      if(!levels) continue;
      this.impacted.add(q);
      m.damageSection(q,levels);
    }
    for(const q of m.dyn.panes) {
      if(!q.broken && q.y<p.y+h && q.y+q.h>p.y && (p.x-q.x)**2+(p.z-q.z)**2<(radius+q.w*.5)**2)
        m.breakPane(q);
    }
    for(const q of m.dyn.doors) if(!q.broken && overlaps(p,radius,h,q.col)) {
      m.dyn.setDoor(m.col,q,true);
      q.broken=true;
      q.autoT=0;
      m.dyn.navDirty=true;
      m.ev.emit('door',{d:q,by:null});
    }
    for(let i=m.sandbags.length-1;i>=0;i--) {
      const q=m.sandbags[i];
      if(overlaps(p,radius,h,q.col)) m.removeSandbag(q);
    }
    for(let i=m.built.length-1;i>=0;i--) {
      const q=m.built[i];
      if(!overlaps(p,radius,h,q.col) || this.impacted.has(q)) continue;
      this.impacted.add(q);
      m.damageStructure(q,110*force,null);
    }
    if(titan) for(let i=m.fobs.length-1;i>=0;i--) {
      const q=m.fobs[i];
      if(Math.abs(p.y-q.y)>h || (p.x-q.x)**2+(p.z-q.z)**2>(radius+1.5)**2) continue;
      q.hp-=75*force;
      if(q.hp<=0) m.destroyFob(q,null);
    }
  }
  /** Move in sub-metre steps even when simulation of a distant actor is throttled. */
  private travel(m:Match, distance:number, rushing=false) {
    const p=this.pos, sn=Math.sin(this.yaw), c=Math.cos(this.yaw), r=this.spec.radius;
    while(distance>0) {
      const n=Math.min(.48,distance);
      step.set(p.x-sn*n,0,p.z-c*n);
      if(Math.max(Math.abs(step.x),Math.abs(step.z))>MAP_HALF-r) return false;
      if(this.id==='stormwing'||this.id==='tidebreaker') {
        const y=m.terrain.heightAt(step.x,step.z);
        const air=this.id==='stormwing';
        if(!air && (y>WATER_Y-.65 || m.col.resolveCircle(step,r,WATER_Y-1,4))) return false;
        p.set(step.x,air?Math.max(p.y,y+7):p.y,step.z);
        distance-=n;
        continue;
      }
      let terrain=m.terrain.heightAt(step.x,step.z);
      const y=Math.max(terrain,m.col.groundTop(step.x,step.z,p.y));
      if(y<=WATER_Y || Math.abs(y-p.y)>.85) return false;
      if(rushing) this.breakScenery(m,r+1);
      const block=m.col.resolveCircle(step,r,y,this.spec.height*1.6,this.heavy?.85:.38);
      const moved=(step.x-p.x)**2+(step.z-p.z)**2;
      if(block && (rushing||moved>(n+.1)**2||moved<n*n*.06)) return false;
      if(block) terrain=m.terrain.heightAt(step.x,step.z);
      step.y=block?Math.max(terrain,m.col.groundTop(step.x,step.z,p.y)):y;
      if(step.y<=WATER_Y || Math.abs(step.y-p.y)>.85) return false;
      if(step.y>terrain+.35) this.bank??=p.clone();
      else this.bank=undefined;
      p.copy(step);
      distance-=n;
    }
    return true;
  }
  /** If a span falls away mid-crossing, drop to the water and scramble back
   * to the approach. The next pursuit will use the newly closed route grid. */
  private lostFooting(m:Match,dt:number) {
    const p=this.pos,bank=this.bank;
    if(!bank || this.state==='attack' && this.attack==='pounce') return false;
    if(!this.retreat) {
      if(m.groundAt(p.x,p.z,p.y)>=p.y-.85) return false;
      this.retreat=true;
      this.followUps=0;
      this.enter('stagger',.8);
    }
    const dx=bank.x-p.x,dz=bank.z-p.z,dist=Math.hypot(dx,dz);
    if(dist<=4*dt) {
      p.copy(bank);
      this.bank=undefined;
      this.retreat=false;
      this.enter('recover',.7);
    } else {
      this.yaw=yawTo(dx,dz);
      p.x+=dx*4*dt/dist;
      p.z+=dz*4*dt/dist;
      const floor=Math.max(WATER_Y-.35,m.groundAt(p.x,p.z,bank.y));
      p.y+=clamp(floor-p.y,-9*dt,6*dt);
    }
    return true;
  }
  private walk(d:WildDirector,dt:number,to:Vector3,pace:number) {
    const m=d.m, p=this.pos;
    if(this.pathVersion!==m.nav.version) {
      this.pathVersion=m.nav.version;
      this.path.length=this.leg=this.repath=0;
    }
    if (this.id!=='stormwing' && this.id!=='tidebreaker' && this.repath<=m.time &&
        (this.raiding||this.heavy||this.stuck>0||this.path.length>this.leg) && d.routeAvailable()) {
      this.path=m.nav.findPath(p.x,p.z,to.x,to.z,this.heavy);
      this.leg=0;
      this.repath=m.time+1.1;
    }
    while(this.leg<this.path.length && (this.path[this.leg]-p.x)**2+(this.path[this.leg+1]-p.z)**2<6) this.leg+=2;
    const dx=(this.path[this.leg]??to.x)-p.x, dz=(this.path[this.leg+1]??to.z)-p.z;
    const scale=1/Math.max(1,Math.hypot(dx,dz));
    const steer=d.separation(this);
    let aim=yawTo(dx*scale+steer.x,dz*scale+steer.z);
    if(this.stuck>0) aim+=(this.uid%2?1:-1)*(this.id==='tidebreaker'?1.86:1.22);
    const turn=this.spec.turn*dt;
    this.yaw+=clamp(angleDiff(this.yaw,aim),-turn,turn);
    const want=pace*(this.snaredUntil>m.time ? .55 : 1)*Math.max(0,Math.cos(angleDiff(this.yaw,aim)));
    this.speed+=clamp(want-this.speed,-20*dt,(this.heavy?8:25)*dt);
    this.stuck=Math.max(0,this.stuck-dt);
    if(!this.travel(m,dt*this.speed)) {
      this.speed=0;
      this.stuck=.67;
    }
  }
  private canLeap(m:Match,distance:number) {
    for(let i=1,n=Math.ceil(distance);i<=n;i++) {
      step.lerpVectors(this.pos,this.target,i/n);
      const y=m.terrain.heightAt(step.x,step.z);
      if(y<=WATER_Y+.25 || Math.abs(y-step.y)>2 ||
        m.col.resolveCircle(step,this.spec.radius,y,5,.85)) return false;
    }
    return true;
  }
  private warn(d:WildDirector,move:BeastAttack) {
    this.attack=move;
    this.enter('windup',this.move.tell*(this.id==='nightstalker'?.68:this.phase===3 && this.heavy?.85:1));
    d.cue('roar',this);
  }
  private pursue(d:WildDirector,dt:number,prey:Soldier) {
    const dx=prey.pos.x-this.pos.x,dz=prey.pos.z-this.pos.z,dist=Math.hypot(dx,dz);
    const reach=this.id==='razorbug'?1.62:this.id==='ironclaw'?15:this.id==='burrower'?2.8:
      this.id==='stormwing'?29:this.id==='tidebreaker'?23:this.id==='broodmother'?16:
      this.id==='spitter'?25:this.id==='nightstalker'?18:this.id==='worldbreaker'?17:
      this.id==='thornback'?29:this.id==='frostfang'?22:this.turns%2===1||this.phase===3||this.stuck>0?16:8;
    if(dist>reach) {
      this.walk(d,dt,prey.pos,this.spec.pace*(this.phase===3?1.2:1));
      return;
    }
    this.speed=0;
    const aim=yawTo(dx,dz), turn=this.spec.turn*dt;
    this.yaw+=clamp(angleDiff(this.yaw,aim),-turn,turn);
    if(Math.abs(angleDiff(this.yaw,aim))>.13) return;
    this.yaw=aim;
    this.target.copy(prey.pos);
    this.target.y=d.m.groundAt(this.target.x,this.target.z,prey.pos.y);
    this.turns++;
    switch(this.id) {
      case 'razorbug': case 'burrower': this.warn(d,'sweep'); break;
      case 'ironclaw': this.warn(d,dist<4.1?'sweep':'charge'); break;
      case 'thornback': this.warn(d,dist<7.5?'sweep':'charge'); break;
      case 'frostfang': this.warn(d,this.turns%2 && this.canLeap(d.m,dist)?'pounce':'frost'); break;
      case 'nightstalker': this.warn(d,this.canLeap(d.m,dist)?'pounce':'sweep'); break;
      case 'stonemaw': case 'worldbreaker': this.warn(d,dist>8||this.turns%2===0?'quake':'slam'); break;
      case 'broodmother': this.warn(d,dist<7.6 && this.turns%2===0?'sweep':'quake'); break;
      case 'tidebreaker': case 'spitter': this.warn(d,'frost'); break;
      case 'stormwing': {
        // Circle a solid roof instead of diving through it. Snap the marker
        // to the first clear landing beside the intended target before warning.
        for(let i=0;i<24;i++) {
          const x=prey.pos.x+Math.sin(i*2.4)*Math.sqrt(i)*1.6;
          const z=prey.pos.z+Math.cos(i*2.4)*Math.sqrt(i)*1.6;
          const y=d.m.terrain.heightAt(x,z);
          if(Math.max(Math.abs(x),Math.abs(z))>MAP_HALF-3 || y<=WATER_Y ||
            d.m.col.resolveCircle({x,z},1.75,y,8,.4)) continue;
          this.target.set(x,y,z);
          this.warn(d,'pounce');
          return;
        }
        this.enter('recover',.9);
        break;
      }
    }
  }

  private touches(m:Match,p:Vector3) {
    const dx=p.x-this.pos.x,dz=p.z-this.pos.z,dist=Math.hypot(dx,dz);
    const {radius,strike}=this.move;
    if(dist>radius || Math.abs(p.y-this.pos.y)>this.spec.height+1.4) return false;
    if(this.attack==='quake' && Math.abs(dist-radius*(this.progress-strike)/(1-strike))>1.35) return false;
    if(this.attack==='frost') {
      const half=this.id==='spitter'?wildMoves.spitter.frost.half:moves.frost.half;
      if(-dx*Math.sin(this.yaw)-dz*Math.cos(this.yaw)<dist*Math.cos(half)) return false;
      if(this.id==='spitter' && dist>radius*(this.progress-strike)/(1-strike)) return false;
    }
    const y=this.pos.y+Math.min(this.spec.height,2),dy=p.y+.8-y,r=Math.hypot(dist,dy);
    return r<=1 || !m.col.raycast(this.pos.x,y,this.pos.z,dx/r,dy/r,dz/r,r-.4,obstruction) &&
      m.terrain.raycast(this.pos.x,y,this.pos.z,dx/r,dy/r,dz/r,r-.4,.75)>=r-.4;
  }
  private strike(d:WildDirector,prev:number) {
    const m=d.m, move=this.attack, k=this.progress, spec=this.move;
    if (move==='charge') {
      const length=this.id==='ironclaw'?wildMoves.ironclaw.charge.length:moves.charge.length;
      this.speed=length/spec.span;
      if(!this.travel(m,length*(k-prev),true)) {
        this.enter('stagger',1.35);
        d.cue('strike',this);
        return;
      }
    } else if(move==='pounce') {
      const t=Math.min(1,k/spec.strike);
      this.pos.lerpVectors(this.start,this.target,t);
      this.pos.y+=4*4.8*t*(1-t);
    }
    if(k<spec.strike) return;
    const first=!prev||prev<spec.strike;
    if(first) {
      d.cue('strike',this);
      if(this.id==='broodmother' && move==='quake') d.hatch(this);
      if(this.heavy && this.id!=='stormwing' && this.id!=='nightstalker' && move!=='charge' && move!=='frost')
        this.breakScenery(m,move==='quake'?13:6);
    }
    if(first || move==='charge' || move==='quake' || move==='frost') {
      for(const s of m.soldiers) {
        if(s.state!=='alive'||s.vehicle||this.struck.has(s.id)||move==='quake'&&s.airborne||
           d.safe(s.pos)||!this.touches(m,s.pos)) continue;
        this.struck.add(s.id);
        s.hurtX=this.pos.x; s.hurtZ=this.pos.z; s.lastAttacker=null;
        beastStrike(m,s,move,spec.damage,this.name,this.heavy);
      }
      if(this.id!=='razorbug') for(const v of m.vehicles) {
        if(!v.alive || this.struck.has(v.id) || d.safe(v.pos)) continue;
        const dx=this.pos.x-v.pos.x,dz=this.pos.z-v.pos.z,{hx,hz}=v.spec;
        if(dx*dx+dz*dz>(spec.radius+hx+hz)**2) continue;
        // Check the closest point on the rotated transport, so a clipped
        // nose can take a hit while a parallel near miss stays clear.
        const c=Math.cos(v.yaw),sn=Math.sin(v.yaw);
        const x=clamp(dx*c-dz*sn,-hx,hx),z=clamp(dx*sn+dz*c,-hz,hz);
        step.set(v.pos.x+x*c+z*sn,v.pos.y,v.pos.z+z*c-x*sn);
        if(!this.touches(m,step)) continue;
        this.struck.add(v.id);
        v.speed*=.42;
        m.damageVehicle(v,spec.damage*(this.heavy?3:1.6),null);
      }
    }
    if(k<1) return;
    const extra=this.id==='worldbreaker'?2:this.id==='stonemaw'&&this.phase===3?1:0;
    if(move==='quake' && this.followUps<extra) {
      this.followUps++;
      this.warn(d,'quake');
    } else if(this.id==='nightstalker' && move==='pounce' && !this.followUps && this.prey?.state==='alive' &&
        this.prey.dist2(this)<18**2) {
      this.followUps++;
      this.target.copy(this.prey.pos);
      this.target.y=m.terrain.heightAt(this.target.x,this.target.z);
      this.yaw=yawTo(this.target.x-this.pos.x,this.target.z-this.pos.z);
      this.warn(d,this.canLeap(m,this.pos.distanceTo(this.target))?'pounce':'sweep');
    } else if(move==='charge' && this.phase>1 && this.id==='thornback' &&
      m.soldiers.some(s=>s.state==='alive' && s.dist2(this)<moves.sweep.radius**2)) {
      this.warn(d,'sweep');
    } else {
      this.followUps=0;
      this.enter('recover',this.id==='spitter'?2.12:this.heavy?2.1-.34*this.phase:this.id==='ironclaw'?1.32:.8);
    }
  }
  private separate(m:Match) {
    const r=this.spec.radius+.65;
    for(const s of m.soldiers) {
      if(s.state!=='alive'||s.vehicle||s.dist2(this)>=r*r||
        s.pos.y+1.8<this.pos.y||s.pos.y>this.pos.y+this.spec.height*1.6) continue;
      const dx=s.pos.x-this.pos.x,dz=s.pos.z-this.pos.z,dist=Math.hypot(dx,dz);
      s.pos.x=this.pos.x+(dist?dx/dist:1)*r;
      s.pos.z=this.pos.z+(dist?dz/dist:0)*r;
      m.col.resolveCharacter(s.pos,.42,s.pos.y,s.bodyHeight);
      s.pos.y=Math.max(s.pos.y,m.infantryFloor(s));
    }
  }
  update(d:WildDirector,dt:number) {
    const {m}=d;
    this.elapsed+=dt;
    const active=this.state==='windup'||this.state==='attack';
    if(!active && this.hp && m.player.dist2(this)>80**2 &&
      this.elapsed<(this.prey?.0625:.21)) return;
    dt=this.elapsed;
    this.elapsed=0;
    const prev=this.progress;
    this.progress=Math.min(1,this.progress+dt/this.span);
    if(!this.hp) return;
    if(this.id==='burrower') this.pos.y+=this.depth;
    if(this.lostFooting(m,dt)) { this.depth=0; return; }
    if(!active && (m.time>=this.nextSense||this.prey&&this.prey.state!=='alive')) d.sense(this);
    switch(this.state) {
      case 'windup':
        if(this.progress>=1) this.enter('attack',this.move.span);
        break;
      case 'attack': this.strike(d,prev); break;
      case 'stagger': case 'recover':
        if(this.progress>=1) this.enter('pursue');
        break;
      default:
        if(this.prey) {
          if(this.state!=='pursue') this.enter('pursue');
          this.pursue(d,dt,this.prey);
        } else if(this.raiding) {
          // A raiding pack returns to its depot after fighting a defender.
          const dist=(this.den.x-this.pos.x)**2+(this.den.z-this.pos.z)**2;
          if(dist<4.5**2) {
            if(this.state!=='feed') this.enter('feed');
          } else {
            if(this.state!=='roam') this.enter('roam');
            this.walk(d,dt,this.den,this.spec.pace*.93);
          }
        } else if(this.state==='roam') {
          const dist=(this.target.x-this.pos.x)**2+(this.target.z-this.pos.z)**2;
          if(this.progress>=1 || dist<3) this.enter(this.heavy?'feed':'rest',3+this.uid%4);
          else this.walk(d,dt,this.target,this.alertUntil>m.time?this.spec.pace*.88:1.9);
        } else if(this.state==='pursue'||this.progress>=1) {
          const angle=d.random()*Math.PI*2;
          this.target.copy(this.den);
          this.target.x+=8*Math.cos(angle);
          this.target.z+=8*Math.sin(angle);
          this.enter('roam',9);
        }
    }
    if(this.id==='burrower') {
      // A mound travels above a submerged beast. The eruption is vulnerable
      // from the second half of its tell through the whole recovery.
      const depth=this.state==='pursue' ? 1.45 :
        this.state==='windup'?1.45*Math.max(0,1-this.progress*1.65):0;
      this.depth+=clamp(depth-this.depth,-dt*4,dt*3);
      this.pos.y-=this.depth;
    }
    if(this.id==='stormwing' && this.state!=='attack') {
      const ground=Math.max(WATER_Y,m.terrain.heightAt(this.pos.x,this.pos.z));
      const height=this.state==='recover'?10*this.progress**2:10+Math.sin(m.time*1.32);
      this.pos.y+=clamp(ground+height-this.pos.y,-dt*7,dt*11);
    }
    if(this.id==='tidebreaker') this.pos.y=WATER_Y-.52+.36*Math.sin(m.time*2);
    if(this.id!=='razorbug' && !this.buried) this.separate(m);
  }
}
