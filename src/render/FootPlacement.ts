import { Quaternion, Vector3 } from 'three/webgpu';
import { angleDiff, clamp, dampAngle, smoothstep, TAU } from '../core/math';
import type { Soldier } from '../sim/Soldier';
import type { RigInput } from './SoldierRig';
import { FootArc } from './FootArc';
import { StairAscent } from './StairAscent';

const up = new Vector3(0, 1, 0);
const right = new Vector3(1, 0, 0);
const probe = new Vector3();
const rotation = new Quaternion();

/** A support stays anchored to the ground or the moving surface underfoot.
 * Its world target is converted back through the actor and pelvis each frame. */
export class Support {
  planted = false;
  readonly world = new Vector3();
  readonly normal = up.clone();
  yaw = 0;
  readonly rotation = new Quaternion(); // sole in actor space
  readonly from = new Vector3();
  readonly fromNormal = up.clone();
  fromYaw = 0;
  lift = 0;
  progress = 0;
  previousPhase = -1;
  toeOff = 0;
  nextHeight = 0;
  floorY = 0;
  treadShift = 0;
  riserTime = 0;
  breadth = .12;
  private crest=-Infinity;
  private readonly arc=new FootArc();

  release() {
    this.planted = false;
    this.crest=-Infinity;
    this.from.copy(this.world);
    this.fromNormal.copy(this.normal);
    this.fromYaw = this.yaw;
    this.progress = 0;
  }

  /** Limit the free boot relative to its own hip in the pelvis' heading.
   * Reaching beyond this disc would force a nearly horizontal shin. Only
   * unconstrained targets can move here, never an existing world anchor. */
  constrain(x:number,z:number,cs:number,ss:number,lane:number,radius:number) {
    let dx=this.world.x-x, dz=this.world.z-z;
    const side=Math.sign(lane), inset=-side*(dx*cs-dz*ss) - (Math.abs(lane)-.081);
    if (inset>0) {
      dx+=side*cs*inset;
      dz-=side*ss*inset;
    }
    const r2=dx*dx+dz*dz;
    if (r2>radius*radius) {
      const scale=radius/Math.sqrt(r2);
      dx*=scale; dz*=scale;
    } else if (inset<=0) return false;
    this.world.x=x+dx;
    this.world.z=z+dz;
    return true;
  }

  /** A short remaining swing cannot cover an arbitrarily distant retarget.
   * Shorten just this step. The next support still lands on a fixed point. */
  track(x:number,z:number,step:number) {
    const dx=this.world.x-x,dz=this.world.z-z,d2=dx*dx+dz*dz;
    if (d2<=step*step) return false;
    const k=step/Math.sqrt(d2);
    this.world.x=x+dx*k;
    this.world.z=z+dz*k;
    return true;
  }

  /** Central contact plus toe, heel and lateral probes. A height
   * discontinuity implies a riser between two level surfaces. */
  sample(input: RigInput, y: number, touchdown = false, clearance = 0) {
    this.treadShift=0;
    if (input.platform) {
      this.normal.copy(up);
      this.world.y = input.platform.y;
      return;
    }
    const { x, z } = this.world, ground = input.ground;
    const h = floor(ground(x, z, y), y);
    this.floorY=h;
    this.normal.copy(up);
    this.world.y = h;
    // On the avenue even a corner over a kerb can be the highest part
    // of the footprint. Don't fit a slope across two separate stones.
    if (typeof input.paving==='function') {
      const top=input.paving(x,z,this.yaw);
      if(top!==undefined && Math.abs(top-y)<.15) {
        this.world.y=Math.max(h,top);
        return;
      }
    }
    // Only reuse the last plane high in flight. The next contact can
    // be on a completely different slope from the one at toe-off.
    if (input.medium && clearance>.18 && !input.paving) {
      this.normal.copy(this.fromNormal);
      return;
    }
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    // Include the rounded edges of the widest boots in the probe span.
    const toe = floor(ground(x-.225*s, z-.225*c, y), h);
    const heel = floor(ground(x+.115*s, z+.115*c, y), h);
    const left = floor(ground(x-.078*c, z+.078*s, y), h);
    const outer = floor(ground(x+.078*c, z-.078*s, y), h);
    const dx = (left - outer) / .156, dz = (toe - heel) / .34;
    // Plan a low curb like a stair, but let paving use its continuous
    // multi-stone clearance profile. Don't edge-search a planar slope.
    const threshold=input.paving?.16:.064;
    const edge=(Math.abs(toe-heel)>threshold && Math.abs(toe-.225*dz-h)>.021)
      || (Math.abs(left-outer)>threshold && Math.abs(left+outer-2*h)>.06);
    if (this.riserTime>0 || edge || Math.abs(h-y)>.28) {
      // A turned boot can meet a riser at a corner before the toe probe.
      // Probe the projected width of the sole, then move an uncommitted
      // landing across the edge, independent of the character's heading.
      const cx=x-.05*s, cz=z-.05*c;
      const rx=Math.min(.184,.17*Math.abs(s)+this.breadth*Math.abs(c));
      const rz=Math.min(.184,.17*Math.abs(c)+this.breadth*Math.abs(s));
      const a=floor(ground(cx-rx,cz,y),h), b=floor(ground(cx+rx,cz,y),h);
      const d=floor(ground(cx,cz-rz,y),h), e=floor(ground(cx,cz+rz,y),h);
      if (Math.max(Math.abs(b-a),Math.abs(e-d))>threshold && (Math.abs(a+b-2*h)>.06 || Math.abs(d+e-2*h)>.06)) {
        if (touchdown) {
          const rise=Math.hypot(b-a,e-d);
          const ux=(b-a)/rise, uz=(e-d)/rise;
          const r=Math.min(.184,.17*Math.abs(ux*s+uz*c)+this.breadth*Math.abs(ux*c-uz*s));
          let lo=-r,hi=r;
          const bottom=ground(cx-r*ux,cz-r*uz,y);
          for(let n=0;n<5;n++){
            const m=(lo+hi)*.5;
            if(Math.abs(ground(cx+m*ux,cz+m*uz,y)-bottom)<.04)lo=m;
            else hi=m;
          }
          const shift=Math.abs(lo)<Math.abs(hi)?lo-r-.005:hi+r+.005;
          this.world.x+=shift*ux;
          this.world.z+=shift*uz;
          this.sample(input,y);
          this.treadShift=Math.abs(shift);
          return;
        }
        this.world.y=Math.max(h,a,b,d,e,toe,heel,left,outer);
        return;
      }
    }
    if (dx*dx + dz*dz > .85 || Math.abs(toe - .225*dz - h) > .025 ||
        Math.abs((left+outer)*.5 - h) > .036) {
      if (touchdown && Math.abs(toe-heel)>threshold) {
        // Bias the landing onto the adjacent tread when possible.
        let back = -.115, front = .225;
        for (let n=0; n<4; n++) {
          const mid = (back+front)*.5;
          if (Math.abs(ground(x-mid*s,z-mid*c,y)-heel)<.04) back=mid;
          else front=mid;
        }
        const shift = Math.abs(back-.232) < Math.abs(front+.122) ? back-.232 : front+.122;
        this.world.x-=shift*s;
        this.world.z-=shift*c;
        this.sample(input,y);
        this.treadShift=Math.abs(shift);
        return;
      }
      this.world.y = Math.max(h, toe, heel, left, outer);
      return;
    }
    this.normal.set(c*dx + s*dz, 1, c*dz - s*dx).normalize();
    this.world.y = Math.max(h, toe-.225*dz, heel+.115*dz, left-.078*dx, outer+.078*dx);
    // A curved patch can meet the outside of the toe or heel even if
    // the centre line is clear. Only probe corners off a planar surface.
    if(!input.paving && !this.riserTime && clearance<.11 &&
        (Math.abs(toe-.225*dz-h)>.001 || Math.abs(left+outer-2*h)>.002)){
      const w=Math.min(this.breadth,.13);
      for(let i=0;i<6;i++){
        const u=(i&1?w:-w),v=i<2?-.21:i<4?-.08:.105;
        const corner=ground(x+c*u+s*v,z-s*u+c*v,y)+u*dx+v*dz;
        if(corner<h+.045)this.world.y=Math.max(this.world.y,corner+.002);
      }
    }
  }

  /** Reach the landing point with zero horizontal speed relative to the
   * ground. Lift early on ascent and delay the drop when stepping off. */
  swing(progress: number, lift: number, pitch: number, input: RigInput, y: number,
        stairs=false, walking=0, outward=0, forward=1, running=0) {
    this.progress = progress;
    const a = smoothstep(0, 1, progress);
    this.arc.sample(progress,walking,running,forward);
    const clearance=this.arc.height*lift;
    // Sample the full landing footprint. During a step over cobbles the
    // airborne toe must not chase the height of every individual stone.
    const paving=input.paving&&!stairs&&!input.platform;
    if(paving&&this.crest===-Infinity){
      const x=this.world.x,z=this.world.z;
      for(let i=1;i<=4;i++){
        this.world.x=this.from.x+(x-this.from.x)*i/5;
        this.world.z=this.from.z+(z-this.from.z)*i/5;
        this.sample(input,y);
        this.crest=Math.max(this.crest,Math.min(y+.115,this.world.y));
      }
      this.world.x=x;this.world.z=z;
    }
    let approach=false;
    if (stairs||paving) {
      this.sample(input,y,stairs);
      this.nextHeight = this.world.y;
    }else {
      const predicted = input.platform?.y ?? input.ground(this.world.x,this.world.z,y);
      this.nextHeight = Math.abs(predicted-y)<.85 ? clamp(predicted,y-.39,y+.39) : y;
      if(!input.platform&&!input.medium) {
        // See the first riser before the controller reaches it. Subtract
        // the predicted slope so a road doesn't turn into a staircase.
        const n=this.fromNormal;
        const change=(predicted-this.from.y)*n.y+(this.world.x-this.from.x)*n.x+(this.world.z-this.from.z)*n.z;
        approach=Math.abs(change)>.13&&Math.abs(predicted-y)<.56&&this.from.y<=y+.13;
      }
    }
    const rise = this.nextHeight - this.from.y;
    // Lift behind the riser before advancing, or step out beyond the
    // leading edge before descending. The horizontal clock still ends
    // at touchdown, and both directions use the same world-space path.
    const tread=stairs ? Math.abs(rise)>.07 : approach && Math.abs(rise)>.07+.06*running;
    // Peel the heel up before advancing and finish the reach just before
    // touchdown. Otherwise the last few centimetres skim along the floor.
    const settle=.055*walking+.024*running;
    const travel=tread ? rise>0 ? smoothstep(.24,1,progress) : smoothstep(0,.76,progress)
      : settle ? smoothstep(settle,1-settle,progress) : a;
    this.world.lerp(this.from, 1-travel);
    this.yaw = this.fromYaw + a * angleDiff(this.fromYaw, this.yaw);
    if(outward) {
      this.world.x+=Math.cos(this.yaw)*outward*this.arc.height;
      this.world.z-=Math.sin(this.yaw)*outward*this.arc.height;
    }
    if(!paving)this.sample(input,y,false,clearance);
    if(paving){
      const top=Math.max(this.from.y,this.crest,this.nextHeight);
      this.world.y=this.from.y+(top-this.from.y)*smoothstep(0,.37,progress)
        +(this.nextHeight-top)*smoothstep(.58,1,progress)+clearance;
      // The actual path can move off the predicted line during a turn.
      // Guard the endpoints without following each stone in mid-flight.
      const drop=Math.min(clearance,.245*Math.abs(pitch*this.arc.pitch));
      if(typeof input.paving==='function' && this.world.y-drop<y+.10) {
        const surface=input.paving(this.world.x,this.world.z,this.yaw);
        if(surface!==undefined && Math.abs(surface-y)<.15)
          this.world.y=Math.max(this.world.y,surface+clearance);
      }
    }else if(tread){
      // Push off briskly, then ease onto the next tread. A symmetric
      // ease would need almost all the rise in the first half-cycle.
      const u=Math.min(1,(rise>0?progress:1-progress)/(approach?.32:.71));
      const through=u*(1.33+u*(.34-.67*u));
      const vertical=rise>0 ? through : 1-through;
      this.world.y=Math.max(this.world.y, this.from.y+rise*vertical)+clearance;
    }else if (rise<0 && !stairs) {
      // Redirecting a lifted boot starts above the ground. Blend that
      // height into the new arc without adding a second lift on top.
      this.world.y=Math.max(this.world.y + clearance, this.from.y + rise*smoothstep(0,.82,progress));
    } else {
      // A long stride up a continuous grade can gain more than a stair
      // riser. The sampled surface already includes that rise.
      this.world.y += clearance;
    }
    this.normal.lerp(this.fromNormal, 1-a).normalize();
    // Roll onto the toe as the heel leaves, then show the heel on approach.
    // Reverse the roll for backpedalling. The maximum pitch is bounded by
    // available clearance at the longest toe and heel, including wide boots.
    this.lift=clamp(pitch*this.arc.pitch,-4.1*clearance,7.7*clearance);
    return clearance;
  }

  local(s: Soldier, target: Vector3, c: number, sn: number) {
    const dx = this.world.x - s.pos.x, dz = this.world.z - s.pos.z;
    target.set(dx*c - dz*sn, this.world.y - s.pos.y, dz*c + dx*sn);
    const n = this.normal;
    probe.set(n.x*c - n.z*sn, n.y, n.z*c + n.x*sn);
    this.rotation.setFromUnitVectors(up, probe)
      .multiply(rotation.setFromAxisAngle(up, this.yaw - s.yaw))
      .multiply(rotation.setFromAxisAngle(right, this.lift));
  }
}

const floor = (h: number, y: number) => Math.abs(h-y) < .56 ? h : y;

function carryPoint(point:Vector3, origin:Vector3, dest:Vector3, c:number, sn:number) {
  const x=point.x-origin.x, z=point.z-origin.z;
  point.set(dest.x+c*x+sn*z, point.y+(dest.y-origin.y), dest.z+c*z-sn*x);
}

/** One instance per articulated actor. No stored references to the shared
 * render input, no allocations per probe or solver iteration. */
export class FootPlacement {
  readonly support = [new Support(), new Support()];
  readonly ascent = new StairAscent();
  facing = 0;
  private valid = false;
  private time = -Infinity;
  private moving = false;
  private lastDirX = 0;
  private lastDirZ = 0;
  private turnStep = -1;
  private catchStep = -1;
  private lastSpeed = 0;
  private transfer = 0;
  private reversing = false;
  private turning = false;
  private dodgeLead = 0;
  private caught = false;
  private platform?: Vector3;
  private readonly origin = new Vector3();
  private platformYaw = 0;

  /** Move last frame's pose with its support before measuring the rider's own
   * travel. Carry the swing origin too, so a lifting palm cannot pull the free
   * boot backwards. Switching surfaces starts fresh contacts on the new one. */
  carry(input:RigInput, previousHip:Vector3) {
    const p=input.platform, yaw=input.platformYaw ?? 0;
    let turn=0;
    if (p!==this.platform) {
      this.platform=p;
      previousHip.set(NaN,NaN,NaN);
      this.reset();
    } else if (p) {
      turn=angleDiff(this.platformYaw,yaw);
      const c=Math.cos(turn), sn=Math.sin(turn);
      carryPoint(previousHip,this.origin,p,c,sn);
      if (this.valid) {
        this.facing+=turn;
        const x=this.lastDirX, z=this.lastDirZ;
        this.lastDirX=c*x+sn*z;
        this.lastDirZ=c*z-sn*x;
        for (const foot of this.support) {
          carryPoint(foot.world,this.origin,p,c,sn);
          carryPoint(foot.from,this.origin,p,c,sn);
          foot.nextHeight+=p.y-this.origin.y;
          foot.yaw+=turn;
          foot.fromYaw+=turn;
        }
      }
    }
    if (p) this.origin.copy(p);
    this.platformYaw=yaw;
    return turn;
  }

  reset() {
    this.ascent.active=false;
    this.ascent.phaseOffset=0;
    this.valid = false;
    this.dodgeLead = 0;
    this.lastSpeed = 0;
    this.transfer = 0;
    this.catchStep = -1;
    for (const foot of this.support) {
      foot.planted = false;
      foot.rotation.identity();
    }
  }

  /** A bound has one push and one catch, independent of stride cadence. The
   * trailing sole stays behind until toe-off. The leading heel then reaches
   * into the deceleration and anchors on the actual tread, even on a turn. */
  private bound(s: Soldier, input: RigInput, feet: Vector3[], width: number, reset: boolean, radius:number) {
    const g=s.gait, p=g.dodgePhase, side=g.dodgeSide, forward=g.dodgeForward;
    if (!this.dodgeLead || reset) {
      this.dodgeLead = Math.abs(side)>.18 ? Math.sign(side) : Math.cos(s.walkPhase)>0 ? -1 : 1;
      this.caught=false;
    }
    this.facing=reset ? s.yaw : dampAngle(this.facing,s.yaw,25,input.dt);
    this.turning=false;
    this.turnStep=-1;
    this.moving=false;
    const c=Math.cos(s.yaw), sn=Math.sin(s.yaw), y=s.pos.y;
    for(let i=0;i<2;i++) {
      const foot=this.support[i], sign=i?1:-1, lead=sign===this.dodgeLead;
      const x=s.pos.x+c*sign*width, z=s.pos.z-sn*sign*width;
      const dx=foot.world.x-x, dz=foot.world.z-z;
      const reachable=!reset && foot.planted && dx*dx+dz*dz<.37*.37 && Math.abs(foot.world.y-y)<.3 &&
        sign*(dx*c-dz*sn)>-.38*width;
      const contact=lead ? p>=.72 : (p<.105 && reachable) || p>=.96;
      if (lead && this.caught && !reachable) {
        // Holding sprint can carry the root past the catch before the
        // burst has ended. Start the next swing from that exact point.
        if(foot.planted)foot.release();
        foot.world.set(x+.035*g.vx,y,z+.035*g.vz);
        foot.yaw=s.yaw-sign*.09;
        foot.swing(Math.min(1,foot.progress+input.dt*6),.13,.62,input,y);
        if(foot.constrain(x,z,c,sn,sign*width,radius)) {
          foot.sample(input,y);
          foot.world.y+=4*foot.progress*(1-foot.progress)*.13;
        }
      } else if(!contact || !reachable) {
        const release=smoothstep(lead?0:.072,lead?.25:.34,p);
        const catchUp=smoothstep(lead?.34:.54,lead?.72:.96,p);
        const lift=release*(1-catchUp);
        const reach=lead ? .27*release : -.31*lift;
        // A camera reversal changes local travel but cannot swap feet.
        const lane=sign*Math.max(.83*width,width+.044*lift+sign*side*reach);
        const depth=-forward*reach + (lead ? -.092 : .107)*lift;
        // Blend from the last moving pose before the launch foot leaves.
        const blend=reset ? 1 : Math.min(smoothstep(0,.24,p),
          10*input.dt/Math.max(.001,Math.hypot(lane-feet[i].x,depth-feet[i].z)));
        const u=feet[i].x+(lane-feet[i].x)*blend, v=feet[i].z+(depth-feet[i].z)*blend;
        foot.world.set(s.pos.x+c*u+sn*v,y,s.pos.z-sn*u+c*v);
        foot.yaw=s.yaw-sign*.09-side*.21*g.dodge;
        foot.sample(input,y,contact);
        foot.lift=(lead?.16:-.52)*lift;
        const liftY=lift*(lead?.143:.186);
        foot.world.y+=!reset && !contact && p<.32 ? Math.max(liftY,feet[i].y-4*input.dt) : liftY;
        foot.planted=contact;
        if(!contact) foot.release();
      }
      if(lead && contact)this.caught=true;
      foot.previousPhase=-1;
      foot.nextHeight=foot.world.y;
      foot.local(s,feet[i],c,sn);
    }
  }

  update(s: Soldier, input: RigInput, feet: Vector3[], width: number, stagger: number,
         kneel: number, sprint: number, spring: number, teleported: boolean, legLength: number) {
    const { dt, t } = input, g = s.gait;
    // Rebuild deck contacts from the rider's local stance as the ship moves.
    const reset = input.onDeck || !this.valid || teleported || t-this.time > .22 || t < this.time;
    // A revived actor may already be moving. Start the first stance from
    // the visible ankle instead of jumping to a mid-stride landing mark.
    const touchdown = !this.valid && !teleported && (g.landingTime===0||g.mode==='recover');
    // Once only centimetres of braking travel remain a distance-driven
    // swing can take hundreds of milliseconds to finish. Transfer to the
    // timed stop while the root decelerates, keeping the loaded heel fixed.
    const slowing = this.lastSpeed-g.speed > .35*dt;
    const stopping = slowing && ((g.speed<2.4 && g.brake>.28) || (!this.moving && g.speed<.45));
    const moving = g.active && g.rate>0 && !stopping;
    this.lastSpeed=g.speed;
    const yaw = s.yaw, c = Math.cos(yaw), sn = Math.sin(yaw);
    if (reset) {
      this.facing = yaw;
      this.turnStep = -1;
      this.catchStep = -1;
      this.transfer = 0;
      this.turning = false;
    }
    this.valid = true;
    this.time = t;
    const radius = Math.min(.50,.56*legLength);
    // Gait suppresses stride events on the last burst frame. Continue the
    // catch for that frame instead of starting an idle step during a sprint.
    if(g.mode==='dodge' || g.mode==='slide' || g.mode==='roll') {
      this.ascent.active=false;
      this.transfer=0;
      this.catchStep=-1;
    }
    if (g.mode==='dodge' || (this.dodgeLead && !moving && g.speed>.45 && !reset)) {
      this.bound(s,input,feet,width,reset,radius);
      if(g.mode!=='dodge')this.dodgeLead=0;
      return;
    }
    this.dodgeLead=0;
    if(g.mode==='slide'||g.mode==='roll') {
      // Rivet carries a small stagger out of the jump. On a sprint slide,
      // extend one heel and fold the other boot beside the low hip. Track
      // each ankle through turns instead of switching its lead mid-slide.
      this.facing=reset?yaw:dampAngle(this.facing,yaw,g.mode==='roll'?8:19,dt);
      this.moving=false;
      for(let i=0;i<2;i++) {
        const foot=this.support[i], side=i?1:-1, prior=feet[i];
        const lead=side===g.airLead, skid=s.crouch&&g.mode==='slide';
        const depth=skid?(lead?.22+.594*g.slide:.032-.09*g.slide)*legLength:
          lead?.21+.13*g.slide:-.095-.054*g.slide;
        const lane=side*Math.max(.108,width+.032+side*depth*g.lateral*.55+(skid&&!lead?.093*g.slide:0));
        const z=g.mode==='roll'?side*.125:skid?-depth*(.64+.36*Math.abs(g.forward)):-depth*g.forward;
        foot.world.set(s.pos.x+c*lane+sn*z,s.pos.y,s.pos.z-sn*lane+c*z);
        foot.track(s.pos.x+c*prior.x+sn*prior.z,s.pos.z-sn*prior.x+c*prior.z,dt*(skid?5.4:3.4));
        foot.yaw=yaw-side*(.08+.14*g.slide)-.27*g.lateral*g.slide;
        foot.lift=(skid||g.mode==='roll')&&lead?.39*g.slide:0;
        foot.sample(input,s.pos.y);
        if(foot.lift)foot.world.y+=.111*Math.sin(foot.lift);
        if(!reset&&(skid||g.mode==='roll'))foot.world.y=Math.max(foot.world.y,s.pos.y+prior.y-dt*4.5);
        foot.nextHeight=foot.world.y;
        foot.planted=true;
        foot.local(s,prior,c,sn);
      }
      return;
    }
    if (moving) {
      // Face diagonally into lateral travel while keeping the chest on aim.
      // Hysteresis prevents swapping lead legs at the pure strafe boundary.
      if (reset || !this.moving || Math.abs(g.forward) > .32) this.reversing = g.forward < -.15;
      // Turn farther into a flight of steps. On a lateral climb a wide
      // boot that centres on a tread otherwise crosses the opposite lane.
      const align=g.stairs>0?.728:.65+.10*smoothstep(3.45,5.1,g.speed);
      const bias = Math.atan2(g.lateral, Math.abs(g.forward)) * (this.reversing ? align : -align);
      this.facing = dampAngle(this.facing, yaw+bias, 16, dt);
      this.turnStep = -1;
      this.turning = false;
    } else {
      const offset = angleDiff(this.facing, yaw);
      if (Math.abs(offset) > .39) this.turning = true;
      if (this.turning) {
        this.facing += clamp(offset, -6.8*dt, 6.8*dt);
        if (Math.abs(offset) < .025) this.turning = false;
      }
    }
    const cs = Math.cos(this.facing), ss = Math.sin(this.facing);
    const preview = !g.active && input.move > .05;
    const locomotion = moving || preview;
    const duration = preview ? .5 : g.stance;
    const walking = moving && duration>=.5;
    const [left,right]=this.support;
    const holdSingle=walking && !reset && left.planted!==right.planted;
    const stride = preview ? 1.2 + sprint*.58 : g.stride;
    const swing = (moving ? smoothstep(.05, 1.7, g.speed) : input.move);
    const pace = smoothstep(1.8,4.7,g.speed);
    const boundLift = (.087 + .046*pace + sprint*.079) * Math.sqrt(spring);
    const walkLift = (.109 + .046*pace) * (.86 + .14*spring);
    const liftScale = (.65 + .35*swing) * (1-.28*kneel);
    const walk = moving && !g.stairs ? 1-smoothstep(3.45,5.1,g.speed) : 0;
    const run = moving && !g.stairs ? 1-walk : 0;
    const runLift = (.165 + .04*smoothstep(4.6,5.5,g.speed) + .07*sprint) * (.85 + .15*spring);
    const rest = locomotion ? 0 : stagger * (1-kneel);
    const base = width + rest + kneel*.043 + (moving ? Math.abs(g.lateral)*.039 : 0);
    const fx = preview ? -sn : g.vx / Math.max(.045,g.speed);
    const fz = preview ? -c : g.vz / Math.max(.045,g.speed);
    const forward=-(fx*ss+fz*cs);
    const sweep=(.012+.009*spring)*(1-.55*Math.abs(g.lateral))*(1-.4*kneel);
    // On a strafe the leading foot comes inward at release and the other
    // at touchdown. Leave room at both ends of a run for the ankle to
    // stay still while the sole leaves the floor or settles onto it.
    const lateral = moving ? (fx*cs-fz*ss)*stride*.5 : 0;
    const spread = g.stairs ? 0 : smoothstep(3.45,4.6,g.speed);
    const crossing = lateral*duration*(1-spread);
    const lateralReach = Math.abs(lateral)*(duration+.10)*spread;
    const redirect = moving && this.moving && !reset && fx*this.lastDirX + fz*this.lastDirZ < .72;
    const maxStep = reset || g.stairs>0 || preview ? Infinity : Math.max(6.3,1.32*g.speed)*dt;
    this.lastDirX = fx;
    this.lastDirZ = fz;
    if(reset || !moving || redirect)this.ascent.phaseOffset=0;
    else {
      const ease=.17*g.rate*dt;
      this.ascent.phaseOffset-=clamp(this.ascent.phaseOffset,-ease,ease);
    }
    this.ascent.active=moving && !input.platform && !input.onDeck && !redirect &&
      g.forward>.72 && kneel<.2 && this.ascent.update(s,input,this.support,width,fx,fz,reset);
    if(this.ascent.active) {
      for(let i=0;i<2;i++)this.support[i].local(s,feet[i],c,sn);
      this.moving=true;
      this.catchStep=-1;
      this.transfer=0;
      return;
    }
    if (!locomotion && !reset && this.moving) {
      // Select support before visiting either leg. Otherwise the first
      // foot can lift for a corrective step while the other is in flight.
      this.turnStep=-1;
      for(let i=0;i<2;i++) if(!this.support[i].planted) {
        this.support[i].release();
        this.turnStep=i;
      }
      if (!left.planted && !right.planted) {
        // Braking in the flight interval of a run. Bring the lower foot
        // down close to its current location, then settle the other leg.
        if(this.catchStep<0)this.catchStep=left.world.y<right.world.y?0:1;
        this.turnStep=1-this.catchStep;
      }
    }
    if(!locomotion && this.turning && left.planted && right.planted && this.turnStep<0) {
      // Open with the foot on the turning side, then let the most
      // twisted ankle catch up. Selection is independent of array order.
      const leftYaw=angleDiff(left.yaw,this.facing+.075+kneel*.09);
      const rightYaw=angleDiff(right.yaw,this.facing-.075-kneel*.09);
      if(Math.max(Math.abs(leftYaw),Math.abs(rightYaw))>.21) {
        const opening=leftYaw+rightYaw>0?0:1;
        this.turnStep=Math.abs(Math.abs(leftYaw)-Math.abs(rightYaw))<.17 ?
          opening : Math.abs(leftYaw)>Math.abs(rightYaw)?0:1;
        this.support[this.turnStep].release();
      }
    }
    for (let i = 0; i < 2; i++) {
      const foot = this.support[i], side = i ? 1 : -1;
      const previousY=foot.world.y;
      // Keep corner probes active during the first step before the root
      // crosses the riser, then return to the normal five probes.
      foot.riserTime=reset?0:g.stairs>0 || foot.treadShift>0?.28:Math.max(0,foot.riserTime-dt);
      foot.breadth=clamp(width-.01,.1,.147);
      const span=base+clamp(.078+side*crossing+lateralReach-base,0,.108);
      const lane = side * span;
      // The relaxed pose sets the heel behind the hip. Centre walking
      // support on the socket so the trailing leg has room to push off.
      const bias = .017*(1-walk*swing) + side*(rest*1.22 + kneel*(locomotion ? .06 : .209));
      const x = s.pos.x + cs*lane + ss*bias, z = s.pos.z - ss*lane + cs*bias;
      const heading = this.facing - side * (.075 + kneel*.09);
      const y = s.pos.y;
      foot.lift = 0;
      if (!locomotion) {
        const dx = x-foot.world.x, dz = z-foot.world.z;
        if (reset) {
          foot.world.set(x,y,z);
          if(touchdown) {
            // Keep the last airborne reach when braking to a standstill in
            // the air. Any remaining stagger settles via the idle steps.
            const f=feet[i];
            foot.world.set(s.pos.x+c*f.x+sn*f.z,y,s.pos.z-sn*f.x+c*f.z);
            foot.constrain(x,z,cs,ss,lane,radius);
          }
          foot.yaw = heading;
          if (input.onDeck) foot.normal.copy(up);
          else foot.sample(input, y,true);
          foot.planted = true;
        } else {
          // Finish the airborne foot first. A trailing boot may need a
          // second, smaller catch-up step; never interpolate a planted boot.
          const lost=foot.planted && !input.platform &&
            Math.abs(floor(input.ground(foot.world.x,foot.world.z,y),y)-foot.floorY)>.065;
          const tolerance=Math.max(.07,foot.treadShift+.01);
          if (this.turnStep < 0 && (lost || dx*dx+dz*dz > tolerance*tolerance || Math.abs(angleDiff(foot.yaw,heading)) > .34)) {
            this.turnStep = i;
            foot.release();
          }
          if (i === this.turnStep || !foot.planted) {
            const catchNow=this.catchStep===i;
            foot.world.set(x,y,z);
            if(catchNow) {
              foot.world.lerp(foot.from,.67);
              foot.constrain(x,z,cs,ss,lane,.75*radius);
            }
            foot.yaw = heading;
            const u = Math.min(1, foot.progress + dt * (this.turning ? 8.4 : 6.75));
            const pivot=!catchNow&&this.turning;
            foot.swing(u, catchNow?0:pivot?.062:.05, catchNow?0:.23, input, y,
              false,0,pivot?.034*side:0);
            if (u >= 1) {
              foot.sample(input,y,true);
              foot.planted = true;
              if (this.turnStep === i) this.turnStep = -1;
            }
          }
        }
      } else {
        const prior=feet[i];
        const px=s.pos.x+c*prior.x+sn*prior.z,pz=s.pos.z-sn*prior.x+c*prior.z;
        const beat=s.walkPhase/TAU+(i?0:.5)+this.ascent.phaseOffset;
        const phase=beat-Math.floor(beat);
        const landed = phase < foot.previousPhase;
        const contact = (holdSingle && foot.planted) || (phase < duration && (preview || reset || foot.planted || landed));
        // At touchdown the ankle leads the root by half the support
        // distance. Remove any distance already travelled into that phase.
        const offset = (.5*duration - phase) * stride;
        if(touchdown) {
          // The free foot has already travelled through the air. Resume the
          // swing from its current position instead of replaying toe-off.
          const f=feet[i];
          foot.world.set(s.pos.x+c*f.x+sn*f.z,y,s.pos.z-sn*f.x+c*f.z);
          foot.yaw = heading;
          foot.sample(input,y,contact);
          foot.lift=0;
          foot.planted=contact;
          if(!contact) {
            foot.release();
            foot.toeOff=phase;
          }
          foot.previousPhase=phase;
          foot.nextHeight=foot.world.y;
          foot.local(s,feet[i],c,sn);
          continue;
        }
        if (preview || reset || (contact && !foot.planted)) {
          const start = contact || preview ? offset : -.5*duration*stride;
          foot.world.set(x+fx*start,y,z+fz*start);
          foot.track(px,pz,maxStep);
          foot.constrain(x,z,cs,ss,lane,radius);
          foot.yaw = heading;
          foot.sample(input, y, contact);
          foot.planted = contact;
          if (!contact) {
            foot.release();
            foot.toeOff = duration;
          }
        }
        // Release emergency contacts on a hard reversal or an interrupted
        // start before the joint limit would drag the toe along the floor.
        const dx = foot.world.x-x, dz = foot.world.z-z;
        // Tread centring can narrow a foot's lane by a few centimetres.
        // Give that stance room to finish before asking for another step,
        // especially while the root turns into a lateral stair descent.
        const inside=foot.treadShift>0||g.stairs>0?.028:.066;
        const ahead=dx*fx+dz*fz;
        const reach=g.stairs && ahead>0 ? Math.max(radius,.45) : radius;
        const trailing = ahead < -.485 || dx*dx + dz*dz > reach*reach ||
          side*(dx*cs-dz*ss)+span<inside ||
          (ahead<0 && y-foot.world.y>.3 && dx*dx+dz*dz > .33*.33);
        if (!contact || trailing) {
          if (foot.planted || redirect || (!this.moving && !reset && !preview)) {
            foot.release();
            // A fast frame can pass both toe-off and the reach limit.
            // Count the portion already spent in swing before limiting reach.
            foot.toeOff = this.moving && !redirect ?
              clamp(duration,phase-g.rate*dt,phase) : phase;
          }
          foot.world.set(x+fx*(offset+stride),y,z+fz*(offset+stride));
          foot.yaw = heading;
          const u = Math.max(0,(phase-foot.toeOff)/(1-foot.toeOff));
          const blend=foot.riserTime>0?0:walk;
          const lift=(boundLift*(1-blend-run)+walkLift*blend+runLift*run)*liftScale;
          const clearance=foot.swing(u, lift, .64+.49*sprint, input, y, g.stairs>0 && !input.medium,
            blend,side*blend*sweep,forward,run);
          const adjusted=foot.track(px,pz,maxStep);
          // The flexed leg has room to reach past its stance limit while
          // gathering the heel. Locking to the stance disc here dragged it
          // forward with the root for the last quarter of every sprint.
          const flex=g.stairs>0 ? .155 : run*Math.min(.124,2*u);
          const clearing=g.stairs>0 && u<.24 && foot.nextHeight>foot.from.y+.07;
          if ((!clearing && foot.constrain(x,z,cs,ss,lane,radius+flex)) || adjusted) {
            const plannedY=foot.world.y;
            foot.sample(input,y);
            // Previous clearance was relative to a different tread.
            // Accumulating it on the new floor can stack a whole riser
            // every frame when the free ankle is near its lane limit.
            foot.world.y=Math.max(foot.world.y+clearance,plannedY,previousY-5.5*dt);
          }
        }
        foot.previousPhase = phase;
      }
      foot.local(s,feet[i], c, sn);
    }
    // A tight curve or reversal can bring a supporting ankle to its
    // anatomical limit before the next beat. Land the other foot early
    // instead of suspending both feet until the distance clock catches up.
    if((walking || !locomotion) && !left.planted && !right.planted) {
      if(this.catchStep<0) {
        const advance=(right.world.x-left.world.x)*fx+(right.world.z-left.world.z)*fz;
        this.catchStep=(g.stairs ? advance>0 : advance*.5>right.world.y-left.world.y)?1:0;
      }
      const foot=this.support[this.catchStep], height=foot.world.y;
      // A long frame must still show a release between separate locks.
      this.transfer+=Math.min(dt,.05);
      const weight=smoothstep(0,.062,this.transfer);
      foot.sample(input,s.pos.y,weight===1);
      foot.world.y+=Math.max(0,height-foot.world.y)*(1-weight);
      foot.lift*=1-weight;
      foot.planted=weight===1;
      foot.local(s,feet[this.catchStep],c,sn);
      if(!locomotion)this.turnStep=1-this.catchStep;
    }
    if ((!walking && locomotion) || left.planted || right.planted) {
      this.transfer=0;
      this.catchStep=-1;
    }
    this.moving = moving;
  }
}
