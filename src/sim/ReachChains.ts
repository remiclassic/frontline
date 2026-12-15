import { Vector3 } from 'three/webgpu';
import type { Match, Objective } from './Match';
import type { IronColossus } from './Colossus';
import type { Soldier } from './Soldier';
import { award } from './ColossusPlatforms';

type Hand = 0 | 1;
type Stage = 'B' | 'C' | 'F' | 'G';
type Phase = 'quiet' | 'warning' | 'snared' | 'slipping' | 'resolved' | 'lost';
const hands = [0, 1] as const;
const boardingPoint = {x:-245, z:0};
const choiceTime = 12, rescueTime = 30;

/** The same world positions drive the meshes, shot traces, markers and use prompt. */
class ChainSide {
  readonly anchor = new Vector3();
  readonly wrist = new Vector3();
  readonly lock = new Vector3();
  readonly lever = new Vector3();
  active = false;
  winding = false;
  windProgress = 0;
  windTime = 0;

  start(m: Match, x: number, y: number, z: number, leverX: number, leverZ: number, seconds: number) {
    this.anchor.set(x,y,z);
    this.lever.set(leverX,m.terrain.heightAt(leverX,leverZ)+1.2,leverZ);
    this.windTime = seconds;
    this.windProgress = 0;
    this.winding = true;
  }

  position(u: IronColossus, hand: Hand) {
    // Catch the outside of the wrist, clear of the passenger disc and the raised fingers.
    const x = hand ? 6.8 : -6.8, c = Math.cos(u.yaw), s = Math.sin(u.yaw);
    this.wrist.set(c*x + s*1.8, 1.2, -s*x + c*1.8).add(u.palms[hand]);
    this.lock.lerpVectors(this.wrist,this.anchor,.55);
  }
}

/** The winches are physical obstacles, independent of ordinary component damage.
 * The guided assault owns one instance and calls tick before choosing a march action. */
export class ReachChains {
  readonly sides = [new ChainSide(), new ChainSide()] as const;
  readonly lockRadius = 2.5;
  stage: Stage | '' = '';
  phase: Phase = 'quiet';
  remaining = 0;
  slip = 0;
  shieldLost = false;
  liftLost = false;
  banner: 'none' | 'raising' | 'secured' | 'lost' = 'none';
  bannerProgress = 0;
  volunteer?: Soldier;
  private elapsed = 0;
  private crossingTime = 0;
  // A fresh life on the near bank can't finish a fallen passenger's task.
  private party = new Map<Soldier, number>();

  constructor(private m: Match, private u: IronColossus) {}

  get blocked() {
    if (this.phase === 'snared') return this.stage !== 'B' || this.remaining > 0;
    return this.phase === 'warning' || this.phase === 'slipping' || this.phase === 'lost';
  }

  get boarding() {
    return this.stage === 'C' && this.phase === 'resolved' && !this.liftLost &&
      !this.party.size && this.crossingTime < 15;
  }

  get status() {
    if (this.phase === 'warning') {
      if (this.stage === 'B') return 'B · Stay beneath the shield';
      if (this.stage === 'C') return 'C · Watch both winches';
      return this.stage === 'F' ? 'F · Watch the gate winch' : 'G · Watch the wrist';
    }
    if (this.phase === 'slipping') return 'Save the wheel · Free either arm';
    if (this.phase === 'lost') return 'The wheel fell into the Divide';
    if (this.phase === 'snared') {
      if (this.stage === 'B') return this.remaining ? 'B · Free the shield arm' : 'B · Free the arm or take the trenches';
      if (this.stage === 'F') return 'F · Free the breaching arm';
      if (this.stage === 'G') return 'G · Free the wrist';
      if (!this.sides[0].active) return 'C · Free the palm';
      if (!this.sides[1].active && !this.sides[1].winding) return 'C · Free the shield';
      return 'C · Free the shield and palm';
    }
    if (this.boarding) return 'C · Cover the boarding party';
    if (this.banner === 'raising') return 'C · Guard the banner · ' + Math.floor(this.bannerProgress * 100) + '%';
    return '';
  }

  /** The captured site cannot threaten this run again. The final winch waits until
   * the wheel is halfway home, after the initial capture of the sanctuary. */
  capture(o: Objective) {
    if (this.stage !== o.def.id) return;
    for (const side of this.sides) side.active = side.winding = false;
    this.stage = '';
    this.phase = 'quiet';
    this.remaining = this.slip = 0;
    this.shieldLost = this.liftLost = false;
    this.banner = 'none';
    this.bannerProgress = 0;
    this.volunteer = undefined;
    this.party.clear();
  }

  private approach() {
    const u = this.u, m = this.m;
    if (!u.active || u.trip || u.operation) return;
    const o = m.objectives[u.target]?.def;
    if (!o) return;
    const [left,right] = this.sides;
    if (o.id === 'B' && Math.hypot(u.pos.x-o.x,u.pos.z-o.z) < 90) {
      this.stage = 'B';
      left.start(m,-340,45,-34,-423,-8,4);
      u.shieldUntil = Math.max(u.shieldUntil,m.time+4);
      m.notice('Get under his arm! He’s covering the road.',true);
    } else if (o.id === 'C' && u.completed.has('bridge')) {
      this.stage = 'C';
      left.start(m,-180,44,-10.8,-242,-9,4);
      right.start(m,-180,44,10.8,-242,9,7);
      this.selectVolunteer();
      m.notice((this.volunteer?.name ?? 'Volunteers') + ' · We’re boarding! Watch both winches!');
    } else if (o.id === 'F' && u.pos.x >= 325 && !u.completed.has('gate')) {
      this.stage = 'F';
      right.start(m,371,84,20,350,2,3);
      m.notice('Winch on the right! They’re guarding the gate.');
    } else if (o.id === 'G' && (m.colossus!.assault?.holdProgress ?? 0) >= .45) {
      this.stage = 'G';
      right.start(m,597,94,53,604,9,3);
      m.notice('They’re after his wrist! Keep the wheel turning!');
    } else return;
    this.phase = 'warning';
    this.elapsed = 0;
    this.remaining = left.winding ? left.windTime : right.windTime;
    u.order = undefined;
  }

  private latch(hand: Hand) {
    const side = this.sides[hand];
    side.active = true;
    side.winding = false;
    if (hand === 0) {
      this.shieldLost = true;
      this.u.shieldUntil = this.m.time;
    } else if (this.stage === 'C') this.liftLost = true;
    if (this.phase === 'warning') {
      this.phase = 'snared';
      this.remaining = this.stage === 'C' ? choiceTime : this.stage === 'B' ? 10 : 0;
    }
    const msg = this.stage === 'B' ? 'Free his arm! We’re stuck out here!' :
      this.stage === 'F' ? 'Free the arm so he can break the gate!' :
      this.stage === 'G' ? 'The gears stopped! Break the wrist lock!' :
      hand === 0 ? 'They caught the shield arm!' : 'The palm is pinned! Break the lock!';
    this.m.notice(msg);
  }

  /** Callers validate the action itself (tower charge, lever reach, or trace).
   * A winding cable cannot be released before its lock actually catches. */
  release(hand: Hand, method: 'ward' | 'hit' | 'lever' | 'cable') {
    const side = this.sides[hand], m = this.m;
    if (!side.active || m.over || m.player.state !== 'alive' ||
        (this.phase !== 'snared' && this.phase !== 'slipping')) return false;
    side.active = false;
    if (hand === 0) {
      this.shieldLost = false;
      this.u.shieldUntil = Math.max(this.u.shieldUntil,m.time+(this.stage === 'C' ? 30 : 16));
    } else this.liftLost = false;
    award(m,m.player,50,method === 'cable' ? 'Cable freed the arm' : method === 'ward' ? 'Ward released the chain' :
      method === 'lever' ? 'Winch released' : 'Lock broken');
    m.ev.emit('repairSpark',side.lock.clone());
    const other = this.sides[hand ? 0 : 1];
    if (this.phase === 'slipping' || (!other.active && !other.winding)) this.resolve();
    else m.notice(hand ? 'Palm free · Save the shield!' : 'Shield free · Watch the palm!',true);
    return true;
  }

  private resolve() {
    this.phase = 'resolved';
    this.remaining = this.slip = 0;
    // Once the crossing begins, a missed lock costs that arm for the sector.
    // The cable tears away so it cannot drag a moving passenger back to shore.
    for (const side of this.sides) side.active = side.winding = false;
    this.crossingTime = 0;
    if (this.stage === 'C' && this.liftLost) {
      this.banner = 'lost';
      this.volunteer = undefined;
      this.party.clear();
    }
    const msg = this.stage === 'B' ? 'Shield restored · Push through the trenches!' :
      this.stage === 'F' ? 'Arm free · Breach the gate!' :
      this.stage === 'G' ? 'Wrist free · The wheel is turning!' :
      this.liftLost ? 'Palm disabled · Cross the bridge under cover' :
      this.shieldLost ? 'No shield · Protect the volunteers!' : 'Both arms free · Carry them across!';
    this.m.notice(msg,true);
  }

  leverAt(s: Soldier): Hand | undefined {
    if (!s.isPlayer || s.state !== 'alive' || s.vehicle || s.dragging || s.draggedBy ||
        this.m.colossus!.riding(s)) return;
    for (const hand of hands) {
      const side = this.sides[hand];
      if (side.active && Math.abs(s.pos.y-side.lever.y) < 3 &&
          (s.pos.x-side.lever.x)**2+(s.pos.z-side.lever.z)**2 <= 25) return hand;
    }
  }

  /** Prefer a squad volunteer, but let someone already on the apron step up
   * if the original volunteer was downed or left too far behind. */
  private selectVolunteer() {
    const m = this.m;
    let best = Infinity;
    this.volunteer = undefined;
    for (const s of m.teams[0]) {
      if (!s.ai || s.state !== 'alive' || s.vehicle || s.draggedBy || s.dragging ||
          s.pos.x > -231 || m.colossus!.riding(s)) continue;
      const cost = Math.hypot(s.pos.x-boardingPoint.x,s.pos.z) + (s.squad === m.player.squad ? 0 : 12);
      if (cost < best) { best = cost; this.volunteer = s; }
    }
  }

  focus(s: Soldier) {
    if (s.team !== 0 || !s.ai || s.state !== 'alive' || s.vehicle || this.m.colossus!.riding(s)) return null;
    if (this.stage === 'B' && this.shieldLost && s.pos.x < -411) {
      // Wait in cover on the approach, then take the long cut if the arm is still pinned.
      if (this.blocked) return {x:-446+(s.id%4)*2,z:-17};
      return {x:-408,z:-24};
    }
    if (this.stage === 'C' && (this.blocked || this.boarding) && s.pos.x < -231) {
      if (s === this.volunteer || s.id%3 !== 0) return boardingPoint;
      return {x:-253,z:s.id%2 ? -11 : 11};
    }
    return null;
  }

  private crossing(dt: number) {
    const m = this.m, trip = this.u.trip;
    if (this.banner === 'secured' || this.banner === 'lost') return;
    if (this.phase === 'resolved') this.crossingTime += dt;
    // An ally can take a casualty's place while the palm is still moored.
    // Freeze the manifest at departure. A later rescue can't earn this post.
    if (trip?.crossing && trip.phase === 'board') {
      for (const [s,life] of this.party) {
        if (s.spawnCount !== life || !m.colossus!.riding(s)) this.party.delete(s);
      }
      for (const s of trip.passengers) {
        if (s.ai && !this.party.has(s) && m.colossus!.riding(s)) this.party.set(s,s.spawnCount);
      }
    }
    if (!this.party.size && (this.blocked || this.boarding) &&
        (!this.volunteer || this.volunteer.state !== 'alive')) this.selectVolunteer();
    if (this.phase !== 'resolved') return;
    let survivors = false, arrived = false;
    for (const [s,life] of this.party) {
      if (s.spawnCount !== life || s.state === 'dead') continue;
      survivors = true;
      if (s.state === 'alive' && s.pos.x >= -180 && !m.colossus!.riding(s)) arrived = true;
    }
    if (arrived) {
      if (this.shieldLost && this.banner === 'none') m.notice('Volunteers ashore · Keep them alive for 7 seconds!');
      this.banner = 'raising';
      this.bannerProgress = this.shieldLost ? Math.min(1,this.bannerProgress+dt/7) : 1;
      if (this.bannerProgress >= 1) {
        this.banner = 'secured';
        m.notice('Banner raised · Far-bank reinforcements available',true);
        return;
      }
    }
    if (this.crossingTime >= 50 || (this.party.size ? !survivors : !this.boarding && !trip?.crossing)) {
      this.banner = 'lost';
      this.bannerProgress = 0;
      m.notice('No far-bank post · Reinforce from the near bank');
    }
  }

  tick(dt: number) {
    if (!(dt > 0) || this.m.over || this.phase === 'lost') return;
    if (!this.stage) this.approach();
    if (!this.stage) return;
    if (this.stage === 'C') this.crossing(dt);
    if (this.phase === 'resolved') return;
    this.elapsed += dt;
    for (const hand of hands) {
      const side = this.sides[hand];
      if (!side.winding && !side.active) continue;
      side.position(this.u,hand);
      if (!side.winding) continue;
      side.windProgress = Math.min(1,this.elapsed/side.windTime);
      if (this.elapsed+1e-8 >= side.windTime) this.latch(hand);
    }
    const warning = this.stage === 'B' || this.stage === 'C' ? 4 : 3;
    if (this.phase === 'warning') {
      this.remaining = Math.max(0,warning-this.elapsed);
      return;
    }
    const pinned = this.elapsed-warning;
    if (this.stage === 'B' && this.remaining > 0) {
      this.remaining = pinned+1e-8 >= 10 ? 0 : 10-pinned;
      if (!this.remaining) this.m.notice('Take the trenches! The arm is still pinned.');
    } else if (this.stage === 'C') {
      this.remaining = Math.max(0,choiceTime-pinned);
      if (pinned+1e-8 < choiceTime) return;
      if (!this.shieldLost || !this.liftLost) { this.resolve(); return; }
      if (this.phase !== 'slipping') {
        this.phase = 'slipping';
        this.m.notice('The wheel is slipping! Free either arm!');
      }
      this.remaining = Math.max(0,choiceTime+rescueTime-pinned);
      this.slip = Math.max(0,1-this.remaining/rescueTime);
      if (this.remaining < 1e-8) {
        this.remaining = 0;
        this.slip = 1;
        this.phase = 'lost';
      }
    }
  }
}
