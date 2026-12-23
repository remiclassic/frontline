import { angleDiff, clamp, lerp, mulberry32, yawTo } from '../core/math';
import { Fighter, type MeleeEvent, type MeleeInput, type MeleeWeapon, type Shield } from './Melee';

const STEP = 1 / 120, READY = 3, ROUND = 75, BREAK = 4;
const lanes = [0, -3.3, 3.3, -6.6, 6.6];
const arms: MeleeWeapon[] = ['longsword', 'axe', 'sabre', 'longsword', 'maul'];
const distance = (a: Fighter, b: Fighter) => Math.hypot(b.x - a.x, b.z - a.z);

type Sample = Pick<Fighter, 'x'|'z'|'yaw'|'progress'|'phase'>;
function capture(o: Sample, f: Fighter) {
  o.x=f.x; o.z=f.z; o.yaw=f.yaw; o.progress=f.progress; o.phase=f.phase;
}

/** A bot samples the visible state on a reaction clock. Its choices enter
 * exactly the same action queue and stamina rules as a player's presses. */
class Rival {
  target?: Fighter;
  private think = 0;
  private footwork = 0;
  private strafe = 0;
  private hold = 0;
  private attackDelay = 0;
  private opening = true;
  private readonly input: MeleeInput = {};
  private readonly aggression: number;
  constructor(private readonly random: () => number, private readonly player: Fighter | null) {
    this.aggression = .3 + random() * .4;
  }

  private choose(me: Fighter, all: Fighter[], bots: Rival[]) {
    let best = Infinity, chosen: Fighter | undefined;
    for (const foe of all) {
      if (foe.team === me.team || !foe.hp || foe.execution) continue;
      const d = distance(me, foe);
      // Prefer a free opponent without abandoning a nearby threat.
      let score = d - (foe === this.target ? .85 : 0);
      for (const ally of all) {
        if (ally !== me && ally.team === me.team && ally.hp && bots[ally.id].target === foe) score += d < 2.3 ? .6 : 2.8;
      }
      if (score < best) { best = score; chosen = foe; }
    }
    return chosen;
  }

  plan(dt: number, me: Fighter, all: Fighter[], bots: Rival[]): MeleeInput {
    const i = this.input, random = this.random;
    i.dodge = i.feint = i.bash = false;
    i.attack = undefined;
    this.hold -= dt;
    this.footwork -= dt;
    this.attackDelay -= dt;
    this.think -= dt;
    if (this.think > 0 && this.target?.hp && !this.target.execution) return i;
    this.think = .12 + random() * .13;
    this.target = this.choose(me, all, bots);
    const foe = this.target;
    if (!foe) return {};
    if (this.footwork <= 0) {
      this.strafe = (random() < .5 ? -1 : 1) * (.19 + random() * .45);
      this.footwork = .6 + random() * 1.25;
    }
    const d = distance(me, foe);
    const facing = yawTo(foe.x - me.x, foe.z - me.z);
    const tired = me.stamina < me.stats.cost + 5;
    const space = tired ? 2.9 : me.stats.reach - .34;
    const circling = d < space + .8;
    i.yaw = facing;
    i.forward = clamp((d - space) * .87, -.66, .72 + this.aggression * .28);
    i.right = circling ? this.strafe : 0;
    if (me.phase === 'windup' || me.phase === 'release') i.right *= .36;
    // Ease away from occupied lanes. Actors sharing a mark can attack from
    // different bearings instead of all pushing along the same line.
    for (const ally of all) {
      if (ally === me || ally.team !== me.team || !ally.hp) continue;
      const gap = distance(me, ally);
      if (gap > 1.65) continue;
      const offset = (me.x - ally.x)*Math.cos(facing) - (me.z - ally.z)*Math.sin(facing);
      i.right += (offset >= 0 ? 1 : -1) * (1.65 - gap) * .83;
    }

    // Give a human a beat to read the opening approach. Later exchanges
    // still punish an exposed windup or reward an immediate riposte.
    if (this.opening && d < 3.4) {
      this.opening = false;
      if (foe === this.player) this.attackDelay = .65 + random() * .48;
    }
    i.guard = this.hold > 0;
    if (me.phase === 'windup' && me.progress < .65 && foe.phase === 'guard' && random() < .24) {
      i.feint = true;
      this.attackDelay = .22;
    }
    if (me.phase !== 'idle' && me.phase !== 'guard' && me.phase !== 'recover') return i;
    if (Math.abs(angleDiff(me.yaw, facing)) > .75) return i;
    const threat = d < foe.reach + .54 && (foe.phase === 'windup' || foe.phase === 'release');
    if (!me.riposte && threat && !i.guard && me.phase !== 'recover' && random() < .81 - .38 * this.aggression) {
      if (!me.evadeCooldown && me.stamina >= 35 && random() < .28) {
        i.dodge = true;
        i.forward = -.65;
        i.right = Math.sign(this.strafe);
      } else {
        this.hold = .39 + random() * .32;
        i.guard = true;
      }
      return i;
    }
    // Break a close standoff with the same guarded input as the player.
    if (me.shield !== 'none' && me.phase === 'guard' && !me.riposte && !threat &&
        d < 1.4 && me.stamina >= 30 && this.attackDelay <= 0 && random() < .55) {
      i.guard = i.bash = true;
      this.hold = 0;
      this.attackDelay = .84;
      return i;
    }
    const attack = !i.guard && !tired && this.attackDelay <= 0 &&
      (me.phase !== 'recover' || (me.progress > .36 && random() < this.aggression * .47));
    if ((me.riposte || attack) && d < me.stats.reach + .25) {
      // Give the first two challengers a clear lane. A third rival waits
      // outside the exchange instead of hiding a windup inside a teammate.
      if (!me.riposte && this.player && foe === this.player) {
        let committed=0;
        for (const ally of all) if (ally!==me && ally.team===me.team && ally.hp &&
          bots[ally.id].target===foe && (ally.phase==='windup'||ally.phase==='release')) committed++;
        if (committed>=2) {
          i.forward=-.35;
          i.guard=true;
          this.hold=.21;
          return i;
        }
      }
      const roll = random();
      i.attack = d > me.stats.reach || roll < .22 ? 'thrust' :
        roll > .74 || foe.phase === 'guard' ? 'overhead' : 'slash';
      i.side = me.phase === 'recover' ? undefined : random() < .5 ? -1 : 1;
      this.hold = 0;
      this.attackDelay = .76 + random() * 1.25 - this.aggression * .4;
      if (foe === this.player) this.attackDelay += .45;
    }
    return i;
  }
}

/** A repeatable partner, using the regular fighter clock, range and hit
 * tests. Leave a beat after each stroke to see what happened and reset. */
class Trainer {
  private next=0;
  private wait=1.2;
  private readonly input:MeleeInput={};
  plan(me:Fighter,player:Fighter){
    const i=this.input,d=distance(me,player);
    const yaw=yawTo(player.x-me.x,player.z-me.z);
    i.yaw=yaw;
    i.attack=undefined;
    i.forward=0;
    if(me.phase==='stagger')this.wait=Math.max(.91,this.wait);
    this.wait-=STEP;
    if(me.phase==='idle'){
      i.forward=clamp((d-1.51)*1.3,-.31,.72);
      if(this.wait<=0 && d<1.77 && Math.abs(angleDiff(me.yaw,yaw))<.21 && me.stamina>=23){
        const beat=this.next++%4;
        i.attack=beat===1?'overhead':beat===3?'thrust':'slash';
        i.side=beat<2?1:-1;
        this.wait=2.24;
        i.forward=0;
      }
    }
    return i;
  }
}

function separate(fighters: Fighter[]) {
  for (const a of fighters) {
    if (!a.hp || a.execution) continue;
    for (let j = a.id + 1; j < fighters.length; j++) {
      const b = fighters[j];
      if (!b.hp || b.execution) continue;
      const d = distance(a, b);
      if (d >= .91) continue;
      const shift = (.91 - d) * .5;
      const x = d ? (a.x - b.x) * shift / d : shift;
      const z = d ? (a.z - b.z) * shift / d : 0;
      a.x += x; a.z += z;
      b.x -= x; b.z -= z;
    }
    // Give a moving pair space without displacing their synchronized roots.
    for(const other of fighters){
      if(!other.execution||!other.hp)continue;
      const gap=distance(a,other);
      if(gap>=1.36)continue;
      const shift=Math.min(.065,1.36-gap);
      a.x+=gap?(a.x-other.x)*shift/gap:shift;
      a.z+=gap?(a.z-other.z)*shift/gap:0;
    }
    a.x = clamp(a.x, -10, 10);
    a.z = clamp(a.z, -8, 8);
  }
}

/** First to two. Null loadout puts all ten fighters under AI control. */
export class Lists {
  readonly fighters: Fighter[] = [];
  readonly player: Fighter | null;
  readonly poses: Sample[];
  private readonly previous: Sample[];
  readonly score: [number, number] = [0, 0];
  round = 1;
  phase: 'ready' | 'fight' | 'break' | 'over' = 'ready';
  winner: 0 | 1 | null = null;
  time = READY;
  private readonly random: () => number;
  private bots: Rival[] = [];
  private clock = 0;
  private first = 0;
  private pressed?: MeleeInput;
  readonly practice:boolean;
  private trainer?:Trainer;
  evades=0;
  parries=0;
  blocks=0;

  constructor(weapon: MeleeWeapon | null, seed = Math.random() * 0xffffffff, shield: Shield = 'none', practice=false, readonly rifleDrill=false) {
    this.practice=rifleDrill || (practice && weapon!==null);
    if(rifleDrill){
      weapon='sabre';
      shield='kite';
    }
    this.random = mulberry32(seed);
    for (const team of [0, 1] as const) {
      const roster = arms.slice();
      if(!weapon)roster[0]='sabre';
      for (let i = 0; i < lanes.length; i++) {
        const index = i ? Math.floor(this.random() * roster.length) : 0;
        const [arm] = roster.splice(index, 1);
        const hero = !team && !i && weapon;
        const offhand = hero ? shield : arm === 'sabre' ? team ? 'kite' : 'buckler' : 'none';
        const fighter=new Fighter(this.fighters.length, team, hero || arm, offhand);
        fighter.protector=hero?'player':'bot';
        this.fighters.push(fighter);
      }
    }
    this.player = weapon ? this.fighters[0] : null;
    const sample = () => this.fighters.map(({x,z,yaw,progress,phase})=>({x,z,yaw,progress,phase}));
    this.previous = sample();
    this.poses = sample();
    this.ready();
  }

  private ready() {
    this.phase = 'ready';
    this.time = this.practice ? 1.5 : READY;
    if(this.practice&&!this.rifleDrill)this.trainer=new Trainer();
    this.winner = null;
    this.bots = this.fighters.map(f => {
      f.reset(lanes[f.id % 5], (f.team ? -1 : 1)*(this.rifleDrill ? 4.5 : this.practice ? 2.05 : 5.8), f.team ? Math.PI : 0);
      if(this.rifleDrill && f.id===5)f.rifle={next:1.25,rounds:3,flash:0};
      if(this.practice && f.id%5!==0)f.hp=0;
      capture(this.previous[f.id],f);
      capture(this.poses[f.id],f);
      return new Rival(this.random, this.player);
    });
  }

  alive(team: 0 | 1) {
    let n = 0;
    for (const f of this.fighters) if (f.team === team && f.hp) n++;
    return n;
  }

  private finish(blue: number, red: number) {
    // On time, count survivors first and remaining health second. A perfect
    // tie replays the round without awarding either side a point.
    let margin = blue - red;
    if (!margin) for (const f of this.fighters) margin += f.team ? -f.hp : f.hp;
    this.winner = margin > 0 ? 0 : margin < 0 ? 1 : null;
    if(this.practice){
      this.phase='break';
      this.time=1.72;
      return;
    }
    const over = this.winner !== null && ++this.score[this.winner] === 2;
    this.phase = over ? 'over' : 'break';
    this.time = over ? 0 : BREAK;
  }

  private tick(input: MeleeInput, events: MeleeEvent[]) {
    if(!this.practice || this.phase!=='fight')this.time = Math.max(0, this.time - STEP);
    if (this.phase === 'ready') {
      if (this.player && input.yaw !== undefined) this.player.yaw = input.yaw;
      if (this.time < 1e-8) { this.phase = 'fight'; this.time = ROUND; }
      return;
    }
    const all = this.fighters;
    if (this.phase !== 'fight') {
      // Let the last release and fall settle after the bell, without damage.
      for (const f of all) f.settle(STEP);
      if (this.phase === 'break' && this.time < 1e-8) {
        if (this.winner !== null) this.round++;
        this.ready();
      }
      return;
    }
    const firstEvent=events.length;
    for (const f of all) {
      if(this.practice && f.id%5!==0)continue;
      if(f.execution){
        if(f.hp)f.advanceExecution(STEP,events);
        continue;
      }
      const action = f === this.player ? input : f.rifle ? {
        yaw:yawTo(this.player!.x-f.x,this.player!.z-f.z),
        forward:distance(f,this.player!)<4 && f.rifle.rounds ? -.19 : 0,
      } : this.trainer ? this.trainer.plan(f,this.player!) :
        f.hp ? this.bots[f.id].plan(STEP, f, all, this.bots) : {};
      f.advance(STEP, action, events);
    }
    separate(all);
    if(this.rifleDrill)all[5].tickRifle(STEP,this.player!,events);
    // Rotate priority for truly simultaneous contacts.
    for (let n = 0; n < all.length; n++) all[(this.first + n) % all.length].contacts(all, events);
    for(let k=firstEvent;k<events.length;k++){
      const e=events[k];
      if(e.target!==this.player?.id)continue;
      if(e.kind==='evade')this.evades++;
      if(e.kind==='parry')this.parries++;
      if(e.kind==='block')this.blocks++;
    }
    this.first = (this.first + 1) % all.length;
    const blue = this.alive(0), red = this.alive(1);
    if (!blue || !red || (this.time < 1e-8&&!all.some(f=>f.execution&&f.hp))) this.finish(blue, red);
  }

  step(dt: number, input: MeleeInput = {}): MeleeEvent[] {
    const events: MeleeEvent[] = [];
    if (!Number.isFinite(dt) || dt <= 0) return events;
    this.clock += dt;
    // Preserve press edges across frames faster than the fixed simulation.
    if(this.player?.execution)input={};
    if (input.attack || input.feint || input.dodge || input.bash) {
      this.pressed ??= {};
      if (input.attack) { this.pressed.attack = input.attack; this.pressed.side = input.side; }
      if (input.feint) this.pressed.feint = true;
      if (input.dodge) this.pressed.dodge = true;
      if (input.bash) {
        this.pressed.bash = true;
        this.pressed.guard = input.guard;
      }
    }
    const held = { guard:input.guard, yaw:input.yaw, right:input.right, forward:input.forward };
    while (this.clock + 1e-10 >= STEP) {
      this.clock -= STEP;
      if (this.clock + 1e-10 < STEP) for (const f of this.fighters) capture(this.previous[f.id],f);
      this.tick(this.pressed ? { ...held, ...this.pressed } : held, events);
      this.pressed = undefined;
    }
    // Present one continuous path between the last two resolved ticks.
    // At 144 Hz some frames have no tick at all. Sampling the raw position
    // would repeatedly brake the feet and pitch the shoulders forward.
    const u = Math.max(0,this.clock/STEP);
    for (const f of this.fighters) {
      const a=this.previous[f.id], p=this.poses[f.id];
      p.x=lerp(a.x,f.x,u);
      p.z=lerp(a.z,f.z,u);
      p.yaw=a.yaw+angleDiff(a.yaw,f.yaw)*u;
      p.phase=f.phase;
      p.progress=a.phase===f.phase ? lerp(a.progress,f.progress,u) : f.progress;
    }
    return events;
  }
}
