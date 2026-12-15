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

// Work in each collider's local axes. A point beyond a corner has no
// supporting face, even if it is still within arm's reach of the corner.
function surface(c:Collider, x:number, z:number, trees:boolean):Face|undefined {
  const dx=x-c.x, dz=z-c.z;
  if(c.kind===1) {
    if(!trees || !c.trunk) return;
    const d=Math.hypot(dx,dz);
    if(d>=c.r+.3 && d<=c.r+REACH) return {box:c,nx:dx/d,nz:dz/d,gap:d-c.r,width:0,depth:0};
    return;
  }
  const u=dx*c.c-dz*c.s, v=dx*c.s+dz*c.c;
  const a=Math.abs(u)-c.hx, b=Math.abs(v)-c.hz;
  if(Math.min(a,b)>0 || Math.max(a,b)<.3 || Math.max(a,b)>REACH) return;
  const h=a>b, sign=Math.sign(h?u:v);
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
  private tx=0;
  private tz=0;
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
    this.used.length=0;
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
    return this.used.length<2 && !this.used.some(prev=>prev.box===f.box ||
      (prev.box.kind===0 && f.box.kind===0 && prev.nx*f.nx+prev.nz*f.nz>.97));
  }

  private kick(m:Match,s:Soldier,q:Body,f:Face,hero:CharacterId,x:number,z:number) {
    const along=this.running?this.speed:q.velX*f.nz-q.velZ*f.nx;
    const sign=this.running?this.tx*f.nz-this.tz*f.nx:Math.sign(along);
    const parallel=sign*clamp(Math.abs(along)*.87,0,8.1);
    const push=hero==='beaver'?8.6:hero==='fox'?7.5:6.65;
    const aim=hero==='fox'?clamp((x*f.nz-z*f.nx)*2.5,-2.5,2.5):0;
    const tangent=clamp(parallel+aim,-8.4,8.4);
    q.velX=f.nx*push+f.nz*tangent;
    q.velZ=f.nz*push-f.nx*tangent;
    q.velY=4.15;
    if(!this.running)this.used.push(f);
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
      this.used.length=0;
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
      let next=surface(old.box,p.x,p.z,false);
      if(!next) {
        // Consecutive panels share a single clock and stamina cost. Recheck
        // coplanarity so reaching a corner cannot turn the runner for free.
        for(const c of this.nearby) {
          if(c===old.box || c.y0>p.y+.58 || c.y1<p.y+.95 || c.y1-c.y0<1.65)continue;
          const seam=surface(c,p.x,p.z,false);
          if(seam && seam.width>=1.65 && seam.nx*old.nx+seam.nz*old.nz>.999 &&
              Math.abs(seam.gap-old.gap)<.08){next=seam;break;}
        }
      }
      if(!next || next.nx*old.nx+next.nz*old.nz<.99 || next.box.y1<p.y+.89) {
        this.face=undefined;
        return false;
      }
      if((!held || dodge) && canPay(STAMINA.wallKick)){
        this.kick(m,s,q,next,hero,x,z);
        return true;
      }
      if(!held || this.elapsed>=(hero==='squirrel'?1.02:.66) || s.speed<1 ||
          x*this.tx+z*this.tz<-.2 || x*next.nx+z*next.nz>.62) this.face=undefined;
      else this.face=next;
      return false;
    }
    let run:Face|undefined, kick:Face|undefined, pull:Face|undefined;
    for(const c of this.nearby) {
      if(c.y0>p.y+.58 || c.y1<p.y+.48)continue;
      const f=surface(c,p.x,p.z,hero==='squirrel');
      if(!f)continue;
      const into=-x*f.nx-z*f.nz;
      if(held && into>.65 && (!pull || f.gap<pull.gap) && this.canPull(m,s,f))pull=f;
      if(c.y1<p.y+.95 || c.y1-c.y0<1.65 || !this.available(f))continue;
      if(dodge && (!kick || f.gap<kick.gap))kick=f;
      if(!held || f.width<1.65 || into<-.32 || Math.abs(x*f.nz-z*f.nx)<.55)continue;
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
      this.elapsed=s.gait.wallPhase=0;
      this.wallGlide=false;
      this.tx=run.nz*Math.sign(v);this.tz=-run.nx*Math.sign(v);
      this.speed=clamp(Math.abs(v)+1,7.9,10.8);
      q.velY=clamp(q.velY,-.4,1.15);
      m.exert(s,STAMINA.wallRun);
      this.contact=true;
    }
    return false;
  }

  plan(s:Soldier,q:Body,dt:number) {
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
      const dist=this.speed*dt, adhere=(.43-f.gap)*(1-Math.exp(-20*dt));
      q.velX=this.tx*this.speed;q.velZ=this.tz*this.speed;
      q.stepX=this.tx*dist+adhere*f.nx;q.stepZ=this.tz*dist+adhere*f.nz;
    }
    s.gait.requestedX=q.velX;s.gait.requestedZ=q.velZ;
  }

  private normal(s:Soldier,f:Face) {
    s.gait.wallSide=-f.nx*Math.cos(s.yaw)+f.nz*Math.sin(s.yaw);
    s.gait.wallForward=f.nx*Math.sin(s.yaw)+f.nz*Math.cos(s.yaw);
  }

  finish(m:Match,s:Soldier,dt:number,dx:number,dz:number) {
    const g=s.gait,f=this.face;
    if(f)this.last=f;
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
    } else g.wallRun=Math.max(0,g.wallRun-dt*10);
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
