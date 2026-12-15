import { STAMINA } from '../config';
import { clamp, smoothstep } from '../core/math';
import type { Collider } from '../world/Colliders';
import type { CharacterId } from './CreatureMovement';
import type { FootMotion } from './FootMotion';
import type { Gait } from './Gait';
import type { Match } from './Match';
import type { Soldier } from './Soldier';

type Body = FootMotion & { velY:number };
type Face = { box:Collider; nx:number; nz:number; gap:number; width:number; depth:number };
const PULL = .46;
const REACH = .82;
const STANDOFF = .43;
const SEAM = .18;
const MIN_RADIUS = 1.1;
const MIN_WIDTH = .4;

// Look for a solid foothold beside the legs. Windowed houses, for example,
// split a full wall into separate sill, window and lintel colliders.
function foothold(c:Collider,y:number) {
  return c.y0<=y+.58 && c.y1>=y+.48 && c.y1-c.y0>=.45;
}

function surface(c:Collider, x:number, z:number, direction=0):Face|undefined {
  const dx=x-c.x, dz=z-c.z;
  if(c.kind===1) {
    if(!c.trunk && c.r<MIN_RADIUS) return;
    const d=Math.hypot(dx,dz);
    if(d>=c.r+.3 && d<=c.r+REACH)
      return {box:c,nx:dx/d,nz:dz/d,gap:d-c.r,width:c.trunk?0:2*c.r,depth:0};
    return;
  }
  const u=dx*c.c-dz*c.s, v=dx*c.s+dz*c.c;
  const a=Math.abs(u)-c.hx, b=Math.abs(v)-c.hz;
  if(Math.max(a,b)<.3 || Math.max(a,b)>REACH) return;
  const h=a>b, sign=Math.sign(h?u:v);
  // An existing run can reach just ahead onto the next panel. Never
  // extend the trailing edge of a wall or start a run over empty space.
  const overhang=h?b:a;
  if(overhang>0 && (overhang>SEAM || direction*sign*(h?-v:u)>=0))return;
  return {box:c,nx:sign*(h?c.c:c.s),nz:sign*(h?-c.s:c.c),gap:h?a:b,
    width:2*(h?c.hz:c.hx),depth:2*(h?c.hx:c.hz)};
}

/** The same collision solver as ordinary foot motion owns all displacements.
 * Contact is sampled again every frame, including when scenery is destroyed. */
export class WallTravel {
  private nearby:Collider[]=[];
  private face?:Face;
  private last?:Face;
  private used:Face[]=[];
  private pushes=0;
  private direction=0;
  private steerX=0;
  private steerZ=0;
  private elapsed=0;
  private speed=0;
  private launchY=0;
  private kickTime=Infinity;
  private climbY=0;
  private lip?:{x:number;y:number;z:number};
  private contact=false;
  private spentPull=false;
  private wallGlide=false;
  get running() {return !!this.face&&!this.lip;}
  get scrambling() {return !!this.lip;}
  get active() {return !!this.face;}
  get gliding() {return this.wallGlide;}
  // Give the pushing foot time to clear the trunk before Acorn's sharp
  // reversal response can steer immediately back into it.
  get pushing() {return this.kickTime<.11;}

  reset(g:Gait) {
    this.face=this.lip=this.last=undefined;
    this.pushes=this.used.length=0;
    this.wallGlide=this.spentPull=this.contact=g.onWall=false;
    this.kickTime=Infinity;
    g.wallForward=g.wallSide=g.wallPhase=g.wallKick=g.wallRun=g.scramble=g.ledgeHeight=0;
    g.scramblePhase=1;
  }

  private canPull(m:Match,s:Soldier,f:Face) {
    const p=s.pos,top=f.box.y1;
    if (this.spentPull || f.width<1 || f.depth<.88 || top>this.launchY+2.66 ||
        top-p.y>1.94 || top-p.y<.48) return false;
    // Check the approach, full arc above the lip and the standing spot.
    // The ceiling sweep alone cannot see a solid box spanning the end point.
    for(const d of [0,f.gap,f.gap+.56]){
      const x=p.x-f.nx*d,z=p.z-f.nz*d;
      const point={x,z};
      if(m.col.ceiling(x,z,.398,p.y+1.75,top+1.86)<top+1.86 ||
          m.col.resolveCircle(point,.398,top,1.85,0))return false;
    }
    return true;
  }

  private available(f:Face) {
    // Reject the same plane across seams in modular walls. Two genuinely
    // different pushes are possible before landing, never an endless climb.
    return this.pushes<2 && !this.used.some(prev=>prev.box===f.box ||
      (prev.box.kind===0 && f.box.kind===0 && prev.nx*f.nx+prev.nz*f.nz>.97));
  }

  private follow(old:Face,{x,y,z}:Soldier['pos']) {
    // Keep the same support until its edge, including on curved walls.
    if(foothold(old.box,y)) {
      const f=surface(old.box,x,z,this.direction);
      if(f && f.nx*old.nx+f.nz*old.nz>.9)return f;
    }
    // Shallow bends, door recesses and stacked panels share the same
    // stride and stamina charge. A sharp corner still requires a jump.
    let next:Face|undefined;
    for(const c of this.nearby) {
      if(c===old.box || !foothold(c,y))continue;
      const f=surface(c,x,z,this.direction);
      if(f && f.width>=MIN_WIDTH && f.nx*old.nx+f.nz*old.nz>.9 &&
          Math.abs(f.gap-old.gap)<=SEAM && (!next || f.gap<next.gap))next=f;
    }
    if(next)this.used.push(next);
    return next;
  }

  private kick(m:Match,s:Soldier,q:Body,f:Face,hero:CharacterId,x:number,z:number) {
    const along=this.running?this.speed:q.velX*f.nz-q.velZ*f.nx;
    const sign=this.running?this.direction:Math.sign(along);
    const parallel=sign*clamp(Math.abs(along)*.87,0,8.1);
    const push=hero==='beaver'?8.6:hero==='fox'?7.5:6.65;
    const aim=hero==='fox'?clamp((x*f.nz-z*f.nx)*2.5,-2.5,2.5):0;
    const tangent=clamp(parallel+aim,-8.4,8.4);
    q.velX=f.nx*push+f.nz*tangent;
    q.velZ=f.nz*push-f.nx*tangent;
    q.velY=4.15;
    if(!this.running){this.used.push(f);this.pushes++;}
    this.kickTime=0;
    this.face=undefined;
    this.wallGlide=hero==='owl';
    if(this.wallGlide)s.gait.relaunch();
    this.last=f;
    this.normal(s,f);
    m.exert(s,STAMINA.wallKick);
    m.ev.emit('step',{sprint:true,wet:false,surface:'wallKick'});
  }

  /** Called before ordinary air abilities so a wall contact spends exactly
   * one input. A tap away from a wall always keeps its original meaning. */
  update(m:Match,s:Soldier,q:Body,dt:number,hero:CharacterId,x:number,z:number,
      held:boolean,dodge:boolean,drop:boolean) {
    const p=s.pos;
    this.kickTime+=dt;
    this.contact=false;
    if(!s.airborne){
      this.launchY=p.y;
      this.pushes=this.used.length=0;
      this.face=this.lip=undefined;
      this.wallGlide=this.spentPull=false;
      return false;
    }
    if(drop || s.prone || s.gait.dive>.01) {
      if(this.lip)q.velY=Math.min(0,q.velY);
      this.face=this.lip=undefined;
      return false;
    }
    const canPay=(cost:number)=>!s.winded && s.stamina>=cost*m.pace.exertion;
    if(!this.face && (!(held||dodge) || this.kickTime<.16 || s.gait.airTime<.055 || q.velY< -8))return false;
    m.col.near(p.x,p.z,REACH,this.nearby);
    if(this.face) {
      const old=this.face;
      if(!this.nearby.includes(old.box)){
        if(this.lip)q.velY=Math.min(0,q.velY);
        this.face=this.lip=undefined;
        return false;
      }
      if(this.lip) {
        if(this.elapsed>=PULL) this.face=this.lip=undefined;
        return false;
      }
      const next=this.follow(old,p);
      if(!next) {
        this.face=undefined;
        return false;
      }
      if((!held || dodge) && canPay(STAMINA.wallKick)){
        this.kick(m,s,q,next,hero,x,z);
        return true;
      }
      // A bend can rotate the tangent away from a held movement key.
      // Keep following it until the player actually steers off.
      const away=this.direction*(x*next.nz-z*next.nx)<-.2 || x*next.nx+z*next.nz>.62;
      const changed=Math.hypot(x-this.steerX,z-this.steerZ)>.38;
      if(!held || this.elapsed>=(hero==='squirrel'?1.02:.66) || s.speed<1 || (away && changed))
        this.face=undefined;
      else {
        this.face=next;
        if(!away){this.steerX=x;this.steerZ=z;}
      }
      return false;
    }
    let run:Face|undefined, kick:Face|undefined, pull:Face|undefined;
    for(const c of this.nearby) {
      if(!foothold(c,p.y) || (c.trunk && hero!=='squirrel'))continue;
      const f=surface(c,p.x,p.z);
      if(!f)continue;
      const into=-x*f.nx-z*f.nz;
      if(held && into>.65 && (!pull || f.gap<pull.gap) && this.canPull(m,s,f))pull=f;
      if((!c.trunk && f.width<MIN_WIDTH) || !this.available(f))continue;
      if(dodge && (!kick || f.gap<kick.gap))kick=f;
      if(!held || c.trunk || into<-.32 || Math.abs(x*f.nz-z*f.nx)<.55)continue;
      const v=q.velX*f.nz-q.velZ*f.nx;
      if(Math.abs(v)>=4.6 && v*(x*f.nz-z*f.nx)>0 && (!run || f.gap<run.gap))run=f;
    }
    if(kick && canPay(STAMINA.wallKick)){
      this.kick(m,s,q,kick,hero,x,z);
      return true;
    }
    if(pull && canPay(STAMINA.scramble)){
      this.face=pull;
      this.elapsed=0;
      this.climbY=p.y;
      this.spentPull=true;
      this.wallGlide=false;
      this.lip={x:p.x-pull.nx*(pull.gap+.08),z:p.z-pull.nz*(pull.gap+.08),y:pull.box.y1};
      m.exert(s,STAMINA.scramble);
      m.ev.emit('vault');
    } else if(run && q.velY> -4.9 && canPay(STAMINA.wallRun)){
      const v=q.velX*run.nz-q.velZ*run.nx;
      this.face=run;
      this.used.push(run);
      this.pushes++;
      this.elapsed=s.gait.wallPhase=0;
      this.wallGlide=false;
      this.direction=Math.sign(v);
      this.steerX=x;this.steerZ=z;
      this.speed=clamp(Math.abs(v)+1,7.9,10.8);
      q.velY=clamp(q.velY,-.4,1.15);
      m.exert(s,STAMINA.wallRun);
      this.contact=true;
    }
    return false;
  }

  plan(m:Match,s:Soldier,q:Body,dt:number) {
    const f=this.face!;
    if(dt<=0){q.stepX=q.stepZ=0;return;}
    this.elapsed+=dt;
    if(this.lip) {
      const lip=this.lip, t=Math.min(1,this.elapsed/PULL);
      const height=this.climbY+(lip.y+.09-this.climbY)*(1-Math.pow(1-Math.min(1,t/.7),1.65))
        -.09*smoothstep(.7,1,t);
      const across=.51-.99*smoothstep(.56,1,t);
      const ease=t<.56?1-Math.exp(-18*dt):1;
      q.stepX=(lip.x+f.nx*across-s.pos.x)*ease;
      q.stepZ=(lip.z+f.nz*across-s.pos.z)*ease;
      q.velY=(height-s.pos.y)/dt;
      q.velX=q.stepX/dt;q.velZ=q.stepZ/dt;
    } else {
      const dist=this.direction*this.speed*dt, adhere=(STANDOFF-f.gap)*(1-Math.exp(-20*dt));
      let nx=f.nx,nz=f.nz;
      if(f.box.kind===1) {
        // Step along the arc at constant speed. The foot solver still
        // sweeps this displacement, so intervening obstacles can stop us.
        const radius=f.box.r+f.gap, angle=dist/(radius+adhere*.5);
        const c=Math.cos(angle),sn=Math.sin(angle);
        nx=f.nx*c+f.nz*sn;nz=f.nz*c-f.nx*sn;
        q.stepX=(radius+adhere)*nx-radius*f.nx;
        q.stepZ=(radius+adhere)*nz-radius*f.nz;
      } else {
        q.stepX=dist*nz+adhere*nx;q.stepZ=-dist*nx+adhere*nz;
      }
      q.velX=this.direction*nz*this.speed;q.velZ=-this.direction*nx*this.speed;
      // A low boundary wall follows the slope beneath it. Keep a short
      // clearance without lifting the runner up a cliff or over the cap.
      if(f.box.y1-s.pos.y<1.25){
        const ground=m.terrain.heightAt(s.pos.x+q.stepX,s.pos.z+q.stepZ);
        const cap=(f.box.y1-.51-s.pos.y)*14;
        q.velY=ground>s.pos.y-.65 ? clamp(Math.min(cap,(ground+.32-s.pos.y)*14),-2.4,2.4)
          : Math.min(q.velY,cap);
      }
    }
    s.gait.requestedX=q.velX;s.gait.requestedZ=q.velZ;
  }

  private normal(s:Soldier,f:Face) {
    s.gait.wallSide=-f.nx*Math.cos(s.yaw)+f.nz*Math.sin(s.yaw);
    s.gait.wallForward=f.nx*Math.sin(s.yaw)+f.nz*Math.cos(s.yaw);
  }

  finish(m:Match,s:Soldier,dt:number,dx:number,dz:number) {
    const g=s.gait,f=this.face;
    // Pose and effects use the resolved contact at the end of the arc.
    if(f)this.last=f.box.kind===1 ? surface(f.box,s.pos.x,s.pos.z)??f : f;
    if(this.last)this.normal(s,this.last);
    if(f && this.lip) {
      s.vaultPoint=this.lip;
      g.scramblePhase=Math.min(1,this.elapsed/PULL);
      g.scramble=smoothstep(0,.21,g.scramblePhase)*(1-smoothstep(.73,1,g.scramblePhase));
      g.ledgeHeight=this.lip.y-s.pos.y;
    } else { g.scramblePhase=1;g.scramble=g.ledgeHeight=0; }
    g.onWall=this.running&&s.airborne;
    if(f&&g.onWall) {
      const before=Math.floor(g.wallPhase*2);
      g.wallRun=smoothstep(0,.11,this.elapsed);
      g.wallPhase+=Math.hypot(dx,dz)/3.36;
      if(this.contact || Math.floor(g.wallPhase*2)!==before)
        m.ev.emit('step',{sprint:true,wet:false,surface:'wall'});
    } else {
      // A curved run can finish with the body facing back toward the
      // camera. Ease the pose out over a longer interval in that case.
      const unwind=this.last?.box.kind===1 ? smoothstep(0,1,g.wallSide*this.direction) : 0;
      g.wallRun=Math.max(0,g.wallRun-dt*(10-4*unwind));
    }
    g.wallKick=smoothstep(0,.075,this.kickTime)*(1-smoothstep(.11,.36,this.kickTime));
    if(!f&&!g.wallRun&&!g.wallKick&&this.kickTime>.36){
      g.wallSide=g.wallForward=0;
      this.last=undefined;
    }
    if(f||g.wallKick>0){
      const len=Math.max(.0001,Math.hypot(dx,dz));
      g.travelSide=(dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw))/len;
      g.travelForward=(-dx*Math.sin(s.yaw)-dz*Math.cos(s.yaw))/len;
    }
  }
}
