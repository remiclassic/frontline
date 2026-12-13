import { Vector3 } from 'three/webgpu';
import { clamp, lerp, smoothstep, yawTo } from '../core/math';
import { MAP_HALF, WATER_Y } from '../world/Layout';
import type { Match } from './Match';
import type { Soldier } from './Soldier';
import type { IronColossus } from './Colossus';

/** The local coordinate system is shared by the visible machinery, contacts and
 * passengers. All frame changes use the support surface, never a velocity impulse. */
export function localPoint(u: IronColossus, out: Vector3, x:number, y:number, z:number) {
  const c=Math.cos(u.yaw), sn=Math.sin(u.yaw);
  return out.set(u.pos.x+c*x+sn*z, u.pos.y+y, u.pos.z-sn*x+c*z);
}

export function award(m:Match, by:Soldier, points:number, label:string) {
  by.score+=points;
  if(by.isPlayer) m.ev.emit('award',{points,label});
}

type Surface='deck'|'palm'|'ladder';
interface Rider {
  unit:IronColossus;
  surface:Surface;
  hand:0|1;
  x:number; z:number; rise:number;
  climb:number; up:boolean;
  boarded:number; search:number; spawn:number;
  transfer?:Vector3;
}
const support=(r:Rider)=>r.surface==='palm'?r.unit.palms[r.hand]:r.unit.deck;

/** Reject water, occupied ground, sharp steps, collapsed lanes and low ceilings.
 * A late obstruction or the opposing squad can invalidate an earlier landing. */
export function landing(m:Match,x:number,z:number,avoid?:Soldier,maxRadius=20) {
  for(let radius=0;radius<=maxRadius;radius+=2) {
    const n=radius===0?1:radius*3;
    for(let i=0;i<n;i++) {
      const a=i*Math.PI*2/n+radius*.82;
      const X=x+radius*Math.cos(a), Z=z+radius*Math.sin(a);
      if(Math.max(Math.abs(X),Math.abs(Z))>MAP_HALF-3 || m.nav.isBlocked(X,Z)) continue;
      const y=m.terrain.heightAt(X,Z);
      if(y<WATER_Y+.2 || m.col.resolveCircle({x:X,z:Z},.51,y,1.88,.28)) continue;
      if(Math.abs(y-m.terrain.heightAt(X+1,Z))>1 || Math.abs(y-m.terrain.heightAt(X,Z+1))>1) continue;
      if(m.vehicles.some(v=>v.alive && Math.hypot(v.pos.x-X,v.pos.z-Z)<v.spec.hz+1)) continue;
      if(avoid && m.soldiers.some(q=>q!==avoid && q.state!=='dead' &&
        Math.abs(q.pos.y-y)<2 && (q.pos.x-X)**2+(q.pos.z-Z)**2<1.1)) continue;
      return new Vector3(X,y,Z);
    }
  }
}

export class ColossusPlatforms {
  readonly riders=new Map<Soldier,Rider>();
  constructor(private m:Match) {
    m.ev.on('dead',({target})=>this.detach(target));
    m.ev.on('spawn',s=>this.detach(s));
  }

  /** Walking, jumping and camera orientation are owned by the normal character
   * controller. Store the displacement it resolved before the next support move. */
  constrain(s:Soldier) {
    const r=this.riders.get(s);
    if(!r) return;
    if(r.surface==='ladder' || r.transfer) { this.position(s,r); return; }
    const u=r.unit, a=support(r), c=Math.cos(u.yaw), sn=Math.sin(u.yaw);
    const dx=s.pos.x-a.x,dz=s.pos.z-a.z;
    r.x=dx*c-dz*sn;
    r.z=dx*sn+dz*c;
    r.rise=clamp(s.pos.y-a.y,0,4);
    if(r.surface==='palm') {
      const scale=Math.min(1,5.55/(Math.hypot(r.x,r.z)||1));
      r.x*=scale; r.z*=scale;
    } else {
      r.x=clamp(r.x,-6.3,6.3);
      r.z=clamp(r.z,-15.2,15.2);
    }
    this.position(s,r);
  }
  private position(s:Soldier,r:Rider) {
    const u=r.unit;
    if(r.transfer) { s.pos.copy(r.transfer);return; }
    if(r.surface==='ladder') {
      const t=smoothstep(.84,1,r.climb);
      localPoint(u,s.pos,lerp(-12.6,-6,t),0,2);
      s.pos.y=lerp(u.ladder.y,u.deck.y,Math.min(1,r.climb/.84));
      s.climbing=true;
      return;
    }
    const a=support(r), c=Math.cos(u.yaw), sn=Math.sin(u.yaw);
    s.pos.set(a.x+c*r.x+sn*r.z, a.y+r.rise, a.z-sn*r.x+c*r.z);
  }
  groundAt(u:IronColossus,x:number,z:number,feetY:number) {
    let floor=-Infinity;
    if(Math.abs(x-u.pos.x)>80 || Math.abs(z-u.pos.z)>80) return floor;
    if(feetY>=u.deck.y-.47) {
      const dx=x-u.deck.x,dz=z-u.deck.z,c=Math.cos(u.yaw),sn=Math.sin(u.yaw);
      const lx=dx*c-dz*sn, lz=dx*sn+dz*c;
      if((Math.abs(lx)<7.1 && Math.abs(lz)<16.05) ||
         (lx>6 && lx<7+u.ramp*5 && Math.abs(lz+13)<2.5)) floor=u.deck.y;
    }
    for(const p of u.palms) if(feetY>=p.y-.47 && p.y>floor && (x-p.x)**2+(z-p.z)**2<6.5**2) floor=p.y;
    return floor;
  }
  attach(s:Soldier,u:IronColossus,surface:Surface,hand:0|1=1) {
    const old=this.riders.get(s);
    const r:Rider={unit:u,surface,hand,x:0,z:0,rise:0,climb:0,up:!old,
      boarded:this.m.time,search:0,spawn:s.spawnCount};
    if(surface==='ladder') { r.climb=r.up?0:1; }
    this.riders.set(s,r);
    if(s.ai) {
      s.ai.lad=null; s.ai.vault=undefined;
      s.ai.velX=s.ai.velY=s.ai.velZ=0;
      s.ai.path.length=0;
      this.m.tasks.release(s,this.m.time);
    }
    s.airborne=s.vaulting=s.swimming=s.sprinting=false;
    s.climbing=surface==='ladder';
    s.speed=0;
    if(surface==='palm' && !old) {
      // Retain relative footing on boarding, even with several passengers.
      s.pos.y=u.palms[hand].y;
      this.constrain(s);
    } else this.position(s,r);
  }
  private detach(s:Soldier) {
    if(this.riders.delete(s)) {
      s.climbing=false;
      if(s.ai) {
        s.ai.destX=1e9; s.ai.goal=-1; s.ai.thinkT=0; s.ai.repathT=0;
        s.ai.stuckT=0; s.ai.path.length=0;
      }
    }
  }
  disembark(s:Soldier,point:Vector3) {
    const ground=landing(this.m,s.pos.x,s.pos.z,s,6) ?? landing(this.m,point.x,point.z,s,32);
    if(!ground) return false;
    this.detach(s);
    s.pos.copy(ground);
    s.airborne=s.swimming=s.vaulting=false;
    return true;
  }
  /** Cross the short loading ramp during docking. Passengers remain constrained
   * to the transition until both feet are on the destination plate. */
  ramp(u:IronColossus,t:number,boarding:boolean,hand:0|1) {
    let i=0;
    for(const [s,r] of this.riders) {
      if(r.unit!==u || r.surface!==(boarding?'palm':'deck')) continue;
      const slot=i++, side=hand===1?1:-1;
      const f=smoothstep(0,1,t);
      const targetX=boarding?side*(5-slot%3*1.8):side*17.5+slot%3*1.8-1.8;
      const targetZ=-13+Math.floor(slot/3)*2;
      const x=r.x+(boarding?side*17.5:0), z=r.z-(boarding?13:0);
      localPoint(u,r.transfer??=new Vector3(),lerp(x,targetX,f),u.deck.y-u.pos.y,lerp(z,targetZ,f));
      if(t>=1) {
        r.transfer=undefined;
        r.surface=boarding?'deck':'palm'; r.hand=hand;
        r.x=boarding?targetX:targetX-side*17.5;
        r.z=boarding?targetZ:targetZ+13;
        r.rise=0;
      }
    }
  }
  update(dt:number) {
    const m=this.m;
    for(const [s,r] of this.riders) {
      if(s.state==='dead'||s.vehicle||s.spawnCount!==r.spawn) { this.detach(s); continue; }
      if(r.surface==='ladder') {
        r.climb=clamp(r.climb+(r.up?1:-1)*dt/5,0,1);
        if(r.up && r.climb===1) {
          r.surface='deck'; r.x=-6; r.z=2; s.climbing=false;
        } else if(!r.up && !r.climb && this.disembark(s,r.unit.ladder)) continue;
      }
      this.position(s,r);
      if(s.state==='down') {
        // Protect a casualty in transit, then resume the normal medical clock
        // on deck. Never shorten first aid already given by a squadmate.
        if(r.surface==='palm' || r.transfer || (r.surface==='ladder' && r.climb>0)) {
          s.stabT=Math.max(s.stabT,m.time+1);
        }
        this.treat(s,r);
        continue;
      }
      if(s.ai && r.surface!=='ladder') this.lookout(s,r);
    }
  }
  private treat(s:Soldier,r:Rider) {
    if(this.m.time-r.boarded<2 || s.reviver) return;
    for(const [q,other] of this.riders) if(q!==s && other.unit===r.unit && q.state==='alive' &&
       q.cls==='medic' && q.pos.distanceToSquared(s.pos)<10**2) {
      this.m.revive(s,q);
      return;
    }
  }
  /** A passenger keeps their ordinary inventory and can still engage opponents.
   * Iterate perception sparingly, staggered across the transport. */
  private lookout(s:Soldier,r:Rider) {
    const m=this.m;
    if(m.time<r.search) return;
    r.search=m.time+.31+(s.id%4)*.04;
    let target:Soldier|undefined, best=115**2;
    for(const q of m.enemiesOf(s.team)) {
      if(q.state!=='alive') continue;
      const d=s.pos.distanceToSquared(q.pos);
      if(d<best) { best=d; target=q; }
    }
    if(!target || best<1 || s.cooldown>0 || s.reloadT>0) return;
    if(s.slot.def.kind!=='gun') {
      const gun=s.slots.findIndex(a=>a.def.kind==='gun');
      if(gun<0) return;
      s.cur=gun;
    }
    if(!s.slot.ammo) { s.reloadT=s.slot.def.reload; return; }
    const aim=target.pos.clone().sub(s.pos);
    aim.y+=target.bodyHeight*.5-s.eye;
    s.yaw=yawTo(aim.x,aim.z);
    s.pitch=Math.atan2(aim.y,Math.hypot(aim.x,aim.z));
    aim.x+=Math.random()*2-1; aim.z+=Math.random()*2-1; aim.y+=Math.random()-.5;
    aim.normalize();
    m.fireGun(s,s.pos.x,s.pos.y+s.eye,s.pos.z,aim.x,aim.y,aim.z);
  }
}
