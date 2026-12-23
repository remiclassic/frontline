import { angleDiff, clamp, damp, smoothstep, TAU } from '../core/math';
import { CLASS_CHARACTER, type CharacterId } from './CreatureMovement';
import type { Soldier } from './Soldier';

// Each boot travels 63 cm relative to the fox during one second of support.
export const CROUCH_SPEED=.63;
export const CROUCH_CYCLE=2;

// Shorter legs need a closer touchdown to keep some knee flexion during
// support. At a run the flight interval supplies the extra reach instead.
// These ratios change the distance clock only, never controller speed.
const walkingStride: Record<CharacterId, number> = {
  fox: .97, badger: .92, rabbit: .875, otter: .905,
  stag: 1, owl: .83, squirrel: .84, beaver: .89,
};

export type Motion = 'idle' | 'turn' | 'walk' | 'jog' | 'run' | 'sprint' | 'crouch' | 'crawl' | 'stairs'
  | 'wallRun' | 'scramble'
  | 'takeoff' | 'air' | 'fall' | 'land' | 'dodge' | 'slide' | 'roll' | 'combatDive' | 'swim' | 'ladder' | 'vault' | 'seated' | 'down' | 'recover';

/** One clock for controllers, view, sound and distant figures. Phase zero is
 * right touchdown. Lower-body motion has priority over independent actions. */
export class Gait {
  active = false;
  mode: Motion = 'idle';
  requestedX = 0; requestedZ = 0;
  vx = 0; vy = 0; vz = 0; speed = 0;
  forward = 0; lateral = 0; turnRate = 0;
  accelForward = 0; accelSide = 0; brake = 0;
  private accelX = 0; private accelZ = 0;
  stride = 1.14; stance = .54; rate = 0; distance = 0;
  landing = 0; stairs = 0;
  landingTime = Infinity;
  airTime = 0;
  airLead: -1 | 1 = -1;
  relaunchTime = Infinity;
  relaunchLift = 0;
  slidePhase=0;
  dive = 0; kick = 0; slide = 0;
  // The horizontal dive and shoulder turn are separate from Bramble's air dive.
  roll = 0; rollPhase = 1; combatDive = 0; divePhase = 1;
  travelSide = 0; travelForward = 0; chainJump = 0;
  // Side is camera-relative. The stride clock advances once per two contacts.
  wallRun = 0; wallSide = 0; wallForward = 0; wallPhase = 0; wallKick = 0;
  scramble = 0; scramblePhase = 1; ledgeHeight = 0;
  onWall = false;
  dodge = 0; dodgePhase = 1; dodgeSide = 0; dodgeForward = 0;
  contact: -1 | 0 | 1 = -1;
  strokePhase=0;
  stroke: -1 | 0 | 1 = -1;
  private recovery = 0;
  private yaw = 0;
  private still = 1;
  private fallSpeed = 0;
  private x = 0; private y = 0; private z = 0;

  /** The second push cancels the previous fall. Keep the leg that led
   * takeoff, the suspended stride and the uninterrupted flight clock. */
  relaunch() {
    this.relaunchTime = this.fallSpeed = 0;
  }

  /** AI has multiple movement paths (including independent indoor routing).
   * Snapshot before the tick, then sample once after all collision corrections. */
  begin(s: Soldier) {
    this.x=s.pos.x; this.y=s.pos.y; this.z=s.pos.z;
    this.requestedX=this.requestedZ=0;
  }
  finish(s: Soldier, dt: number) {
    this.step(s,dt,s.pos.x-this.x,s.pos.z-this.z,s.pos.y-this.y);
  }

  step(s: Soldier, dt: number, dx: number, dz: number, dy: number) {
    this.contact=-1;
    this.stroke=-1;
    if (!(dt>0)) return;
    const down=s.state!=='alive'||s.knockdownT>0;
    const free=!down&&!s.vehicle;
    const onFoot=free&&!s.climbing&&!s.swimming&&!s.airborne;
    const travel=Math.hypot(dx,dz);
    const warp=travel>Math.max(.65,dt*13)||Math.abs(dy)>Math.max(1,dt*23);
    const valid=free&&!warp;
    const inv=valid?1/dt:0, speed=travel*inv;
    const vx=dx*inv, vz=dz*inv;
    const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
    // Integrate the impulse before limiting its visual effect. Capping dv/dt
    // first discards more of a short impact as the frame interval decreases.
    // Filter in world space so a turn doesn't rotate yesterday's momentum.
    this.accelX=valid?damp(this.accelX,(vx-this.vx)*inv,14,dt):0;
    this.accelZ=valid?damp(this.accelZ,(vz-this.vz)*inv,14,dt):0;
    this.accelForward=clamp(-this.accelX*sn-this.accelZ*c,-48,48);
    this.accelSide=clamp(this.accelX*c-this.accelZ*sn,-48,48);
    // Compression follows actual lost speed. A constant-speed corner banks
    // the shoulders but doesn't play a stop, even if the actor turns sharply.
    const slowing=this.rate>0?Math.max(0,this.speed-speed)*inv:0;
    this.brake=valid&&onFoot?Math.min(1,damp(this.brake,slowing/52,16,dt)):0;
    this.turnRate=this.active?clamp(angleDiff(this.yaw,s.yaw)*inv,-12,12):0;
    this.yaw=s.yaw;
    this.vx=vx; this.vz=vz; this.vy=dy*inv;
    this.speed=speed; this.active=true;
    this.distance=valid?travel:0;
    this.lateral=speed>.025?(vx*c-vz*sn)/speed:0;
    this.forward=speed>.025?-(vx*sn+vz*c)/speed:0;
    this.landing=damp(this.landing,0,10,dt);
    this.landingTime+=dt;
    if (s.airborne&&valid&&!s.climbing&&!s.swimming) {
      if (!this.airTime) {
        // Release the unsupported leg first and keep that lead past the apex.
        this.airLead = (s.walkPhase % TAU) < Math.PI ? -1 : 1;
        this.landingTime=Infinity;
        this.landing=0;
      }
      this.airTime+=dt;
      if (this.relaunchTime < Infinity) {
        this.relaunchTime+=dt;
        const t=this.relaunchTime;
        this.relaunchLift=smoothstep(0,.145,t)*(1-smoothstep(.145,.36,t));
      }
      this.fallSpeed=Math.max(this.fallSpeed,-this.vy);
    } else {
      if(this.airTime>0&&onFoot&&!warp) {
        this.landing=clamp(this.fallSpeed*.105+Math.min(this.airTime,this.relaunchTime)*.26,.08,1);
        this.landingTime=0;
      }
      this.airTime=this.fallSpeed=this.relaunchLift=0;
      this.relaunchTime=Infinity;
    }
    if (!onFoot || warp || s.ai) {
      this.dodgePhase=1;
      this.dodge=this.dodgeSide=this.dodgeForward=0;
    }
    // The final frame can contain the tail of the burst. Do not mistake it
    // for the first stride of a walk when the player has released the keys.
    const dodging=this.dodgePhase<1, finishing=this.mode==='dodge';
    this.recovery=down?.42:Math.max(0,this.recovery-dt);
    // A low riser is still an abrupt elevation change. Comparing the rise
    // to horizontal travel avoids mistaking continuous slopes at low Hz.
    const step=this.landingTime!==0 && Math.abs(dy)>.075 && Math.abs(dy)<.47 && Math.abs(dy)>travel*.6;
    this.stairs=onFoot&&valid?(step&&speed>.1?.34:Math.max(0,this.stairs-dt)):0;
    const moving=speed>.045;
    this.mode=down?'down':s.vehicle?'seated':s.climbing?'ladder':s.swimming?'swim':
      this.divePhase<1?'combatDive':this.rollPhase<1?'roll':
      this.scramblePhase<1?'scramble':this.onWall&&s.airborne?'wallRun':
      s.airborne?(s.vaulting?'vault':this.airTime<.105&&this.vy>0?'takeoff':this.vy<-.8?'fall':'air'):
      dodging?'dodge':this.slide>0&&speed>.45&&!s.prone?'slide':
      this.recovery>0?'recover':this.landing>.27?'land':s.prone?'crawl':s.crouch?'crouch':
      !moving?(Math.abs(this.turnRate)>.38?'turn':'idle'):this.stairs>0?'stairs':
      s.sprinting&&speed>5.3?'sprint':speed>4?'run':speed>2.35?'jog':'walk';

    // Hold the last support interval at rest. A speed change must never
    // re-scale accumulated phase or manufacture an extra contact.
    this.rate=0;
    if (s.swimming && valid) {
      const prev=Math.floor((this.strokePhase+s.id)/Math.PI);
      this.strokePhase+=dt*(2.2+2.6*Math.min(1,speed/2.9));
      const beat=Math.floor((this.strokePhase+s.id)/Math.PI);
      if (speed>.25 && beat!==prev) this.stroke=beat%2?1:0;
    }
    if(!onFoot||!moving||warp||dodging||finishing||this.mode==='slide'||this.rollPhase<1||this.divePhase<1){
      this.still+=dt;
      return;
    }
    const blend=smoothstep(1.8,6.8,speed);
    const directional=1-.14*Math.abs(this.lateral)-.095*Math.max(0,-this.forward);
    const scale=walkingStride[CLASS_CHARACTER[s.cls]];
    // A lateral step opens the outside leg and consumes extra reach. Short
    // legs need proportionate landing distances in that direction too.
    const side=smoothstep(.24,.94,Math.abs(this.lateral));
    const reach=1-(1-scale)*(1-(.65-.48*side)*smoothstep(1.6,5.5,speed));
    const base=s.prone?.98:this.stairs>0?.92:s.crouch?CROUCH_SPEED*CROUCH_CYCLE*directional:
      (1.03+.218*Math.min(7.75,speed))*directional*reach;
    // Shorten steps on tight curves so a planted leg can follow the
    // pelvis around the arc. Keep the rung and tread cadence independent.
    const arc=Math.abs(this.turnRate)*base/Math.max(.75,speed);
    const length=s.prone||this.stairs>0?base:base*(1-.44*smoothstep(1.15,2.7,arc));
    // An idle heel is already under the pelvis, halfway through support.
    // Enter the current half-cycle there, without firing another step.
    const starting=this.still>.34;
    this.still=0;
    this.stride=starting?length:damp(this.stride,length,24,dt);
    // Release the trailing heel before it can tug the pelvis down. The
    // flight interval takes up the extra travel as a walk becomes a run.
    const toeOff=smoothstep(2.41,3.72,speed)*(1-smoothstep(4.45,6.45,speed));
    // Shorter legs need a little more flight at top speed to gather the
    // trailing boot without snapping it forward at full extension.
    const flight=.33*(1-scale)*smoothstep(5.1,6.8,speed);
    this.stance=this.stairs>0||s.crouch||s.prone?.54:.54-.25*blend-(.036+.22*(1-scale))*toeOff-flight;
    this.rate=speed/this.stride;
    let before=Math.floor(s.walkPhase/Math.PI);
    if (this.landingTime===0) {
      // Resume on the foot that reached for the ground. It is already
      // supporting the landing, so do not generate a second step sound.
      const support = before%2===0 ? 1 : -1;
      const next = support===this.airLead ? before : before+1;
      const phase = (next + .4*this.stance)*Math.PI;
      s.walkPhase = phase < s.walkPhase ? phase + TAU : phase;
      return;
    }
    if(starting) {
      // Start a side step on the outside foot. Leaving the inside foot
      // loaded allows the pelvis to move without crossing the ankles.
      if(Math.abs(this.lateral)>.72 && (before%2===0)===(this.lateral>0))before++;
      s.walkPhase=(before+this.stance)*Math.PI;
    }
    s.walkPhase+=TAU*travel/this.stride;
    const after=Math.floor(s.walkPhase/Math.PI);
    if(after!==before)this.contact=after%2?0:1;
  }
}
