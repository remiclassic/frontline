import type { Match, Objective } from './Match';
import { ReachChains } from './ReachChains';
import { ReachTurrets } from './ReachTurrets';

/** Per-run rules for the guided assault. The shared Breakthrough rules still
 * own the seven captures, route works, reinforcements and ticket economy. */
export class SanctuaryAssault {
  private nextRally = Infinity;
  private blockadeUntil = 0;
  private elapsed = 0;
  private reportAt = 1;
  private report = 'Nell · That wheel opens the spillway. Get it to the dam before the river reaches the rooftops.';
  /** The landing party earns C. A relief column can still reinforce E. */
  post?: {x:number; z:number};
  readonly hold = 25;
  holding = false;
  celebration = 0;
  readonly chains: ReachChains;
  readonly turrets: ReachTurrets;

  constructor(private m: Match) {
    this.chains = new ReachChains(m,m.colossus!.units[0]);
    this.turrets = new ReachTurrets(m,m.colossus!.units[0],this.chains);
    m.ev.on('dead', ({target}) => {
      if (target.team === 0) target.respawnT = Math.min(target.respawnT, 5);
      else if (!this.holding) target.respawnT = Math.max(target.respawnT, this.blockadeUntil - m.time);
    });
  }

  inside(o: Objective) {
    return this.m.teams[0].some(p=>p.isPlayer&&this.insideWith(o,p));
  }

  private insideWith(o:Objective,p:Match['player']){
    // Bringing down the sentry clears the opening pass for the column.
    // Troops still have to occupy A and the escort must finish activating.
    if (o.def.id==='A' && this.turrets.airTrips>0) return true;
    if (o.def.id==='A' && this.turrets.flight.active&&this.turrets.occupant===p)
      return p.state==='alive' && (this.turrets.station?.deck===true ||
        Math.hypot(p.pos.x-o.def.x,p.pos.z-o.def.z)<50);
    if (o.def.id==='A' && this.m.colossus!.platforms.riders.get(p)?.surface==='deck')
      return p.state==='alive';
    if (this.holding && o.def.id === 'G' && this.m.colossus!.platforms.riders.get(p)?.surface === 'deck')
      return p.state === 'alive' && this.parked;
    return p.state === 'alive' && Math.hypot(p.pos.x-o.def.x, p.pos.z-o.def.z) < o.def.r;
  }

  get parked() {
    const u = this.m.colossus!.units[0];
    return !u.trip && Math.hypot(u.pos.x-582,u.pos.z+15)<1;
  }
  get complete() { return this.elapsed >= this.hold; }
  get revealing() { return this.complete || this.chains.phase==='lost'; }
  get holdProgress() { return Math.min(1,this.elapsed/this.hold); }
  syncHold(progress:number){this.elapsed=progress*this.hold;}

  capture(o: Objective) {
    const m = this.m;
    this.chains.capture(o);
    this.nextRally = m.time + 65;
    this.blockadeUntil = 0;
    this.post = undefined;
    // A new supply line refuels the escort for the next crossing.
    m.colossus!.units[0].power = 100;
    const report = o.def.id==='C' ? 'Nell · Water’s over the towpath. We’re moving everyone uphill.' :
      o.def.id==='E' ? 'Rivet · I can see the dam. Get us through that gate!' :
      o.def.id==='F' ? 'Nell · The river’s at the windows. We’re counting on you.' : '';
    if (report) { this.reportAt=m.time+5; this.report=report; }
    if (o.def.id !== 'G') return;
    this.holding = true;
    this.report = '';
    m.colossus!.units[0].order=undefined;
    // The last reserve wave runs in from beyond the sanctuary.
    for (const s of m.teams[1]) {
      if (s.state === 'dead' && Number.isFinite(s.respawnT)) s.respawnT = Math.min(s.respawnT, 1);
    }
    m.notice('Defend the wheel · Stay on deck or inside G',true);
  }

  tick(o: Objective, dt: number) {
    const m = this.m;
    const u = m.colossus!.units[0];
    if (this.report && m.time >= this.reportAt && m.player.state==='alive' && !this.chains.blocked) {
      m.radio(0,null,[this.report],{},true);
      this.report='';
    }
    if (o.def.id==='C' && !this.post && this.chains.banner==='secured')
      this.post={x:-160,z:36};
    if (this.holding) {
      if (this.complete) { this.celebration+=dt; return; }
      if (!this.parked || this.chains.blocked || !this.inside(o)) return;
      // A long frame cannot skip the wrist trap. The chain controller
      // latches on the next simulation step and owns the resume decision.
      const limit=this.chains.stage==='G' && this.chains.phase==='resolved' ? this.hold : this.hold*.45;
      this.elapsed = Math.min(limit,this.elapsed+dt);
      if (this.complete) {
        u.pulseAt=m.time;
        u.shieldUntil=m.time+8;
        m.radio(0,null,['Nell · The water’s falling! Everyone’s clear. You did it.'],{},true);
        m.notice('Spillway open · The valley is safe',true);
      }
      return;
    }
    if (this.chains.blocked || this.chains.boarding) return;
    // A prolonged stalemate opens a window for a coordinated push. A rally
    // never grants ownership or skips the bridge, lift or breach operation.
    if (m.time < this.nextRally || !m.colossus!.ready(0, o.idx)) return;
    this.nextRally = m.time + 60;
    if (o.def.id === 'E') this.post = {x:230, z:35};
    this.blockadeUntil = m.time + 30;
    u.pulseAt = m.time;
    u.power = Math.max(65, u.power);
    if (!this.chains.shieldLost) u.shieldUntil = Math.max(u.shieldUntil, m.time + 24);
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
    if (this.complete) return 'Spillway open · The water is falling';
    if (this.chains.status) return this.chains.status;
    if (this.holding) {
      if (!this.parked) return 'G · Guide the wheel to the dam';
      return (this.inside(o) ? 'Fitting the wheel' : 'Enter G or board the deck') + ' · ' + Math.ceil(this.hold-this.elapsed) + 's left';
    }
    if (o.idx === 0) {
      if (!this.inside(o)) return 'Enter the ring at A or cable aboard';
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
