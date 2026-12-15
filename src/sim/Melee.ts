import { angleDiff, clamp, damp, lerp, smoothstep, yawTo } from '../core/math';

export type MeleeWeapon = 'longsword' | 'sabre' | 'axe' | 'maul';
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
  dodge?: boolean;
  feint?: boolean;
}
export interface MeleeEvent {
  kind: 'swing' | 'hit' | 'block' | 'parry' | 'break' | 'ko' | 'dodge' | 'feint';
  /** On contact source always attacks, target always receives or defends. */
  source: number;
  target: number;
  x: number;
  z: number;
  damage: number;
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
const PARRY = .21, DODGE = .35, DODGE_COST = 24;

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
  side: -1 | 1 = 1;
  progress = 0;
  combo = 0;
  counter = false;
  riposte = 0;
  evadeCooldown = 0;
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

  constructor(readonly id: number, readonly team: 0 | 1, readonly weapon: MeleeWeapon) {}
  get stats() { return MELEE_WEAPONS[this.weapon]; }
  get reach() { return this.stats.reach + moves[this.strike].reach; }
  get remaining() { return this.span * (1 - this.progress); }

  reset(x: number, z: number, yaw: number) {
    this.x = x; this.z = z; this.yaw = yaw;
    this.hp = this.stamina = 100;
    this.vx = this.vz = this.pushedX = this.pushedZ = 0;
    this.rest = this.riposte = this.parry = this.parryCooldown = this.evadeCooldown = 0;
    this.queued = undefined;
    this.holding = false;
    this.struck.clear();
    this.strike = 'slash';
    this.side = 1;
    this.setPhase('idle');
  }

  private setPhase(phase: MeleePhase, seconds = 1) {
    this.phase = phase;
    this.progress = 0;
    this.span = seconds;
    if (phase !== 'guard') this.parry = 0;
    if (phase !== 'windup' && phase !== 'release' && phase !== 'recover') {
      this.combo = 0;
      this.counter = false;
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

  private attack(strike: Strike, side?: -1 | 1) {
    const chain = this.phase === 'recover';
    const cost = this.riposte > 0 ? 0 : this.stats.cost + moves[strike].cost;
    if (this.stamina < cost) return false;
    this.spend(cost);
    this.counter = this.riposte > 0;
    this.combo = chain ? this.combo + 1 : 1;
    this.strike = strike;
    this.side = side ?? (chain && this.side === 1 ? -1 : 1);
    this.riposte = 0;
    this.queued = undefined;
    this.struck.clear();
    const speed = this.counter ? .56 : chain ? .78 : 1;
    this.setPhase('windup', this.stats.windup * moves[strike].windup * speed);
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
    } else if (i.attack) {
      // One slot, latest press wins. A press during contact survives the
      // remaining release and the mandatory recovery, even for the maul.
      const impact = this.phase === 'release' && this.progress >= .32;
      const chain = this.combo < 3 && (impact || this.phase === 'recover');
      const wait = chain ? (impact ? this.remaining : -this.progress * this.stats.recovery) +
        this.stats.recovery * this.link(i.attack, i.side) : 0;
      this.queued = { move:i.attack, side:i.side, ttl:Math.max(.19, wait + .04) };
    }
    const q = this.queued;
    if (q && q.move !== 'dodge' && this.phase === 'recover' && this.combo < 3) {
      // A queued press can precede a connecting blow.
      if (this.progress >= this.link(q.move, q.side) && this.attack(q.move, q.side)) return;
    }
    if (this.phase !== 'idle' && this.phase !== 'guard') return;
    if (q?.move === 'dodge' && !this.evadeCooldown && this.stamina >= DODGE_COST) {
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
        this.parry = PARRY;
        this.parryCooldown = .63;
      }
    } else if (!i.guard && this.phase === 'guard') {
      this.setPhase('idle');
    }
  }

  advance(dt: number, i: MeleeInput, events: MeleeEvent[]) {
    this.progress = Math.min(1, this.progress + dt / this.span);
    if (!this.hp) return;
    this.rest = Math.max(0, this.rest - dt);
    this.evadeCooldown = Math.max(0, this.evadeCooldown - dt);
    this.riposte = Math.max(0, this.riposte - dt);
    this.parry = Math.max(0, this.parry - dt);
    this.parryCooldown = Math.max(0, this.parryCooldown - dt);
    if (this.queued && (this.queued.ttl -= dt) <= 0) this.queued = undefined;
    if (this.progress >= 1) {
      if (this.phase === 'windup') {
        this.setPhase('release', this.stats.release);
        this.emit(events, 'swing');
      } else if (this.phase === 'release') {
        this.setPhase('recover', this.stats.recovery);
      } else if (this.phase !== 'idle' && this.phase !== 'guard') this.setPhase('idle');
    }
    if (this.phase === 'idle' && !this.rest) this.stamina = Math.min(100, this.stamina + 23 * dt);
    if (this.phase === 'guard') this.spend(3 * dt);

    // A committed release can bend a little, but never snap to an opponent behind us.
    const limit = footwork[this.weapon].turn;
    const turn = dt * (this.phase === 'release' ? limit : this.phase === 'windup' ?
      lerp(4.8, limit, smoothstep(.6, 1, this.progress)) : 12);
    this.yaw += clamp(angleDiff(this.yaw, i.yaw ?? this.yaw), -turn, turn);
    this.act(i, events);
    this.move(dt, i);
  }

  /** Finish an existing animation without consuming queued actions or moving. */
  settle(dt: number) {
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
        this.phase === 'guard' ? 2.1 : 3;
      const k = pace / Math.max(1, Math.hypot(f, r));
      const lunge = this.phase === 'release' ? style.drive[this.strike] * Math.sin(p * Math.PI) *
        (1 + style.delay * (2*p - 1)) * clamp(1 + f, 0, 1) : 0;
      this.vx = damp(this.vx, r*k*c - (f*k+lunge)*s, 18, dt);
      this.vz = damp(this.vz, -r*k*s - (f*k+lunge)*c, 18, dt);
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
    if (this.strike === 'slash') {
      const sweep = slashArc(this.side, p);
      return Math.abs(bearing - sweep) <= Math.atan2(.34, distance) + .07;
    }
    const thrust = this.strike === 'thrust';
    const extension = Math.abs(p - (thrust ? .55 : .52));
    return extension <= .21 && distance <= this.reach - extension * 1.6 &&
      Math.abs(bearing) <= Math.atan2(.36, distance) + (thrust ? .12 : .24);
  }

  contacts(fighters: readonly Fighter[], events: MeleeEvent[]) {
    if (this.phase !== 'release') return;
    const limit = this.strike === 'slash' ? 2 : 1;
    if (this.struck.size >= limit) return;
    let target: Fighter | undefined, nearest = this.reach;
    for (const other of fighters) {
      if (!other.hp || other.team === this.team || this.struck.has(other)) continue;
      const distance = Math.hypot(other.x - this.x, other.z - this.z);
      if (distance <= nearest && this.touches(other, distance)) {
        nearest = distance;
        target = other;
      }
    }
    if (target) this.contact(target, events);
  }

  private contact(target: Fighter, events: MeleeEvent[]) {
    const move = moves[this.strike];
    const dx = target.x - this.x, dz = target.z - this.z;
    const guarding = target.phase === 'guard' &&
      Math.abs(angleDiff(target.yaw, yawTo(-dx,-dz))) <= 1.22;
    if (guarding && target.parry) {
      target.riposte = .5;
      target.stamina = Math.min(100, target.stamina + 16);
      this.stagger(.52);
      this.emit(events, 'parry', target);
      return;
    }
    if (guarding) {
      target.spend(this.stats.pressure * move.pressure);
      if (target.stamina > 0) {
        this.setPhase('recover', this.stats.recovery);
        this.emit(events, 'block', target);
        return;
      }
    }
    this.struck.add(target);
    const damage = Math.min(target.hp, Math.round(this.stats.damage * move.damage * (guarding ? .35 : 1)));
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
    if (target.phase !== 'release') target.stagger(guarding ? .74 : .24);
    const shove = (guarding ? 4 : damage * .085) / Math.max(.1, Math.hypot(dx, dz));
    target.pushedX = dx * shove;
    target.pushedZ = dz * shove;
  }
}
