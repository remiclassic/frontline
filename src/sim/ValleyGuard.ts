import { angleDiff, dampAngle, yawTo } from '../core/math';
import { turnToward } from './Facing';
import { moves, type BeastEncounter } from './BeastEncounter';
import type { Match } from './Match';
import type { Soldier } from './Soldier';
import { laneDistance } from './ThornbackGuide';
import { herdMoves, type Animal, type Valley } from './Valley';

type Focus={next:number;part?:number};
const bossPart=-1;
const aimHeight=(a?:Animal)=>!a ? 3 : a.leader ? 1.55 : .74;

/** Defend the party against an active pack. The hunter decides when to
 * engage a grazing animal, close a cave or finish Thornback. */
export class ValleyGuard {
  private readonly scans=new WeakMap<Soldier,Focus>();
  constructor(private m:Match,private boss:BeastEncounter,private valley:Valley){}

  hit(s:Soldier,damage:number,part:number){
    const a=this.valley.herd[-2-part];
    if(!a?.hp)return;
    if(!s.isPlayer){
      if(a.cave)return;
      damage*=a.leader ? .22 : .28;
    }
    this.valley.hit(s,damage,part);
  }

  /** Two visible wings cover the trail and one hunter covers the rear.
   * Fall back to the player's path when a flank would run into a bog or wall. */
  formation(slot:number){
    const p=this.m.player,c=Math.cos(p.yaw),sn=Math.sin(p.yaw);
    const side=slot===1 ? -2.8 : slot===2 ? 2.8 : 0;
    const ahead=slot===3 ? -3 : 3.2;
    const x=p.pos.x+side*c-ahead*sn,z=p.pos.z-side*sn-ahead*c;
    return this.m.nav.isBlocked(x,z) ? p.pos : {x,z};
  }

  /** Match the hunter's stride, with room to make up ground lost on a
   * detour. The ordinary foot controller still handles injury, mud and slopes. */
  pace(s:Soldier,d:number){
    const stride=this.m.player.speed/this.m.pace.speed;
    // Ease into a moving post so a sustained run doesn't alternate between
    // stopping and sprinting at the arrival threshold.
    const pace=Math.min(9.1,Math.max(stride+(d-2)*1.6,d*1.55));
    return pace/s.classSpeed;
  }

  /** Return a speed while moving out of a committed lane, or zero to
   * hold just outside it. Never move a follower back in before the hit. */
  evade(s:Soldier){
    const b=s.ai!,h=this.boss;
    if(s.knockdownT>0)return 0;
    if(b.reviveTarget||b.assist&&!b.assistDone||s.dragging||s.climbing)return;
    if(h.attack==='charge'&&(h.state==='windup'&&h.progress>.12||h.state==='attack')){
      const length=moves.charge.length*(h.state==='attack'?1-h.progress:1);
      const dodge=this.sidestep(s,h,length,moves.charge.radius);
      if(dodge!==undefined)return dodge;
    }
    const part=this.scans.get(s)?.part;
    const a=part!==undefined?this.valley.herd[-2-part]:undefined;
    if(a?.hp&&a.target===s&&(a.phase==='windup'&&a.progress>.24||a.phase==='lunge')){
      const move=a.leader?herdMoves.leader:herdMoves.mini;
      const length=move.reach*(a.phase==='lunge'?1-a.progress:1);
      return this.sidestep(s,a,length,move.radius);
    }
  }
  private sidestep(s:Soldier,source:BeastEncounter|Animal,length:number,radius:number){
    const b=s.ai!,dist=laneDistance(s.pos,source.pos,source.yaw,length);
    if(dist>radius+1.55)return;
    const gap=radius+.9-dist;
    if(gap<=0)return 0;
    const c=Math.cos(source.yaw),sn=Math.sin(source.yaw);
    const offset=(s.pos.x-source.pos.x)*c-(s.pos.z-source.pos.z)*sn;
    const side=Math.abs(offset)<.1?(s.id%2?-1:1):Math.sign(offset);
    b.mx=side*c;b.mz=-side*sn;
    b.repathT=0;b.destX=1e9;b.sideT=0;
    return Math.min(6.7,2+gap*5);
  }

  aiming(s:Soldier){return this.scans.get(s)?.part!==undefined;}
  private threat(a:Animal){
    return !a.cave&&a.alert&&a.hp>0&&a.phase!=='flee'&&a.phase!=='emerge';
  }
  private sight(s:Soldier,part:number,fire=false){
    const a=this.valley.herd[-2-part],p=a?.pos??this.boss.pos;
    const x=s.pos.x,y=s.pos.y+s.eye,z=s.pos.z;
    const dx=p.x-x,dy=p.y+aimHeight(a)-y,dz=p.z-z;
    const d=Math.hypot(dx,dy,dz);
    if(d<.1)return false;
    // Use the combat trace so a ridge, another beast or a cave in front
    // invalidates the shot. Recheck at shot time as the herd moves.
    const ray=this.m.trace(s.team,x,y,z,dx/d,dy/d,dz/d,d,null,s);
    if(ray.type!=='beast'||(a?ray.part!==part:ray.part<bossPart))return false;
    if(fire)this.m.fireGun(s,x,y,z,dx/d,dy/d,dz/d);
    return true;
  }
  private choose(s:Soldier){
    let part:number|undefined,best=Infinity;
    // Spend the opening on Thornback unless a nearby boar needs stopping.
    if(this.boss.canAssist && s.dist2(this.boss)<60**2 && this.sight(s,bossPart)){
      part=bossPart;best=8**2;
    }
    for(const a of this.valley.herd){
      if(!this.threat(a))continue;
      const d=s.dist2(a);
      if(d>33**2)continue;
      const score=Math.min(d,this.m.player.dist2(a))*(a.phase==='windup'||a.phase==='lunge' ? .5 : 1);
      if(score<best&&this.sight(s,-2-a.id)){part=-2-a.id;best=score;}
    }
    return part;
  }
  /** Called after squad movement instead of the ordinary look direction.
   * Keep medical, resupply and traversal tasks in control of their actors. */
  assist(s:Soldier,dt:number){
    const b=s.ai,t=this.m.time;
    // The out-of-bandages radio request uses .001 without dressing a wound.
    const dressing=s.bleed>0&&s.bandages>0&&s.treatT>.01;
    if(!b||!this.boss.hp||this.m.over||s.state!=='alive'||s.vehicle||s.knockdownT>0||
       s.climbing||s.dragging||s.swimming||b.reviveTarget||b.assist&&!b.assistDone||dressing||
       s.slot.def.kind!=='gun'||s.dist2(this.m.player)>64**2){
      this.scans.delete(s);
      return false;
    }
    let scan=this.scans.get(s);
    if(!scan){scan={next:0};this.scans.set(s,scan);}
    if(t>=scan.next){
      scan.part=this.choose(s);
      scan.next=t+.14+.02*(s.id%4);
    }
    if(scan.part===undefined)return false;
    const a=this.valley.herd[-2-scan.part];
    if(a ? !this.threat(a) : !this.boss.canAssist){
      scan.part=undefined;scan.next=0;
      return false;
    }
    const p=a?.pos??this.boss.pos;
    const dx=p.x-s.pos.x,dz=p.z-s.pos.z;
    const yaw=yawTo(dx,dz);
    const pitch=Math.atan2(p.y+aimHeight(a)-s.pos.y-s.eye,Math.hypot(dx,dz));
    s.yaw=turnToward(s.yaw,yaw,dt,10,14);
    s.pitch=dampAngle(s.pitch,pitch,14,dt);
    if(s.cooldown>0||s.reloadT>0||t<b.pauseT||Math.abs(angleDiff(s.yaw,yaw))>.16||Math.abs(s.pitch-pitch)>.18)return true;
    if(s.slot.ammo<=0){s.reloadT=s.slot.def.reload;return true;}
    if(this.sight(s,scan.part,true)&&--b.burst<=0){
      b.burst=s.cls==='support'?3:2;
      b.pauseT=t+.74+.08*(s.id%4);
    }
    return true;
  }
}
