import { Vector3 } from 'three/webgpu';
import { BEASTS, type BeastId } from '../core/Hunts';
import { angleDiff, clamp, dampAngle, smoothstep, yawTo } from '../core/math';
import { MAT_STONE, MAT_WOOD, raySphere, type RayHit } from '../world/Colliders';
import { Valley } from './Valley';
import { MountainHunt } from './MountainHunt';
import { ValleyGuard } from './ValleyGuard';
import { ThornbackGuide } from './ThornbackGuide';
import { turnToward } from './Facing';
import { MAP, MAP_HALF, WATER_Y } from '../world/Layout';
import type { Match, TraceResult } from './Match';
import type { ModeRules } from './Modes';
import type { Soldier } from './Soldier';
import { activeSignature } from './Signatures';
import { veiled } from './Powers';

export type BeastState = 'roam' | 'rest' | 'feed' | 'pursue' | 'windup' | 'attack' | 'recover' | 'stagger' | 'retreat' | 'fallen';
export type BeastAttack = 'charge' | 'sweep' | 'pounce' | 'frost' | 'slam' | 'quake';

/** Beast Hunts and Wild Frontiers share the same defensive effects. Keep
 * them here so damage from other combatants never benefits from a set. */
export function beastStrike(m:Match, s:Soldier, move:BeastAttack, damage:number, name:string, heavy:boolean) {
  const active=activeSignature(m,s);
  const warm=move==='frost' && s===m.player && m.hunt && m.provisions?.meal==='tea';
  const shield=move==='frost' && active==='frostfang';
  const resist=s.isPlayer ? m.frontier?.bonus.resist??1 : 1;
  const armor=active==='thornback' ? .65 : shield ? .25 : 1;
  m.damage(s,damage*resist*armor*(warm ? .5 : 1),null,false,false,name);
  if (move==='frost' && !warm && !shield) s.taggedFor=2.8;
  if (s.isPlayer && heavy && (move==='slam' || move==='charge') && active!=='stonemaw') s.knockdownT=.42;
}

/** Hunts use the ordinary offline match clock, squad, medical care and result event. */
export const huntRules: ModeRules = {
  objectives: () => [],
  canCapture: () => false,
  spawnCost: () => 0,
  tick: (m, dt) => m.hunt!.update(dt),
  focus: m => m.hunt!.pos,
  status: m => m.hunt!.state === 'fallen' ? 'Gather the harvest' : 'Hunt ' + BEASTS[m.hunt!.id].name,
  verdict: m => m.hunt!.harvested ? { winner: m.player.team, reason: 'Harvest secured' }
    : m.time >= m.duration ? { winner: 1-m.player.team, reason: 'Contract expired' } : null,
};

// Hit envelopes follow the rigs' -Z forward axis. First three entries are the
// crown and shoulders. Remaining volumes are the body, hindquarters and legs.
type Sphere = [x:number, y:number, z:number, radius:number];
const quadruped: Sphere[] = [
  [0,3.8,-3,1.65], [1.6,3.5,-1,1.3], [-1.6,3.5,-1,1.3], [0,3,0,2.25], [0,2.8,1.8,1.7],
  [1.1,1,-1.4,.92], [-1.1,1,-1.4,.92], [1.1,1,1.75,.85], [-1.1,1,1.75,.85],
];
const giant: Sphere[] = [
  [0,6.8,-1.4,1.6], [3,6.4,0,1.9], [-3,6.4,0,1.9], [0,4.6,0,2.7],
  [1.4,1.65,0,1.55], [-1.4,1.65,0,1.55], [3.7,3.25,-.9,1.45], [-3.7,3.25,-.9,1.45],
];
const stats = {
  thornback: { hp: 3000, plate: 285, pace: 6.5, turn: 2.4, origin: [-130, 9] },
  frostfang: { hp: 3600, plate: 310, pace: 9, turn: 3.4, origin: [-148, 12] },
  stonemaw: { hp: 4300, plate: 380, pace: 5.4, turn: 1.65, origin: [-84, 53] },
};
// Strike times are in normalized animation time, shared by every simulation rate.
export const moves = {
  charge: { tell: 1.75, span: 1.5, strike: 0, damage: 41, radius: 4, length: 32 },
  sweep: { tell: 1.3, span: .85, strike: .5, damage: 32, radius: 8 },
  pounce: { tell: 1.55, span: 1, strike: .9, damage: 46, radius: 8 },
  frost: { tell: 1.7, span: 1.5, strike: .25, damage: 29, radius: 24, half: 32*Math.PI/180 },
  slam: { tell: 1.65, span: 1.25, strike: .35, damage: 57, radius: 9 },
  quake: { tell: 1.7, span: 1.65, strike: .15, damage: 35, radius: 18 },
} as const;
const hit: RayHit = { t: 0, nx: 0, ny: 0, nz: 0, mat: 0 };

export class BeastEncounter {
  readonly valley?:Valley;
  readonly mountain?:MountainHunt;
  readonly guide?:ThornbackGuide;
  readonly guard?:ValleyGuard;
  get remaining(){return Math.max(0,(1-this.progress)*this.duration);}
  /** A sealed den can be much closer than the original trailhead. */
  get supply(){
    const p=this.m.player;
    let best=Infinity,nearest:Match['ammoBoxes'][number]|undefined;
    if(this.guard)for(const box of this.m.ammoBoxes){
      if(box.parcel||box.team!==p.team||box.life<=0)continue;
      const d=(p.pos.x-box.x)**2+(p.pos.z-box.z)**2;
      if(d<best){best=d;nearest=box;}
    }
    return nearest??this.camp;
  }
  get liningUp(){return this.state==='pursue'&&this.setup>0;}
  /** In Big Valley each three points of hunter damage fund one more point
   * of squad damage. The hunter always has to land the finishing blow. */
  private get supportLeft(){
    const base=this.maxHp*.28-this.support;
    if(!this.guard)return base;
    const hunterDamage=this.maxHp-this.hp-this.support;
    return Math.min(this.hp-this.maxHp*.05,base+hunterDamage/3);
  }
  get canAssist(){
    return !!this.hp && this.engaged && !this.deflecting && this.supportLeft>1e-6 &&
      (this.guard ? this.m.player.state==='alive' && this.m.player.dist2(this)<68**2 : this.m.time-this.lastHit<5);
  }
  get deflecting(){
    if(this.mountain)return this.engaged&&this.hp>0&&this.mountain.protected;
    return !!this.valley && this.engaged && this.hp>0 && this.state!=='stagger' && !this.valley.trapped;
  }
  readonly pos = new Vector3();
  readonly camp = new Vector3();
  readonly target = new Vector3();
  readonly den = new Vector3();
  private readonly start = new Vector3();
  private readonly struck = new Set<Soldier>();
  private readonly species;
  private readonly zones;
  readonly maxHp: number;
  readonly damageByHunter = new Map<Soldier,number>();
  hp: number;
  armor: [number,number,number] = [1,1,1];
  phase: 1|2|3 = 1;
  state: BeastState = 'rest';
  attack: BeastAttack = 'charge';
  yaw = 0;
  speed = 0;
  snaredUntil = 0;
  progress = 0;
  engaged = false;
  harvested = false;
  private duration = 5;
  private patrol = 0;
  private turns = 0;
  private secondWave = false;
  private fleeing = false;
  private path: number[] = [];
  private repath = 0;
  private setup = 0;
  private nextToss = 0;
  private detour = 0;
  private detourYaw = 0;
  private support = 0;
  private lastHit = -Infinity;
  private impact = false;
  private lowSupply = false;
  private attackTarget?:Soldier;

  constructor(private m: Match, readonly id: BeastId) {
    this.species = stats[id];
    this.hp = this.maxHp = this.species.hp;
    this.zones = id === 'stonemaw' ? giant : quadruped;
    this.attack = id === 'thornback' ? 'charge' : id === 'frostfang' ? 'pounce' : 'slam';
    this.state = id === 'thornback' ? 'feed' : 'rest';
    if(id==='thornback' && MAP.id==='big-valley'){
      this.den.set(136,this.m.terrain.heightAt(136,-36),-36);
      this.pos.copy(this.den);
      this.valley=new Valley(m,this);
      this.guide=new ThornbackGuide(m);
      this.guard=new ValleyGuard(m,this,this.valley);
    }else if(id==='frostfang'&&MAP.id==='ember-pass'||id==='stonemaw'&&MAP.id==='shatterpeaks'){
      this.mountain=new MountainHunt(m,this);
      this.guard=new ValleyGuard(m,this,this.mountain.pack);
    }else this.place();
    this.pos.copy(this.den);
    this.yaw = yawTo(this.camp.x-this.pos.x, this.camp.z-this.pos.z) + .62;
  }

  /** Find a level clearing with a clear approach. Scenery and season variants
   * can change between matches, so inspect the baked world, not just the map. */
  private place() {
    const {terrain, col, nav} = this.m, [x0,z0] = this.species.origin;
    const clear = (x:number,z:number,y:number,r:number) =>
      y > WATER_Y+.6 && !nav.isBlocked(x,z) && !col.resolveCircle({x,z},r,y,6,.22);
    for (let i=0; i<500; i++) {
      const a=i*2.39996, r=4*Math.sqrt(i), x=x0+r*Math.cos(a), z=z0+r*Math.sin(a);
      const y=terrain.heightAt(x,z);
      if (!clear(x,z,y,i<120 ? 6 : 3.1)) continue;
      this.den.set(x,y,z);
      for (let j=0; j<16; j++) {
        const dx=30*Math.cos(j*2.39996), dz=30*Math.sin(j*2.39996);
        const h=terrain.heightAt(x+dx,z+dz);
        if (!clear(x+dx,z+dz,h,5) || Math.abs(h-y)>2.8) continue;
        this.camp.set(x+dx,h,z+dz);
        let ok=true;
        for (let k=1; k<10; k++) {
          const u=x+dx*k/10, v=z+dz*k/10, w=terrain.heightAt(u,v);
          if (!clear(u,v,w,2.7) || Math.abs(w-y-(h-y)*k/10)>1.25) { ok=false; break; }
        }
        if (ok) return;
      }
    }
    // Confined terrain: still prefer a valid footpath to either party spawning in a wall.
    const [cx,cz]=nav.nearestFree(this.den.x+30,this.den.z);
    this.camp.set(cx,terrain.heightAt(cx,cz),cz);
  }

  opening(s: Soldier) {
    const i=this.m.squad.indexOf(s);
    const a=yawTo(this.den.x-this.camp.x,this.den.z-this.camp.z);
    const side=s.isPlayer ? 0 : i===1 ? -3 : i===2 ? 3 : -2;
    const ahead=s.isPlayer ? 0 : i===3 ? -2 : 3;
    const x=this.camp.x+side*Math.cos(a)-ahead*Math.sin(a);
    const z=this.camp.z-side*Math.sin(a)-ahead*Math.cos(a);
    return {x,z,yaw:yawTo(this.pos.x-x,this.pos.z-z)};
  }

  /** Same hit volumes and vertical recoil as the staggered pose in trace(). */
  staggerPlate(i:number,out:Vector3){
    const [x,y,z]=this.zones[i], c=Math.cos(this.yaw),sn=Math.sin(this.yaw);
    return out.set(this.pos.x+x*c+z*sn,this.pos.y+y-this.staggerDrop,this.pos.z+z*c-x*sn);
  }
  private get staggerDrop(){return .55*Math.sin(Math.PI*Math.sqrt(this.progress));}

  /** The trace already contains the nearest solid surface. Never replace a
   * nearer rock, crest or building with a beast behind it. */
  trace(r:TraceResult, ox:number, oy:number, oz:number, dx:number, dy:number, dz:number) {
    if (!this.hp) return;
    this.valley?.trace(r,ox,oy,oz,dx,dy,dz);
    this.mountain?.trace(r,ox,oy,oz,dx,dy,dz);
    const c=Math.cos(this.yaw), sn=Math.sin(this.yaw);
    // Follow the visible drop of the head and plates through the largest poses.
    const winding=this.state==='windup' ? this.progress : this.state==='attack' ? 1 :
      this.state==='recover' ? 1-this.progress : 0;
    const drop=this.state==='rest' ? 1 : this.state==='stagger' ? this.staggerDrop :
      this.id==='stonemaw' ? (this.state==='windup'?0:.72*winding) :
      this.id==='frostfang' ? (this.state==='windup'?.58*winding:0) : this.attack==='charge'?.38*winding:0;
    const scoop=this.valley?.clods.find(t=>t.boss&&t.phase==='windup')?.progress;
    const neck=scoop!==undefined ? 1.4*smoothstep(0,.34,scoop)*(1-smoothstep(.68,1,scoop)) :
      this.state==='feed' ? .7 : this.state==='rest' ? .2 :
      this.attack==='charge' ? .57*winding : 0;
    for (let i=0; i<this.zones.length; i++) {
      const [x,y,z,radius]=this.zones[i];
      const u=this.pos.x+x*c+z*sn, w=this.pos.z+z*c-x*sn;
      const v=this.pos.y+y-(i===0 ? drop+neck : i<4 ? drop : 0);
      const t=raySphere(ox,oy,oz,dx,dy,dz,u,v,w,radius);
      if (t>=r.t) continue;
      r.type='beast'; r.t=t; r.part=i<3 ? i : -1;
      r.soldier=r.vehicle=null; r.head=false; r.mat=this.id==='thornback' ? MAT_WOOD : MAT_STONE;
      r.nx=(ox+dx*t-u)/radius; r.ny=(oy+dy*t-v)/radius; r.nz=(oz+dz*t-w)/radius;
    }
  }

  blast(s:Soldier,x:number,y:number,z:number,radius:number,damage:number) {
    this.valley?.blast(s,new Vector3(x,y,z),radius,damage);
    this.mountain?.blast(s,new Vector3(x,y,z),radius,damage);
    const dx=this.pos.x-x, dy=this.pos.y+3-y, dz=this.pos.z-z, d=Math.hypot(dx,dy,dz);
    if (d<radius+2 && (d<2 || !this.m.col.raycast(x,y+.3,z,dx/d,dy/d,dz/d,d-2,hit))) {
      this.hit(s,damage*(1-Math.max(0,d-2)/radius),-1,false);
    }
  }

  hit(s: Soldier, damage: number, part: number, direct=true) {
    if (!this.hp || this.m.over || !(damage>0)) return;
    if(this.mountain&&part<=-100){this.mountain.hitSite(s,damage,part);return;}
    if(this.guard && part<-1){this.guard.hit(s,damage,part);return;}
    if(this.mountain)damage*=this.mountain.multiplier;
    else if(this.deflecting){
      if(s.isPlayer)this.m.ev.emit('beastBlock',this);
      return;
    }
    // Companions contribute while the player is engaged, but can't hunt alone.
    const plated=part>=0 && this.armor[part]>0;
    const exposed=part>=0 && !plated;
    const scale=plated ? .55 : exposed ? 1.65 : 1;
    if (s.isPlayer) {
      this.lastHit=this.m.time;
      if (s.loot && !s.vehicle) damage*=s.loot.strike(exposed,true,direct?this:undefined,plated);
    }
    else {
      if (!this.canAssist) return;
      // Count actual HP taken after armour in Big Valley. Keep the older
      // hunts' fixed pre-armour cap for their existing progression.
      const cost=this.guard ? scale : 1;
      damage=Math.min(damage*.24, this.supportLeft/cost);
      this.support+=damage*cost;
    }
    this.engaged=true;
    const before=this.hp;
    this.hp=Math.max(0,this.hp-damage*scale);
    this.damageByHunter.set(s,(this.damageByHunter.get(s)??0)+(before-this.hp));
    if (plated) {
      this.armor[part]=Math.max(0,this.armor[part]-damage/this.species.plate);
      if (!this.armor[part]) {
        this.m.ev.emit('beastBreak',{beast:this,part});
        if (this.hp && !this.guard) this.enter('stagger',1.9);
      }
    }
    if (!this.hp) {
      this.enter('fallen',1.2);
      this.m.notice(BEASTS[this.id].name+' fell · approach to harvest',true);
    } else {
      const next=this.hp/this.maxHp;
      if (next<.35 && this.phase!==3) { this.phase=3; this.fleeing=!this.guard; }
      else if (next<.7 && this.phase===1) this.phase=2;
      if (this.peaceful) this.enter('pursue');
    }
    this.m.ev.emit('hit',{attacker:s,head:exposed,killed:!this.hp,beast:this,part,direct});
  }

  canHarvest() {
    const p=this.m.player;
    return !this.harvested && !this.m.over && this.m.time<this.m.duration &&
      this.state==='fallen' && this.progress>=1 && p.state==='alive' &&
      !p.vehicle && !p.knockdownT && p.pos.distanceToSquared(this.pos)<=36;
  }
  harvest() {
    if (!this.canHarvest()) return false;
    this.harvested=true;
    return true;
  }

  stun(seconds:number){
    if(!this.hp||this.m.over)return;
    this.engaged=true;
    this.enter('stagger',seconds);
  }

  private get peaceful() { return this.state==='feed' || this.state==='rest' || this.state==='roam'; }

  private enter(state: BeastState, duration=1) {
    if(this.valley && state==='recover' && this.state==='attack' && this.attack==='charge'){
      this.m.ev.emit('beastMiss',this);
    }
    this.setup=0;
    this.speed=this.progress=0;
    this.state=state; this.duration=duration;
    this.pos.y=this.m.terrain.heightAt(this.pos.x,this.pos.z);
    if (state==='attack') {
      this.valley?.startRush();
      this.struck.clear(); this.impact=false; this.start.copy(this.pos);
    }
    if (state==='stagger') this.secondWave=false;
    if (state==='pursue' || state==='retreat') this.repath=0;
    this.m.ev.emit('beastState',this);
  }

  /** The regular AI still handles follow orders, rescue, movement and restocking.
   * Never divert a medic who has already chosen a patient. */
  private assist(s:Soldier) {
    const b=s.ai;
    if (!b || b.reviveTarget || b.assist || s.dragging || s.sprinting || s.climbing ||
        s.reloadT>0 || s.slot.def.kind!=='gun' || s.dist2(this)>68**2) return;
    const dx=this.pos.x-s.pos.x, dz=this.pos.z-s.pos.z;
    const dy=this.pos.y+(this.id==='stonemaw' ? 4.6 : 3)-s.pos.y-s.eye;
    const d=Math.hypot(dx,dy,dz);
    s.yaw=yawTo(dx,dz);
    s.pitch=Math.atan2(dy,Math.hypot(dx,dz));
    if (s.cooldown>0 || d<1 || b.pauseT>this.m.time) return;
    if (s.slot.ammo<=0) { s.reloadT=s.slot.def.reload; return; }
    const ox=s.pos.x, oy=s.pos.y+s.eye, oz=s.pos.z;
    if (this.m.trace(s.team,ox,oy,oz,dx/d,dy/d,dz/d,d,null).type!=='beast') return;
    this.m.fireGun(s,ox,oy,oz,dx/d,dy/d,dz/d);
    if (--b.burst<=0) { b.burst=2; b.pauseT=this.m.time+1.35+s.id*.13; }
  }

  private breakScenery(radius:number) {
    if (this.m.battle.destruction===false) return;
    const {x,z}=this.pos;
    for (const b of this.m.dyn.breakables)
      if (b.alive && (b.x-x)**2+(b.z-z)**2<(radius+b.len*.35)**2) this.m.breakProp(b);
    for (const b of this.m.dyn.sections) {
      if (b.stage===3 || b.kind==='span' || (b.x-x)**2+(b.z-z)**2>(radius+b.w*.3)**2) continue;
      if (b.kind==='pine' || b.kind==='crate') this.m.damageSection(b,3);
      else if (this.id==='stonemaw' || this.attack==='charge') this.m.damageSection(b,2);
    }
  }

  /** The infantry route can brush a corner that the boar is too wide
   * to clear. Follow the nearer tangent, then request a fresh route. */
  private skirt(normal:number){
    if(!this.guard||this.detour>0)return;
    this.detourYaw=normal+(angleDiff(normal,this.yaw)>0?1.4:-1.4);
    this.detour=1.65;
    this.repath=0;
  }

  /** Sweep in sub-metre steps so a rush cannot tunnel through a solid wall. */
  private travel(distance:number, rushing=false) {
    const p=this.pos, sn=Math.sin(this.yaw), c=Math.cos(this.yaw);
    while (distance>0) {
      const d=Math.min(.55,distance);
      const next={x:p.x-sn*d,z:p.z-c*d};
      const y=this.m.terrain.heightAt(next.x,next.z);
      if (Math.max(Math.abs(next.x),Math.abs(next.z))>MAP_HALF-4 ||
          y<=WATER_Y || Math.abs(y-p.y)>.9){
        this.skirt(this.yaw+Math.PI);
        return false;
      }
      if(this.valley){
        const obstacle=this.valley.obstacle(new Vector3(next.x,y,next.z),rushing);
        if(obstacle){
          // Enter the bog, but stop short of embedding the body in rock.
          if(obstacle==='mud')p.set(next.x,y,next.z);
          this.enter('stagger',obstacle==='rock'?6:4);
          this.m.ev.emit('beastImpact',this);
          return false;
        }
        this.valley.clearTrees(p,this.yaw);
      }
      if (rushing) this.breakScenery(3.15);
      const block=this.m.col.resolveCircle(next,2.25,y,5,.9);
      if(block){
        const moved=Math.hypot(p.x-next.x,p.z-next.z);
        if(rushing||moved>d+.1||this.guard&&moved<d*.3){
          this.skirt(yawTo(next.x-p.x+sn*d,next.z-p.z+c*d));
          return false;
        }
      }
      p.set(next.x,this.m.terrain.heightAt(next.x,next.z),next.z);
      if(rushing)this.valley?.trample();
      distance-=d;
    }
    return true;
  }

  private walk(dt:number, dest:Vector3, pace:number) {
    const p=this.pos;
    if (this.detour<=0&&this.m.time>=this.repath) {
      this.path=this.m.nav.findPath(p.x,p.z,dest.x,dest.z,!this.guard);
      this.repath=this.m.time+.75;
    }
    while (this.path.length>=2 && Math.hypot(this.path[0]-p.x,this.path[1]-p.z)<2.8) this.path.splice(0,2);
    const aim=this.detour>0?this.detourYaw:yawTo((this.path[0]??dest.x)-p.x,(this.path[1]??dest.z)-p.z);
    if(this.detour>0)this.detour=Math.max(0,this.detour-dt);
    const step=this.species.turn*dt;
    this.yaw+=clamp(angleDiff(this.yaw,aim),-step,step);
    this.speed=pace*(this.valley?.wet(p)?.45:1)*(this.snaredUntil>this.m.time ? .55 : 1)*Math.max(0,Math.cos(angleDiff(this.yaw,aim)));
    if (!this.travel(this.speed*dt)) this.speed=0;
  }

  private separate(s:Soldier) {
    const p=s.pos, dx=p.x-this.pos.x, dz=p.z-this.pos.z;
    const d=Math.hypot(dx,dz), r=this.id==='stonemaw' ? 3.45 : 3.1;
    if (d>=r || p.y+1.9<this.pos.y || p.y>this.pos.y+6) return;
    p.x=this.pos.x+(d ? dx/d : 1)*r;
    p.z=this.pos.z+(d ? dz/d : 0)*r;
    this.m.col.resolveCharacter(p,.42,p.y,s.bodyHeight);
    p.y=Math.max(p.y,this.m.infantryFloor(s));
  }

  private windup(move:BeastAttack) {
    this.attack=move;
    this.enter('windup',moves[move].tell*(!this.valley && this.phase===3 ? .8 : 1));
  }

  private pursue(dt:number, prey:Soldier) {
    const dx=prey.pos.x-this.pos.x, dz=prey.pos.z-this.pos.z, d=Math.hypot(dx,dz);
    // Let the herd screen one throw before pushing through. Once he starts
    // lining up a charge, new arrivals cannot interrupt the hunter's lure.
    const v=this.valley;
    if(v&&!this.setup){
      if(v.clods.some(t=>t.boss))return;
      if(this.m.time>=this.nextToss&&d>13&&d<43&&v.herd.some(a=>{
        if(!a.hp||a.cave||!a.alert||a.phase==='flee')return false;
        const x=a.pos.x-this.pos.x,z=a.pos.z-this.pos.z;
        const along=(x*dx+z*dz)/d;
        return along>3&&along<=d+1&&Math.abs(x*dz-z*dx)<8*d;
      })){
        this.speed=0;
        this.yaw=turnToward(this.yaw,yawTo(dx,dz),dt,4.2,7);
        if(Math.abs(angleDiff(this.yaw,yawTo(dx,dz)))<.15){
          v.toss(this,prey);
          this.nextToss=this.m.time+11;
        }
        return;
      }
    }
    const reach=this.id==='thornback' ? 29 : this.id==='frostfang' ? (this.mountain?24:22) :
      this.mountain ? (this.turns%2===0?16:8.25) : this.phase>1 && this.turns%2===1 ? 16 : 7.5;
    if (d>reach || this.detour>0) {
      this.setup=0;
      this.walk(dt,prey.pos,this.species.pace*(this.phase===3 ? 1.28 : 1));
      return;
    }
    this.speed=0;
    const aim=yawTo(dx,dz);
    if(this.valley){
      // Track the hunter while lining up. Windup is the commitment cue:
      // the direction stays fixed from that point until the rush ends.
      this.setup+=dt;
      this.yaw=turnToward(this.yaw,aim,dt,4.2,7);
      if(this.setup<1.1)return;
    }else this.yaw=dampAngle(this.yaw,aim,this.species.turn,dt);
    if (Math.abs(angleDiff(this.yaw,aim))>.15 && this.setup<1.8) return;
    this.yaw=aim;
    this.attackTarget=prey;
    this.target.copy(prey.pos);
    this.target.y=this.m.terrain.heightAt(this.target.x,this.target.z);
    this.turns++;
    if (this.id==='thornback') this.windup(!this.valley && d<7.5 ? 'sweep' : 'charge');
    else if (this.id==='frostfang') {
      // A mid-leap stagger or defeat must still leave the beast on reachable ground.
      this.windup(this.turns%2===0 || !this.canLand(d) ? 'frost' : 'pounce');
    } else if(this.mountain)this.windup(this.turns%2===1?'quake':'slam');
    else this.windup(this.phase>1 && this.turns%2===0 ? 'quake' : 'slam');
  }

  private canLand(distance:number) {
    const step=new Vector3(), n=Math.max(1,Math.ceil(distance));
    for (let i=1; i<=n; i++) {
      step.lerpVectors(this.pos,this.target,i/n);
      const y=this.m.terrain.heightAt(step.x,step.z);
      if (y<=WATER_Y+.25 || Math.abs(y-step.y)>2 ||
          this.m.col.resolveCircle(step,2.3,y,6,.9)) return false;
    }
    return true;
  }

  private strike(dt:number) {
    const move=this.attack, spec=moves[move], k=this.progress;
    if (move==='charge') {
      this.speed=moves.charge.length/spec.span;
      const covered=Math.hypot(this.start.x-this.pos.x,this.start.z-this.pos.z);
      if (!this.travel(Math.min(dt*this.speed,moves.charge.length-covered),true)) {
        if(!this.valley)this.enter('stagger',2.1);
        else if(this.state!=='stagger')this.enter('recover',1);
        return;
      }
    } else if (move==='pounce') {
      const t=Math.min(1,k/spec.strike);
      this.pos.lerpVectors(this.start,this.target,t);
      this.pos.y+=4*4.8*t*(1-t);
    }
    if (k<spec.strike) return;
    const first=!this.impact;
    if (first) {
      this.impact=true;
      this.m.ev.emit('beastImpact',this);
      if (move!=='charge' && move!=='frost') this.breakScenery(move==='quake' ? 13 : 6);
    }
    for (const s of this.m.soldiers) {
      if (s.state!=='alive' || this.struck.has(s)) continue;
      const dx=s.pos.x-this.pos.x, dz=s.pos.z-this.pos.z, d=Math.hypot(dx,dz);
      const forward=-dx*Math.sin(this.yaw)-dz*Math.cos(this.yaw);
      if(this.mountain){
        if(move==='frost'&&this.mountain.heated(s.pos))continue;
        if(move==='quake'&&s.airborne&&Math.abs(d-spec.radius*(k-spec.strike)/(1-spec.strike))<1.3){
          // Count the crossing once. Landing on the trailing edge is safe.
          if(s.isPlayer)this.mountain.jumped=true;
          this.struck.add(s);
          continue;
        }
      }
      const touches=move==='charge' ? d<=spec.radius :
        move==='quake' ? Math.abs(d-spec.radius*(k-spec.strike)/(1-spec.strike))<1.3 && !s.airborne :
        move==='frost' ? d<=spec.radius && forward>=d*Math.cos(moves.frost.half) :
        first && d<=spec.radius;
      if (!touches) continue;
      const dy=s.pos.y+1-(this.pos.y+2), dist=Math.hypot(d,dy);
      if (dist>1 && this.m.col.raycast(this.pos.x,this.pos.y+2,this.pos.z,dx/dist,dy/dist,dz/dist,dist-.4,hit)) continue;
      this.struck.add(s);
      s.hurtX=this.pos.x; s.hurtZ=this.pos.z;
      beastStrike(this.m,s,move,spec.damage,BEASTS[this.id].name,true);
      if(this.valley&&activeSignature(this.m,s)!=='stonemaw')this.valley.shove(s);
    }
    if (k<1) return;
    if(this.mountain){
      const target=this.m.opts.liveStory&&this.attackTarget?.isPlayer?this.attackTarget:this.m.player;
      const avoided=target.state==='alive'&&!this.struck.has(target);
      const heat=move==='pounce'&&this.mountain.heated(this.pos);
      if(heat||move==='quake'&&this.mountain.jumped){
        this.stun(heat?6:4.8);
        return;
      }
      if(avoided&&(move==='pounce'||move==='slam')){
        this.stun(move==='slam'?3.1:2);
        return;
      }
    }
    if (!this.valley && move==='charge' && this.phase>1 && this.m.player.dist2(this)<moves.sweep.radius**2) {
      // After the first phase watch for a follow-through instead of a safe pause.
      this.windup('sweep');
    } else if (move==='quake' && this.phase===3 && !this.secondWave) {
      this.secondWave=true;
      this.windup('quake');
    } else {
      this.secondWave=false;
      this.enter('recover',this.phase===1 ? 2.25 : this.phase===2 ? 1.6 : 1.15);
    }
  }

  update(dt:number) {
    this.valley?.update(dt);
    this.mountain?.update(dt);
    this.progress=Math.min(1,this.progress+dt/this.duration);
    if (!this.hp) return;
    const player=this.m.player;
    if (player.state==='alive') {
      const low=player.slots[0].reserve===0;
      if (low && !this.lowSupply){
        const q=this.supply;
        this.m.notice((this.guard?'Follow the green supply marker':'Restock at the trailhead')+' · '+this.m.gridRef(q.x,q.z));
      }
      this.lowSupply=low;
    }
    let prey: Soldier | undefined;
    for (const s of this.m.soldiers) {
      if (s.state!=='alive' || veiled(this.m,s,s.dist2(this))) continue;
      if (!prey || (s.isPlayer!==prey.isPlayer?s.isPlayer:s.dist2(this)<prey.dist2(this))) prey=s;
      if (s.ai && !this.guard && this.canAssist) this.assist(s);
      if (!this.hp) return;
    }
    const nearby=this.m.opts.liveStory&&prey?.isPlayer?prey:player;
    if (this.peaceful && nearby.state==='alive' && nearby.dist2(this)<(this.valley?34:this.mountain?32:19)**2 && !veiled(this.m,nearby,nearby.dist2(this))) {
      this.engaged=true;
      this.enter('pursue');
    }
    if (this.fleeing && this.state==='pursue' && prey) {
      this.fleeing=false;
      this.target.subVectors(this.pos,prey.pos).setY(0).normalize().multiplyScalar(29).add(this.pos);
      this.enter('retreat',4.2);
    }
    switch (this.state) {
      case 'rest': case 'feed':
        if (this.progress===1) {
          const a=++this.patrol*2.4;
          this.target.copy(this.den);
          const radius=this.mountain?18:9;
          this.target.x+=radius*Math.cos(a); this.target.z+=radius*Math.sin(a);
          if(this.valley){
            this.target.set(205*Math.cos(a),0,180*Math.sin(a));
            this.target.y=this.m.terrain.heightAt(this.target.x,this.target.z);
          }
          this.enter('roam',this.valley?64:6);
        }
        break;
      case 'roam': case 'retreat':
        if (this.progress===1 || this.target.distanceToSquared(this.pos)<5) {
          if (this.state==='retreat') this.enter('pursue');
          else this.enter(this.patrol%2 ? 'rest' : 'feed',5);
        } else this.walk(dt,this.target,this.state==='roam' ? (this.valley?3.9:this.mountain?2.95:1.65) : this.species.pace*1.4);
        break;
      case 'pursue':
        if (prey) this.pursue(dt,prey);
        else this.speed=0;
        break;
      case 'windup':
        if (this.progress===1) this.enter('attack',moves[this.attack].span);
        break;
      case 'attack': this.strike(dt); break;
      case 'recover': case 'stagger':
        if (this.progress===1) this.enter(this.valley&&!this.engaged?'feed':'pursue');
        break;
    }
    for (const s of this.m.soldiers) if (s.state==='alive') this.separate(s);
  }
}
