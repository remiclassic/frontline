import { angleDiff, clamp, damp, lerp, smoothstep, yawTo } from '../core/math';

import travel from './protectorTravel.json';

type FinishWeapon='Sword'|'Axe'|'Mace';
type Take=1|2|3;
export type FinishClip=`${FinishWeapon}_${'Execution'|'Executed'}${Take}`;
interface Execution {
  source:Fighter; target:Fighter; attack:FinishClip; reaction:FinishClip;
  x:number; z:number; yaw:number; gap:number; frame:number; impact:number; end:number;
}
// Last moving frames of the pair. Victim files include a long static tail.
const impacts={Sword:[49,31,18],Axe:[34,49,36],Mace:[48,31,33]};
const ends={Sword:[82,76,118],Axe:[99,84,111],Mace:[104,74,68]};

export type MeleeWeapon = 'longsword' | 'sabre' | 'axe' | 'maul';
export type Shield = 'none' | 'buckler' | 'kite';
export type Strike = 'slash' | 'thrust' | 'overhead';
export type MeleePhase = 'idle' | 'guard' | 'windup' | 'release' | 'recover' | 'feint' | 'dodge' | 'stagger' | 'down';
export interface MeleeInput {
  /** Absolute -Z forward yaw. Movement axes are relative to this heading. */
  yaw?: number;
  forward?: number;
  right?: number;
  guard?: boolean;
  /** One press, consumed once. A positive side starts on the fighter's right. */
  attack?: Strike;
  side?: -1 | 1;
  bash?: boolean;
  dodge?: boolean;
  feint?: boolean;
}
export interface MeleeEvent {
  kind: 'swing' | 'hit' | 'block' | 'parry' | 'break' | 'ko' | 'dodge' | 'evade' | 'feint';
  /** On contact source always attacks, target always receives or defends. */
  source: number;
  target: number;
  x: number;
  z: number;
  damage: number;
}

/** Direction toward the other fighter, in the recipient's frame at contact.
 * A trade can deliver an impact without interrupting either release. */
export interface MeleeImpact {
  kind: 'hit' | 'block' | 'parry' | 'break' | 'bash' | 'recoil';
  right: number;
  forward: number;
  strength: number;
  age: number;
  strike: Strike;
  side: -1 | 1;
}

// Base slash stats. Timings in seconds, reach includes the target's collision radius.
export const MELEE_WEAPONS = {
  longsword: { name:'Longsword',  reach:2.22, damage:29, windup:.36, release:.26, recovery:.44, cost:18, pressure:20 },
  sabre:     { name:'Sabre',      reach:1.88, damage:23, windup:.27, release:.23, recovery:.35, cost:14, pressure:14 },
  axe:       { name:'Battle axe', reach:1.98, damage:34, windup:.41, release:.28, recovery:.48, cost:21, pressure:29 },
  maul:      { name:'Maul',       reach:2.06, damage:40, windup:.51, release:.30, recovery:.57, cost:26, pressure:38 },
};
const moves = {
  slash:    { windup:1,   damage:1,    pressure:1,   reach:0,    cost:0 },
  thrust:   { windup:.83, damage:.78,  pressure:.7,  reach:.26,  cost:-2 },
  overhead: { windup:1.2, damage:1.24, pressure:1.3, reach:-.08, cost:4 },
};
const DODGE = .35, DODGE_COST = 24;
const EVADE_TIME = .16, RETURN_WINDOW = .65, RETURN_PLANT = .75;

// Guard half-angle, timed parry window, stamina cost multiplier on block,
// then drain and movement speed per second while the guard is held.
export const SHIELDS = {
  none:    { name:'No shield',  arc:1.22, parry:.21, pressure:1,   drain:3, pace:2.1 },
  buckler: { name:'Buckler',    arc:1.06, parry:.29, pressure:1,   drain:3, pace:2.1 },
  kite:    { name:'Kite shield',arc:1.54, parry:.16, pressure:.6,  drain:5, pace:1.6 },
};
export const SHIELD_BASH = { cost:22, windup:.22, release:.18, reach:1.32, damage:9, pressure:36 };

/** A sample of each weapon's rhythm for the in-place Warcamp preview. */
export const ARENA_COMBOS:Record<MeleeWeapon,readonly Strike[]>={
  longsword:['slash','thrust','overhead'], sabre:['slash','slash','slash'],
  axe:['slash','overhead','slash'], maul:['overhead','slash','overhead']
};

// Pace and drive are in m/s. Shift the weight transfer within a release
// without shifting the contact animation or changing its reach.
const footwork = {
  longsword: { pace:2.1, turn:2.1,  delay:0,    drive:{slash:.90, thrust:2.2, overhead:.82} },
  sabre:     { pace:2.7, turn:2.65, delay:-.35, drive:{slash:1.1, thrust:1.9, overhead:.78} },
  axe:       { pace:1.9, turn:1.85, delay:.24,  drive:{slash:1.2, thrust:1.4, overhead:1.1} },
  maul:      { pace:1.5, turn:1.5,  delay:.55,  drive:{slash:.67, thrust:1.0, overhead:1.3} },
};

interface Intent {
  move: Strike | 'dodge';
  side?: -1 | 1;
  ttl: number;
}

/** Signed release bearing in the fighter's local frame. */
export function slashArc(side: number, progress: number) {
  return (2 * progress - 1) * side * Math.PI * .4;
}

/** Combatant independent of the arena AI, scoring, camera and world collision.
 * Advance all poses, constrain positions in the host world, then resolve contacts.
 * Use small steps (<= 1/60 s) so opposing releases share the same time base. */
export class Fighter {
  x = 0; z = 0; yaw = 0;
  vx = 0; vz = 0;
  hp = 100;
  stamina = 100;
  kos = 0;
  phase: MeleePhase = 'idle';
  strike: Strike = 'slash';
  readonly shield: Shield;
  bashing = false;
  // Nearest opposing body along a bash, used to arrest the visible
  // shield at the contact surface even when the fighters are very close.
  bashSpace = Infinity;
  impact: MeleeImpact | null = null;
  side: -1 | 1 = 1;
  progress = 0;
  combo = 0;
  counter = false;
  riposte = 0;
  evadeCooldown = 0;
  evadeWindow = 0;
  evadeCounter = false;
  private evaded?: Fighter;
  private returnYaw = 0;
  private returnStep = 0;
  private parryCooldown = 0;
  private parry = 0;
  private rest = 0;
  private span = 1;
  private stepX = 0;
  private stepZ = 0;
  private pushedX = 0;
  private pushedZ = 0;
  private queued?: Intent;
  private holding = false;
  private readonly struck = new Set<Fighter>();
  // A missed body cannot be hit again by this release. It doesn't use up
  // a cleave contact or count as a successful maul hit for chaining.
  private readonly passed = new Set<Fighter>();

  protector?:'player'|'bot';
  // Count real commitments, independent of render rate and camera changes.
  slashIndex=0;
  execution?:Execution;
  private take=0;

  finishWith(target:Fighter){
    const family:FinishWeapon=this.weapon==='axe'?'Axe':this.weapon==='maul'?'Mace':'Sword';
    const take:Take=this.protector==='player'&&!this.bashing
      ? ({slash:1,thrust:2,overhead:3} as const)[this.strike]
      : (1+(this.id+this.take++)%3) as Take;
    const dx=target.x-this.x,dz=target.z-this.z;
    this.execution=target.execution={
      source:this,target,attack:`${family}_Execution${take}`,reaction:`${family}_Executed${take}`,
      x:this.x,z:this.z,yaw:yawTo(dx,dz),gap:Math.hypot(dx,dz),frame:0,impact:impacts[family][take-1],end:ends[family][take-1],
    };
    for(const actor of [this,target]){
      actor.vx=actor.vz=actor.pushedX=actor.pushedZ=actor.riposte=0;
      actor.queued=undefined;
      actor.clearEvade();
      actor.setPhase('idle');
    }
  }

  // Only the attacker advances the shared clock. Compress the source root
  // travel to fit the lists and keep the two silhouettes apart at the rail.
  advanceExecution(dt:number,events:MeleeEvent[]){
    const e=this.execution!;
    if(e.source!==this)return;
    const victim=e.target;
    const before=e.frame;
    e.frame=Math.min(e.end,e.frame+dt*30);
    if(before<e.impact-7&&e.frame>=e.impact-7)this.emit(events,'swing');
    if(before<e.impact&&e.frame>=e.impact)this.emit(events,'hit',victim);
    const read=(key:FinishClip,axis:number)=>{
      const data=travel[key],p=Math.min(e.frame,data.length/2-1);
      return lerp(data[2*Math.floor(p)+axis],data[2*Math.ceil(p)+axis],p%1)*.01;
    };
    const s=Math.sin(e.yaw),c=Math.cos(e.yaw);
    const place=(actor:Fighter,x:number,z:number,yaw:number)=>{
      actor.x=clamp(e.x+c*x+s*z,-10,10);
      actor.z=clamp(e.z-s*x+c*z,-8,8);
      actor.yaw+=clamp(angleDiff(actor.yaw,yaw),-dt*18,dt*18);
    };
    const forward=read(e.attack,1)*.46;
    const gap=lerp(e.gap,clamp(1.21+forward+read(e.reaction,1)*.46,.67,2.1),smoothstep(0,10,e.frame));
    // Shift both roots together at the boundary instead of stacking them.
    const tx=-read(e.reaction,0)*.46,tz=forward-gap;
    const endX=e.x+c*tx+s*tz,endZ=e.z-s*tx+c*tz;
    e.x+=clamp(endX,-10,10)-endX;
    e.z+=clamp(endZ,-8,8)-endZ;
    place(this,read(e.attack,0)*.46,forward,e.yaw);
    place(victim,tx,tz,e.yaw+Math.PI);
    if(e.frame>=e.end){
      this.execution=undefined;
      this.kos++;
      victim.hp=0;
      victim.setPhase('down',.75);
      this.emit(events,'ko',victim);
      this.setPhase('idle');
    }
  }

  // Seconds to the next shot. Only the practice marksman owns a magazine.
  rifle?: { next:number; rounds:number; flash:number };

  // Battlefield evades use the soldier's own gait, never a second arena dodge.
  fieldEvade(){
    this.queued=undefined;
    if(this.phase==='windup'||this.phase==='guard')this.setPhase('idle');
  }

  absorbRound(cost:number){
    this.spend(cost);
    const blocked=this.stamina>0;
    this.impact={kind:blocked?'block':'break',strength:blocked?.62:1,age:0,
      strike:'thrust',side:1,forward:1,right:0};
    if(!blocked)this.stagger(.74);
    return blocked;
  }

  tickRifle(dt:number,target:Fighter,events:MeleeEvent[]){
    const gun=this.rifle;
    if(!gun||!this.hp||!target.hp||this.execution||target.execution)return;
    gun.flash=Math.max(0,gun.flash-dt);
    if(this.phase!=='idle'){
      gun.next=Math.max(gun.next,.72);
      return;
    }
    gun.next-=dt;
    if(gun.next>0)return;
    if(!gun.rounds){
      gun.rounds=3;
      gun.next=.85;
      return;
    }
    if(Math.abs(angleDiff(this.yaw,yawTo(target.x-this.x,target.z-this.z)))>.12)return;
    gun.flash=.11;
    gun.next=--gun.rounds ? .48 : 2.2;
    this.contact(target,events);
  }

  constructor(readonly id: number, readonly team: 0 | 1, readonly weapon: MeleeWeapon, shield: Shield = 'none') {
    this.shield = weapon === 'sabre' && (shield === 'buckler' || shield === 'kite') ? shield : 'none';
  }
  get stats() { return MELEE_WEAPONS[this.weapon]; }
  get reach() { return this.bashing ? SHIELD_BASH.reach : this.stats.reach + moves[this.strike].reach; }
  get remaining() { return this.span * (1 - this.progress); }
  get evadedId() { return this.evaded?.id ?? -1; }
  get dodgeX() { return this.stepX; }
  get dodgeZ() { return this.stepZ; }

  private clearEvade() {
    this.evadeWindow = 0;
    this.evaded = undefined;
  }

  reset(x: number, z: number, yaw: number) {
    this.execution=undefined;
    this.slashIndex=0;
    this.x = x; this.z = z; this.yaw = yaw;
    this.hp = this.stamina = 100;
    this.vx = this.vz = this.pushedX = this.pushedZ = 0;
    this.rest = this.riposte = this.parry = this.parryCooldown = this.evadeCooldown = 0;
    this.clearEvade();
    this.stepX = this.stepZ = this.returnStep = this.returnYaw = 0;
    this.queued = undefined;
    this.impact = null;
    this.bashSpace = Infinity;
    this.holding = false;
    this.struck.clear();
    this.passed.clear();
    this.strike = 'slash';
    this.side = 1;
    this.setPhase('idle');
  }

  private setPhase(phase: MeleePhase, seconds = 1) {
    this.phase = phase;
    this.progress = 0;
    this.span = seconds;
    if (phase !== 'guard') this.parry = 0;
    if (phase === 'stagger' || phase === 'down' || phase === 'dodge') this.clearEvade();
    if (phase !== 'windup' && phase !== 'release' && phase !== 'recover') {
      this.bashing = false;
      this.combo = 0;
      this.counter = false;
      this.evadeCounter = false;
    }
  }

  private spend(cost: number) {
    this.stamina = Math.max(0, this.stamina - cost);
    this.rest = .5;
  }

  private emit(events: MeleeEvent[], kind: MeleeEvent['kind'], target?: Fighter, damage = 0) {
    const x = target ? target.x * .8 + this.x * .2 : this.x;
    const z = target ? target.z * .8 + this.z * .2 : this.z;
    events.push({ kind, source:this.id, target:target?.id ?? -1, damage, x, z });
  }

  // Earliest fraction of recovery that can flow into the next windup.
  // The maul can carry a landed blow through faster than a miss.
  private link(strike: Strike, side?: -1 | 1) {
    switch (this.weapon) {
      case 'longsword': return strike !== this.strike ? .37 : .46;
      case 'sabre': return strike === 'slash' && this.strike === 'slash' && side !== this.side ? .32 : .44;
      case 'axe': return this.strike === 'slash' && strike === 'overhead' ? .36 : .48;
      case 'maul': return this.struck.size ? .44 : .55;
    }
  }

  private attack(strike: Strike, side?: -1 | 1, bash = false) {
    const chain = this.phase === 'recover';
    const returning = bash ? undefined : this.evaded;
    const counter = !bash && (this.riposte > 0 || !!returning);
    const cost = bash ? SHIELD_BASH.cost : counter ? 0 : this.stats.cost + moves[strike].cost;
    if (this.stamina < cost) return false;
    this.spend(cost);
    this.bashing = bash;
    if(bash)this.bashSpace = Infinity;
    this.evadeCounter = !!returning;
    this.counter = counter;
    this.combo = chain ? this.combo + 1 : 1;
    if(!bash&&!counter&&strike==='slash')this.slashIndex++;
    this.strike = strike;
    this.side = side ?? (chain && this.side === 1 ? -1 : 1);
    this.riposte = 0;
    this.queued = undefined;
    this.struck.clear();
    this.passed.clear();
    if (returning) {
      // Commit to where the opponent was at the button press. No tracking
      // across the arena, instant about-face, or bonus to actual reach.
      const dx = returning.x - this.x, dz = returning.z - this.z;
      this.returnYaw = this.yaw + clamp(angleDiff(this.yaw, yawTo(dx,dz)), -1.45, 1.45);
      this.returnStep = clamp(Math.hypot(dx,dz) - this.reach + .42, 0, 1.84);
    }
    this.clearEvade();
    const speed = this.counter ? .56 : chain ? .78 : 1;
    const tell = this.stats.windup * moves[strike].windup * speed;
    this.setPhase('windup', bash ? SHIELD_BASH.windup : returning ? Math.max(.2, tell) : tell);
    return true;
  }

  private act(i: MeleeInput, events: MeleeEvent[]) {
    // A new defensive press supersedes a queued follow-up. A held guard
    // still permits a deliberate attack, including a riposte.
    if (i.guard && !this.holding) this.queued = undefined;
    this.holding = !!i.guard;
    if (i.feint && this.phase === 'windup') {
      this.queued = undefined;
      this.setPhase('feint', .18);
      this.emit(events, 'feint');
    }
    if (i.dodge && this.evadeCooldown <= .14) {
      // Remember tap direction even if the key lifts before recovery ends.
      const right = i.right ?? 0, forward = i.forward || (right ? 0 : -1);
      const c = Math.cos(this.yaw), s = Math.sin(this.yaw), len = Math.hypot(right, forward);
      this.stepX = (right*c - forward*s) / len;
      this.stepZ = (-right*s - forward*c) / len;
      this.queued = { move:'dodge', ttl:.15 };
    } else if (i.bash && this.shield !== 'none' && (this.phase === 'guard' || (this.phase === 'idle' && i.guard))) {
      this.queued = undefined;
      if (this.attack('thrust', -1, true)) return;
    } else if (i.attack) {
      // One slot, latest press wins. A press during contact survives the
      // remaining release and the mandatory recovery, even for the maul.
      const impact = this.phase === 'release' && this.progress >= .32;
      const chain = this.combo < 3 && (impact || this.phase === 'recover');
      const wait = chain ? (impact ? this.remaining : -this.progress * this.stats.recovery) +
        this.stats.recovery * this.link(i.attack, i.side) : 0;
      const plant = this.phase === 'dodge' && this.evaded ? this.remaining : 0;
      this.queued = { move:i.attack, side:i.side, ttl:Math.max(.19, wait + .04, plant) };
    }
    const q = this.queued;
    if (q && q.move !== 'dodge' && this.phase === 'recover' && this.combo < 3) {
      // A queued press can precede a connecting blow.
      if (this.progress >= this.link(q.move, q.side) && this.attack(q.move, q.side)) return;
    }
    if (this.phase === 'dodge' && this.evaded && this.progress >= RETURN_PLANT && q && q.move !== 'dodge') {
      this.attack(q.move, q.side);
      return;
    }
    const dodge = q?.move === 'dodge' && !this.evadeCooldown && this.stamina >= DODGE_COST;
    const cancel = dodge && this.phase === 'recover' && this.remaining <= .10;
    if (this.phase !== 'idle' && this.phase !== 'guard' && !cancel) return;
    if (dodge) {
      this.evadeCooldown = .95;
      this.queued = undefined;
      this.riposte = 0;
      this.spend(DODGE_COST);
      this.setPhase('dodge', DODGE);
      this.emit(events, 'dodge');
    } else if (q && q.move !== 'dodge' && this.attack(q.move, q.side)) {
      return;
    } else if (i.guard && this.phase !== 'guard' && this.stamina > 0) {
      this.setPhase('guard', .18);
      if (!this.parryCooldown) {
        this.parry = SHIELDS[this.shield].parry;
        this.parryCooldown = .63;
      }
    } else if (!i.guard && this.phase === 'guard') {
      this.setPhase('idle');
    }
  }

  advance(dt: number, i: MeleeInput, events: MeleeEvent[]) {
    if (this.impact) this.impact.age += dt;
    this.progress = Math.min(1, this.progress + dt / this.span);
    if (!this.hp) return;
    this.rest = Math.max(0, this.rest - dt);
    this.evadeCooldown = Math.max(0, this.evadeCooldown - dt);
    if (this.evaded && (!this.evaded.hp || (this.evadeWindow -= dt) <= 0)) this.clearEvade();
    this.riposte = Math.max(0, this.riposte - dt);
    this.parry = Math.max(0, this.parry - dt);
    this.parryCooldown = Math.max(0, this.parryCooldown - dt);
    if (this.queued && (this.queued.ttl -= dt) <= 0) this.queued = undefined;
    if (this.progress >= 1) {
      if (this.phase === 'windup') {
        this.setPhase('release', this.bashing ? SHIELD_BASH.release : this.stats.release);
        this.emit(events, 'swing');
      } else if (this.phase === 'release') {
        this.setPhase('recover', this.stats.recovery);
      } else if (this.phase !== 'idle' && this.phase !== 'guard') this.setPhase('idle');
    }
    if (this.phase === 'idle' && !this.rest) this.stamina = Math.min(100, this.stamina + 23 * dt);
    if (this.phase === 'guard') this.spend(SHIELDS[this.shield].drain * dt);

    // A committed release can bend a little, but never snap to an opponent behind us.
    const limit = footwork[this.weapon].turn;
    const returning = this.evadeCounter && this.phase === 'windup';
    const turn = dt * (returning ? 8 : this.phase === 'release' ? limit : this.phase === 'windup' ?
      lerp(4.8, limit, smoothstep(.6, 1, this.progress)) : 12);
    this.yaw += clamp(angleDiff(this.yaw, returning ? this.returnYaw : i.yaw ?? this.yaw), -turn, turn);
    this.act(i, events);
    this.move(dt, i);
  }

  /** Finish an existing animation without consuming queued actions or moving. */
  settle(dt: number) {
    this.clearEvade();
    if (this.impact) this.impact.age += dt;
    this.vx = this.vz = 0;
    if (this.phase === 'idle') return;
    this.progress = Math.min(1, this.progress + dt / this.span);
    if (this.phase === 'down' || this.progress < 1) return;
    if (this.phase === 'release') this.setPhase('recover', this.stats.recovery);
    else this.setPhase('idle');
  }

  private move(dt: number, i: MeleeInput) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    if (this.phase === 'dodge') {
      const speed = Math.sin(Math.PI * this.progress) * 8;
      this.vx = this.stepX * speed;
      this.vz = this.stepZ * speed;
    } else {
      const r = i.right ?? 0, f = i.forward ?? 0;
      const style = footwork[this.weapon], p = this.progress;
      const pace = this.phase === 'idle' ? 4.8 : this.phase === 'stagger' ? .4 :
        this.phase === 'windup' ? lerp(3.4, style.pace, smoothstep(.08, .92, p)) :
        this.phase === 'release' ? style.pace :
        this.phase === 'recover' ? lerp(style.pace, 4.8, smoothstep(.08, 1, p)) :
        this.phase === 'guard' ? SHIELDS[this.shield].pace : 3;
      const k = pace / Math.max(1, Math.hypot(f, r));
      const drive = this.bashing ? 1.7 : style.drive[this.strike];
      const lunge = this.phase === 'release' ? drive * Math.sin(p * Math.PI) *
        (1 + style.delay * (2*p - 1)) * clamp(1 + f, 0, 1) : 0;
      // Push from the catch, then decelerate into the ordinary release.
      // This velocity goes through the same collision pass as walking.
      const returning = this.evadeCounter && this.phase === 'windup';
      const step = returning ? Math.min(9.5, this.returnStep * 1.18 / this.span) *
        smoothstep(0, .15, p) * (1 - smoothstep(.81, 1, p)) : 0;
      const forward = returning ? lerp(f*k, step, clamp(this.returnStep / .4, 0, 1)) : f*k+lunge;
      this.vx = damp(this.vx, r*k*c - forward*s, returning ? 30 : 18, dt);
      this.vz = damp(this.vz, -r*k*s - forward*c, returning ? 30 : 18, dt);
    }
    this.x += (this.vx + this.pushedX) * dt;
    this.z += (this.vz + this.pushedZ) * dt;
    this.pushedX *= Math.exp(-10*dt);
    this.pushedZ *= Math.exp(-10*dt);
  }

  private stagger(duration: number) {
    this.setPhase('stagger', duration);
    this.queued = undefined;
    this.riposte = 0;
  }

  /** Sample the animated arc as it passes each target, once per release. */
  private touches(other: Fighter, distance: number) {
    const bearing = angleDiff(this.yaw, yawTo(other.x - this.x, other.z - this.z));
    const p = this.progress;
    if (this.bashing) {
      const offset = Math.abs(p - .5);
      return offset <= .16 && distance <= this.reach - offset && Math.abs(bearing) <= .63;
    }
    if (this.strike === 'slash') {
      const sweep = slashArc(this.side, p);
      return Math.abs(bearing - sweep) <= Math.atan2(.34, distance) + .07;
    }
    const thrust = this.strike === 'thrust';
    // The head is still above the guard early in the descending arc.
    // Wait until it reaches shoulder height before a block can stop it.
    if (!thrust && p < .425) return false;
    const extension = Math.abs(p - (thrust ? .55 : .52));
    return extension <= .21 && distance <= this.reach - extension * 1.6 &&
      Math.abs(bearing) <= Math.atan2(.36, distance) + (thrust ? .12 : .24);
  }

  contacts(fighters: readonly Fighter[], events: MeleeEvent[]) {
    if (this.phase !== 'release') return;
    if (this.bashing) {
      const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
      for (const other of fighters) {
        if (!other.hp || other.execution || other.team === this.team) continue;
        const dx = other.x - this.x, dz = other.z - this.z;
        const forward = -dx*s - dz*c;
        if (forward > 0 && Math.abs(dx*c - dz*s) < .51)
          this.bashSpace = Math.min(this.bashSpace, forward);
      }
    }
    const limit = this.strike === 'slash' ? 2 : 1;
    if (this.struck.size >= limit) return;
    let target: Fighter | undefined, nearest = this.reach;
    for (const other of fighters) {
      if (!other.hp || other.execution || other.team === this.team || this.struck.has(other) || this.passed.has(other)) continue;
      const distance = Math.hypot(other.x - this.x, other.z - this.z);
      if (distance <= nearest && this.touches(other, distance)) {
        nearest = distance;
        target = other;
      }
    }
    if (target) this.contact(target, events);
  }

  private react(other: Fighter, kind: MeleeImpact['kind'], strength: number) {
    const dx = other.x - this.x, dz = other.z - this.z;
    const d = Math.hypot(dx, dz), c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    const { strike, side } = kind === 'recoil' ? this : other;
    this.impact = {
      kind, strike, side, strength, age:0,
      right:d ? (dx*c - dz*s) / d : 0,
      forward:d ? (-dx*s - dz*c) / d : 1,
    };
  }

  private contact(target: Fighter, events: MeleeEvent[]) {
    if (target.phase === 'dodge' && target.progress * DODGE <= EVADE_TIME && !target.evaded) {
      this.passed.add(target);
      target.evaded = this;
      target.evadeWindow = RETURN_WINDOW;
      if (target.queued) target.queued.ttl = Math.max(target.queued.ttl, target.remaining);
      this.emit(events, 'evade', target);
      return;
    }
    const move = moves[this.strike];
    const guard = SHIELDS[target.shield];
    const power = this.rifle ? 34 : this.bashing ? SHIELD_BASH.damage : this.stats.damage * move.damage;
    const strength = this.bashing ? .85 : clamp(power / 44, .35, 1);
    const dx = target.x - this.x, dz = target.z - this.z;
    const guarding = (!this.rifle || target.shield !== 'none') && target.phase === 'guard' &&
      Math.abs(angleDiff(target.yaw, yawTo(-dx,-dz))) <= guard.arc;
    if (guarding && target.parry && !this.rifle) {
      target.clearEvade();
      target.react(this, 'parry', .45);
      this.react(target, 'recoil', 1);
      target.riposte = .5;
      target.stamina = Math.min(100, target.stamina + 16);
      this.stagger(.52);
      this.emit(events, 'parry', target);
      return;
    }
    if (guarding) {
      const pressure = this.rifle ? 21 : this.bashing ? SHIELD_BASH.pressure : this.stats.pressure * move.pressure;
      target.spend(pressure * guard.pressure);
      if (target.stamina > 0) {
        target.react(this, 'block', strength * .75);
        if(this.rifle){this.emit(events,'block',target);return;}
        this.react(target, 'recoil', strength * .6);
        this.setPhase('recover', this.stats.recovery);
        this.emit(events, 'block', target);
        return;
      }
    }
    this.struck.add(target);
    target.react(this, guarding ? 'break' : this.bashing ? 'bash' : 'hit', guarding ? 1 : strength);
    const damage = Math.min(target.hp, Math.round(power * (guarding ? .35 : 1)));
    if(this.protector&&target.protector&&!this.rifle&&damage===target.hp){
      this.emit(events,guarding?'break':'hit',target,damage-1);
      target.hp=1;
      this.finishWith(target);
      return;
    }
    target.hp -= damage;
    this.emit(events, guarding ? 'break' : 'hit', target, damage);
    if (!target.hp) {
      this.kos++;
      target.vx = target.vz = target.riposte = 0;
      target.setPhase('down', .75);
      this.emit(events, 'ko', target);
      return;
    }
    // Trades during release are allowed. Earlier hits interrupt a windup.
    if (target.phase !== 'release') target.stagger(guarding ? .74 : this.bashing ? .39 : .24);
    const shove = (this.bashing ? 6 : guarding ? 4 : damage * .085) / Math.max(.1, Math.hypot(dx, dz));
    target.pushedX = dx * shove;
    target.pushedZ = dz * shove;
  }
}
