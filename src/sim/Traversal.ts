import { clamp, smoothstep } from '../core/math';
import type { FootMotion } from './FootMotion';
import type { CharacterId } from './CreatureMovement';
import type { Gait } from './Gait';
import type { Soldier } from './Soldier';
import type { Terrain } from '../world/Terrain';

export const TRAVEL = { slide: .62, roll: .52, combatDive: .67 } as const;
type Move = keyof typeof TRAVEL;

/** A controller owns one instance. The position solver always has the final
 * say: the next step starts with the velocity left over after contacts. */
export class Traversal {
  kind: Move | null = null;
  private time = 0;
  private duration = 0;
  private runGrace = 0;
  private landing = 0;
  private landingJump = 0;
  private impact = 0;
  private exitJump = false;
  private jumpTime = Infinity;
  private dirX = 0;
  private dirZ = 0;
  private released = 0;
  private slideOut = 0;
  carrying = false;
  get sliding() { return this.kind === 'slide'; }
  get committed() { return this.kind === 'roll' || this.kind === 'combatDive'; }
  get running() { return this.runGrace > 0; }
  get ending() { return this.time >= this.duration - 1e-6; }

  reset(g: Gait) {
    this.kind = null;
    this.runGrace = this.landing = this.landingJump = this.impact = this.slideOut = 0;
    this.jumpTime = Infinity;
    this.carrying = this.exitJump = false;
    g.rollPhase = g.divePhase = 1;
    g.roll = g.combatDive = g.chainJump = g.travelForward = g.travelSide = 0;
  }

  /** Record speed before interpreting a stance edge. This lets a player
   * turn sideways or release Sprint on the same frame as a dive. */
  prepare(dt: number, s: Soldier, jump: boolean, crouch: boolean) {
    const ended = this.kind && (this.ending || (this.sliding && s.airborne));
    if (ended) this.kind = null;
    this.runGrace = s.sprinting && s.speed >= 4.8 && !s.airborne ? .14 : Math.max(0,this.runGrace-dt);
    if (this.committed) {
      if (jump && this.duration-this.time<=.12) this.exitJump=true;
      return false;
    }
    if ((s.airborne || this.impact>0) && crouch) this.landing=.18;
    // Crouch explicitly arms the next landing. A slightly early Jump then
    // rolls straight through the contact instead of spending the air move.
    this.landingJump=Math.max(0,this.landingJump-dt);
    if (s.airborne && this.landing>0 && jump && s.gait.vy<-.5) {
      this.landingJump=.12;
      return false;
    }
    const launch = jump || this.exitJump || (this.impact>0 && this.landingJump>0);
    if(!s.airborne)this.landingJump=0;
    this.exitJump=false;
    return launch;
  }

  // Sample the incoming velocity BEFORE the floor zeros it. Walking off
  // a ledge can then use exactly the same landing as a running jump.
  touchDown(vy: number) {
    this.impact = -vy;
  }
  landingMove(s: Soldier,dt: number) {
    const impact=this.impact;
    this.impact=0;
    if(s.airborne) {
      this.landing=Math.max(0,this.landing-dt);
      return;
    }
    const requested=this.landing>0;
    this.landing=0;
    const carry=this.carrying;
    this.carrying=false;
    if (!requested || !impact || this.kind || s.speed<2.5) return;
    if (impact>=6.4) return 'roll';
    if (carry || s.speed>=4.65) return 'slide';
  }

  start(kind: Move, q: FootMotion, x: number, z: number, landing=false, hero?:CharacterId) {
    this.kind=kind;
    this.duration=kind==='slide'&&hero==='otter'?.79:kind==='roll'&&hero==='beaver'?.42:TRAVEL[kind];
    this.time=this.released=this.runGrace=this.landing=this.landingJump=this.impact=0;
    this.carrying=this.exitJump=false;
    const len=Math.hypot(x,z);
    const entry=Math.hypot(q.velX,q.velZ);
    // Dive and roll can commit to a new direction. Slides follow actual
    // travel, including the lateral velocity of a dodge jump.
    if ((kind==='slide' || landing) && entry>.1) {
      this.dirX=q.velX/entry;this.dirZ=q.velZ/entry;
    } else if(len>.01) {
      this.dirX=x/len;this.dirZ=z/len;
    } else {
      this.dirX=0;this.dirZ=-1;
    }
    const speed = kind==='slide' ? clamp(entry+1.85,8,11.6) :
      kind==='combatDive' ? clamp(entry+1.7,8.3,10.8) :
      landing ? clamp(entry+2,7.6,10.6) : hero==='badger'?9.65:8.6;
    q.velX=this.dirX*speed;q.velZ=this.dirZ*speed;
  }

  launch(q: FootMotion, gait: Gait, bound: boolean, hero?:CharacterId, x=0, z=0) {
    const vx=bound?gait.vx:q.velX, vz=bound?gait.vz:q.velZ;
    const speed=Math.hypot(vx,vz);
    this.kind=null;
    this.landing=this.runGrace=0;
    if (speed<2.5) return;
    this.dirX=vx/speed; this.dirZ=vz/speed;
    // Hawthorn redirects a slide at launch. Require an existing impulse
    // so this cannot manufacture a pounce when stopped against a wall.
    if(!bound && hero==='fox') {
      const dx=this.dirX+.5*x,dz=this.dirZ+.5*z, len=Math.hypot(dx,dz);
      this.dirX=dx/len;this.dirZ=dz/len;
    }
    const push=bound ? hero==='rabbit'?11.6:clamp(speed,8.8,10.6)
      : clamp(speed+(hero==='fox'||hero==='stag'?2.55:1.25),7.8,11.6);
    q.velX=this.dirX*push; q.velZ=this.dirZ*push;
    this.jumpTime=0;
    this.carrying=true;
  }

  /** Override only horizontal locomotion. Takeoff, ceilings, sliding along
   * obstructions and moving supports all use the ordinary collision pass. */
  move(q: FootMotion, s: Soldier, terrain: Terrain, x: number, z: number, dt: number, brake: boolean) {
    const from=this.time;
    const v=Math.hypot(q.velX,q.velZ);
    if (v>.01) {this.dirX=q.velX/v;this.dirZ=q.velZ/v;}
    let end=v;
    if (this.sliding) {
      const dot=x*this.dirX+z*this.dirZ;
      if(this.released!==Infinity) this.released = dot<.05 ? this.released+dt : 0;
      if (dot>0) {
        const angle=clamp(this.dirX*z-this.dirZ*x,-.65,.65)*dt*(s.cls==='engineer'?3.3:1.9);
        const c=Math.cos(angle),sn=Math.sin(angle),oldX=this.dirX;
        this.dirX=oldX*c-this.dirZ*sn;
        this.dirZ=oldX*sn+this.dirZ*c;
      }
      // Ignore the terrain beneath bridges, indoor floors and platforms.
      const p=s.pos, h=terrain.heightAt(p.x,p.z);
      const grade=Math.abs(p.y-h)<.06 ? clamp((terrain.heightAt(p.x+this.dirX*.75,p.z+this.dirZ*.75)-h)/.75,-.5,.5) : 0;
      if (brake || dot<-.35) this.released=Infinity;
      const braking=this.released>.08;
      if (braking) this.duration=Math.min(this.duration,from+.135);
      else if (grade<-.06) this.duration=Math.min(.96,this.duration-grade*dt*1.45);
      const drag=s.cls==='engineer'?5.9:7.2;
      end=clamp(v-dt*(braking?43:drag+grade*21),0,11.6);
      if (end<.4) this.duration=Math.min(this.duration,from+dt);
    } else {
      // Brake smoothly at the catch. Ratios preserve velocity lost to a
      // glancing collision instead of reapplying the original impulse.
      const start=this.kind==='roll'?this.duration*.365:.33;
      const factor=(t:number)=>1-.95*smoothstep(start,this.duration,t);
      end=v*factor(from+dt)/factor(from);
    }
    q.velX=this.dirX*end; q.velZ=this.dirZ*end;
    const span=(v+end)*.5*dt;
    q.stepX=this.dirX*span; q.stepZ=this.dirZ*span;
    s.gait.requestedX=q.velX;s.gait.requestedZ=q.velZ;
    this.time=Math.min(this.duration,from+dt);
    return this.kind==='roll' && from<this.duration*.48 && this.time>=this.duration*.48;
  }

  pose(g: Gait, yaw: number, dt: number) {
    const t=this.time;
    g.slidePhase=this.sliding?t/this.duration:1;
    g.rollPhase=this.kind==='roll'?t/this.duration:1;
    g.divePhase=this.kind==='combatDive'?t/TRAVEL.combatDive:1;
    g.roll=this.kind==='roll'?smoothstep(0,.19,g.rollPhase)*(1-smoothstep(.81,1,g.rollPhase)):0;
    g.combatDive=this.kind==='combatDive'?smoothstep(0,.14,t)*(1-smoothstep(.44,.67,t)):0;
    this.slideOut=this.sliding ? smoothstep(0,.105,t)*smoothstep(0,.18,this.duration-t)
      : Math.max(0,this.slideOut-dt/.12);
    g.slide=Math.max(g.slide,this.slideOut);
    this.jumpTime+=dt;
    g.chainJump=smoothstep(0,.09,this.jumpTime)*(1-smoothstep(.11,.33,this.jumpTime));
    if(this.kind || g.chainJump>0 || this.slideOut>0){
      const c=Math.cos(yaw),sn=Math.sin(yaw);
      g.travelSide=this.dirX*c-this.dirZ*sn;
      g.travelForward=-this.dirX*sn-this.dirZ*c;
    }else{
      g.travelSide=0;g.travelForward=g.slide?1:0;
    }
  }
}
