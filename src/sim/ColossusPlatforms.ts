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
  /** Held for the whole crossing, even if a passenger ahead leaves. */
  slot?:number;
  /** First and last metres of the climb meet the actual boarding point. */
  approach?:Vector3;
}
const support=(r:Rider)=>r.surface==='palm'?r.unit.palms[r.hand]:r.unit.deck;

/** Reject water, occupied ground, sharp steps, collapsed lanes and low ceilings.
 * A late obstruction or the opposing squad can invalidate an earlier landing. */
export function landing(m:Match,x:number,z:number,avoid?:Soldier,maxRadius=20,padHeight?:number) {
  for(let radius=0;radius<=maxRadius;radius+=2) {
    const n=radius===0?1:radius*3;
    for(let i=0;i<n;i++) {
      const a=i*Math.PI*2/n+radius*.82;
      const X=x+radius*Math.cos(a), Z=z+radius*Math.sin(a);
      if(Math.max(Math.abs(X),Math.abs(Z))>MAP_HALF-3 || m.nav.isBlocked(X,Z)) continue;
      const y=m.terrain.heightAt(X,Z);
      if(padHeight!==undefined && Math.abs(y-padHeight)>1.4) continue;
      if(y<WATER_Y+.2 || m.col.resolveCircle({x:X,z:Z},.51,y,1.88,.28)) continue;
      if(Math.abs(y-m.terrain.heightAt(X+1,Z))>1 || Math.abs(y-m.terrain.heightAt(X,Z+1))>1 ||
         Math.abs(y-m.terrain.heightAt(X-1,Z))>1 || Math.abs(y-m.terrain.heightAt(X,Z-1))>1) continue;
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
  locked(s:Soldier) {
    const r=this.riders.get(s);
    return r?.surface==='ladder' || !!r?.transfer;
  }
  /** The rider's own reference plane wins over static roofs, taller ships
   * and the opposite hand. A jump belongs to that plane until touchdown. */
  floor(s:Soldier):number|undefined {
    const r=this.riders.get(s);
    if(!r) return;
    if(r.transfer) return r.transfer.y;
    if(r.surface==='ladder') return this.ladderY(r);
    return support(r).y;
  }
  private ladderY(r:Rider) {
    const u=r.unit;
    const bottom=r.approach && r.up ? lerp(r.approach.y,u.ladder.y,smoothstep(0,.09,r.climb)) : u.ladder.y;
    return lerp(bottom,u.deck.y,smoothstep(.08,.78,r.climb));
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
    r.rise=s.airborne && s.state==='alive'?clamp(s.pos.y-a.y,0,4):0;
    if(r.surface==='palm') {
      this.clampPalm(r);
    } else {
      // Bevel the walkable edge around each forward console. A hard switch
      // would shove the rider (and chase camera) half a metre in one tick.
      const side=5.8+.5*smoothstep(1.15,2.25,Math.abs(r.z+6));
      r.x=clamp(r.x,-side,side);
      r.z=clamp(r.z,-15.2,15.2);
    }
    this.position(s,r);
  }
  private clampPalm(r:Rider) {
    // Leave both boots and the character's lean clear of the raised finger
    // roots, wrist and armor panels. The fingers curl outside this footprint.
    const scale=Math.min(1,5.15/(Math.hypot(r.x,r.z)||1));
    r.x=clamp(r.x*scale,-4.65,4.65);
    r.z=clamp(r.z*scale,-4.3,4.3);
  }
  private space(s:Soldier,r:Rider) {
    const x=r.x,z=r.z;
    const clear=()=>{
      for(const [q,p] of this.riders) {
        if(q===s||r.unit!==p.unit||r.surface!==p.surface||r.hand!==p.hand) continue;
        if((p.x-r.x)**2+(p.z-r.z)**2<1.12**2) return false;
      }
      return true;
    };
    if(clear()) return;
    // Spawned squads can stand at the exact same point. Resolve the overlap
    // once at boarding, never by shifting an already attached passenger.
    for(let ring=1;ring<=5;ring++) for(let i=0;i<ring*6;i++) {
      const angle=i*Math.PI/(3*ring);
      r.x=x+1.25*ring*Math.cos(angle);
      r.z=z+1.25*ring*Math.sin(angle);
      this.clampPalm(r);
      if(clear()) return;
    }
    r.x=x;r.z=z;
  }
  private position(s:Soldier,r:Rider) {
    const u=r.unit;
    if(r.transfer) { s.pos.copy(r.transfer);return; }
    if(r.surface==='ladder') {
      // Align with the opening before crossing the rail. The return path
      // ends at the same coordinates if a blocked descent reverses.
      const approach=Math.hypot(r.x+6,r.z-2);
      const travel=smoothstep(.78,1,r.climb)*(6.6+approach);
      const past=clamp((travel-6.6)/Math.max(approach,1e-6),0,1);
      localPoint(u,s.pos,lerp(-12.6+Math.min(6.6,travel),r.x,past),0,lerp(2,r.z,past));
      if(r.up && r.approach && r.climb<.09) s.pos.lerp(r.approach,1-smoothstep(0,.09,r.climb));
      s.pos.y=this.ladderY(r);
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
    for(const hand of [0,1] as const) {
      if(u.trip?.hand===hand && u.trip.phase==='withdraw') continue;
      const p=u.palms[hand];
      // Only the stationary pickup accepts a step up. A rising hand must
      // never scoop up a passerby who has not actually boarded it.
      const step=u.trip?.hand===hand && u.trip.phase==='board'?.47:0;
      if(feetY>=p.y-step && p.y>floor && (x-p.x)**2+(z-p.z)**2<6.5**2) floor=p.y;
    }
    return floor;
  }
  attach(s:Soldier,u:IronColossus,surface:Surface,hand:0|1=1) {
    const old=this.riders.get(s);
    const r:Rider={unit:u,surface,hand,x:0,z:0,rise:0,climb:0,up:!old,
      boarded:this.m.time,search:0,spawn:s.spawnCount};
    if(surface==='ladder') {
      r.climb=r.up?0:1;
      r.x=old?.x??-6;r.z=old?.z??2;
      if(r.up) r.approach=s.pos.clone();
    }
    this.riders.set(s,r);
    if(s.ai) {
      s.ai.lad=null; s.ai.vault=undefined;
      s.ai.velX=s.ai.velY=s.ai.velZ=0;
      s.ai.path.length=0;
      this.m.tasks.release(s,this.m.time);
    }
    s.airborne=s.vaulting=s.swimming=s.sprinting=false;
    s.ladder=s.vaultPoint=undefined;
    s.climbing=surface==='ladder';
    s.speed=0;
    if(surface==='palm' && !old) {
      // Retain relative footing on boarding, even with several passengers.
      s.pos.y=u.palms[hand].y;
      this.constrain(s);
      this.space(s,r);
      this.position(s,r);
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
    const r=this.riders.get(s);
    if(!r) return false;
    // Step straight off the bottom rung if the rider's own footing is safe.
    // The ladder centre is 60 cm inside the rider, behind the brass rails.
    const ground=r.surface==='ladder' ? landing(this.m,s.pos.x,s.pos.z,s,0,point.y) ??
      landing(this.m,point.x,point.z,s,4,point.y) :
      landing(this.m,s.pos.x,s.pos.z,s,6,point.y) ?? landing(this.m,point.x,point.z,s,32,point.y);
    if(!ground) return false;
    // A player jumping during release keeps their vertical motion. The
    // horizontal correction only chooses an unoccupied landing on this bank.
    const jump=s.state==='alive' && s.isPlayer && s.airborne && r.rise>0 && s.pos.y>ground.y;
    if(jump) ground.y=s.pos.y;
    this.detach(s);
    s.pos.copy(ground);
    s.airborne=jump;
    s.swimming=s.vaulting=false;
    if(s.ai) s.gait.begin(s);
    return true;
  }
  /** Cross the short loading ramp during docking. Passengers remain constrained
   * to the transition until both feet are on the destination plate. */
  ramp(u:IronColossus,t:number,boarding:boolean,hand:0|1) {
    let nextSlot=0;
    for(const r of this.riders.values()) if(r.unit===u && r.slot!==undefined) nextSlot=Math.max(nextSlot,r.slot+1);
    const underway=nextSlot>0;
    for(const [s,r] of this.riders) {
      if(r.unit!==u || r.surface!==(boarding?'palm':'deck')) continue;
      // A soldier reaching the top of the ladder after the return party
      // started crossing must wait for the next hand, not snap to midair.
      if(!boarding && r.slot===undefined && (underway || nextSlot>=9)) {
        u.trip?.passengers.delete(s);
        continue;
      }
      const slot=r.slot??=nextSlot++, side=hand===1?1:-1;
      const f=smoothstep(0,1,t);
      const row=Math.floor(slot/3);
      const targetX=boarding?2.55+row*1.35:19.15-row*1.4;
      const targetZ=-13+((slot+1)%3-1)*1.15;
      // Route through the actual rail opening. A direct diagonal from the
      // far end of the deck would cross a lamp tower and then empty space.
      const x=side*r.x+(boarding?17.5:0), z=r.z-(boarding?13:0);
      const gate=boarding?13.1:5.6;
      const approach=Math.hypot(gate-x,targetZ-z);
      const span=Math.abs(targetX-gate), travel=(approach+span)*f;
      const a=approach>1e-6?Math.min(1,travel/approach):1;
      const b=clamp((travel-approach)/Math.max(span,1e-6),0,1);
      const localX=lerp(lerp(x,gate,a),targetX,b);
      localPoint(u,r.transfer??=new Vector3(),side*localX,u.deck.y-u.pos.y+r.rise*(1-f),lerp(z,targetZ,a));
      s.airborne=s.vaulting=s.sprinting=false;
      s.speed=0;
      if(t>=1) {
        r.transfer=undefined;r.slot=undefined;
        r.surface=boarding?'deck':'palm'; r.hand=hand;
        r.x=side*(boarding?targetX:targetX-17.5);
        r.z=boarding?targetZ:targetZ+13;
        r.rise=0;
      }
    }
  }
  update(dt:number) {
    const m=this.m;
    for(const [s,r] of this.riders) {
      if(s.state==='dead'||s.vehicle||s.spawnCount!==r.spawn) { this.detach(s); continue; }
      // An incapacitated rider or one handed back to AI has no local jump
      // integrator. Settle the feet instead of retaining a suspended offset.
      if(r.rise>0 && (s.ai || s.state!=='alive') && !r.transfer) {
        r.rise=Math.max(0,r.rise-dt*6);
        s.airborne=r.rise>0;
      }
      if(r.surface==='ladder') {
        r.climb=clamp(r.climb+(r.up?1:-1)*dt/5,0,1);
        if(r.up && r.climb===1) {
          r.surface='deck'; s.climbing=false;
        } else if(!r.up && !r.climb) {
          if(this.disembark(s,r.unit.ladder)) continue;
          // The creature may have moved over water, a cliff or wreck since
          // the descent started. Do not teleport the soldier to a distant bank.
          r.up=true;
          if(s.isPlayer) m.notice('Ladder blocked · returning to deck');
        }
      }
      this.position(s,r);
      // Match samples AI gait around the entire simulation tick. Rebase
      // after applying support motion so a rider doesn't sprint in place
      // or continually trigger stair contacts on a rising hand.
      if(s.ai && !r.transfer) s.gait.begin(s);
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
