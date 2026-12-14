import type { Match, Objective } from './Match';

/** Per-run rules for the guided assault. The shared Breakthrough rules still
 * own the seven captures, route works, reinforcements and ticket economy. */
export class SanctuaryAssault {
  private nextRally = Infinity;
  private blockadeUntil = 0;
  private elapsed = 0;
  /** Once the route is open, the first rally establishes a forward post on
   * the far bank or the upper terrace, out of the capture ring. */
  post?: {x:number; z:number};
  readonly hold = 25;
  holding = false;

  constructor(private m: Match) {
    m.ev.on('dead', ({target}) => {
      if (target.team === 0) target.respawnT = Math.min(target.respawnT, 5);
      else if (!this.holding) target.respawnT = Math.max(target.respawnT, this.blockadeUntil - m.time);
    });
  }

  inside(o: Objective) {
    const p = this.m.player;
    return p.state === 'alive' && Math.hypot(p.pos.x-o.def.x, p.pos.z-o.def.z) < o.def.r;
  }

  get complete() { return this.elapsed >= this.hold; }
  get holdProgress() { return Math.min(1,this.elapsed/this.hold); }

  capture(o: Objective) {
    const m = this.m;
    this.nextRally = m.time + 65;
    this.blockadeUntil = 0;
    this.post = undefined;
    // A new supply line refuels the escort for the next crossing.
    m.colossus!.units[0].power = 100;
    if (o.def.id !== 'G') return;
    this.holding = true;
    // The last reserve wave runs in from beyond the sanctuary.
    for (const s of m.teams[1]) {
      if (s.state === 'dead' && Number.isFinite(s.respawnT)) s.respawnT = Math.min(s.respawnT, 1);
    }
    m.notice('Counterattack! Stay inside G for 25 seconds');
  }

  tick(o: Objective, dt: number) {
    const m = this.m;
    const u = m.colossus!.units[0];
    if (this.holding) {
      if (this.inside(o)) this.elapsed += dt;
      if (this.complete) u.pulseAt = m.time;
      return;
    }
    // A prolonged stalemate opens a window for a coordinated push. A rally
    // never grants ownership or skips the bridge, lift or breach operation.
    if (m.time < this.nextRally || !m.colossus!.ready(0, o.idx)) return;
    this.nextRally = m.time + 60;
    if (o.def.id === 'C') this.post = {x:-160, z:36};
    if (o.def.id === 'E') this.post = {x:230, z:35};
    this.blockadeUntil = m.time + 30;
    u.pulseAt = m.time;
    u.power = Math.max(65, u.power);
    u.shieldUntil = Math.max(u.shieldUntil, m.time + 24);
    const boosted = this.inside(o);
    for (const s of m.teams[1]) {
      if (s.state === 'dead') s.respawnT = Math.max(s.respawnT, 30);
      else if (s.state === 'alive' && Math.hypot(s.pos.x-o.def.x, s.pos.z-o.def.z) < 55) {
        s.spottedT = m.time;
        m.suppressSoldier(s, .85);
        m.damage(s, boosted ? 100 : 60, null, false, false, 'Colossus ward pulse');
      }
    }
    m.notice(boosted ? 'Ward amplified · Hold ' + o.def.id : 'Ward pulse · Push into ' + o.def.id, true);
  }

  get wardCountdown() {
    const seconds = Math.ceil(this.nextRally - this.m.time);
    return seconds > 0 && seconds <= 20 ? seconds : 0;
  }

  status(o: Objective) {
    if (this.holding) return (this.inside(o) ? 'Hold G' : 'Enter G') + ' · ' + Math.ceil(this.hold-this.elapsed) + 's left';
    if (o.idx === 0) {
      if (!this.inside(o)) return 'Enter the ring at A';
      return this.m.colossus!.units[0].active ? 'Hold A · Secure the encampment' : 'Hold A · Wake the Colossus';
    }
    if (this.m.colossus!.ready(0, o.idx)) {
      const left = this.wardCountdown;
      if (left)
        return (this.inside(o) ? 'Hold ' : 'Enter ') + o.def.id + ' · Boost ward pulse in ' + left + 's';
      return (this.inside(o) ? 'Hold ' : 'Take ') + o.def.id + ' · ' + o.def.name;
    }
    return ['','Follow the Colossus to B','C · Guard the bridge crew','D · Escort the Colossus through the city',
      'E · Ride the palm or take the freight road','F · Guard the Colossus at the gate','G · Advance to the sanctuary'][o.idx];
  }
}
