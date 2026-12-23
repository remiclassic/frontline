import { angleDiff, dampAngle, yawTo } from '../core/math';
import { turnToward } from './Facing';
import { moves, type BeastEncounter } from './BeastEncounter';
import type { Match } from './Match';
import type { Soldier } from './Soldier';
import { laneDistance } from './ThornbackGuide';
import { herdMoves, type Animal, type Valley } from './Valley';

import { mountainMove, type MountainMinion, type MountainPack } from './MountainPack';
type Foe=Animal|MountainMinion;
type Focus={next:number;part?:number};
const bossPart=-1;

/** Defend the party against an active pack. The hunter decides when to
 * engage wildlife, clear an objective or finish the boss. */
export class ValleyGuard {
  private readonly scans=new WeakMap<Soldier,Focus>();
  constructor(private m:Match,private boss:BeastEncounter,private pack:Valley|MountainPack){}
  private get foes(){return 'members' in this.pack?this.pack.members:this.pack.herd;}
  private height(a?:Foe){
    if(!a)return this.boss.id==='stonemaw'?4.6:3;
    if(this.boss.mountain)return mountainMove(this.boss.mountain.frost,a.leader).height;
    return a.leader?1.55:.74;
  }

  hit(s:Soldier,damage:number,part:number){
    const a=this.foes[-2-part];
    if(!a?.hp)return;
    if(!s.isPlayer){
      if('cave' in a&&a.cave)return;
      damage*=a.leader ? .22 : .28;
    }
    this.pack.hit(s,damage,part);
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
    if(h.valley)for(const clod of h.valley.clods){
      if(clod.phase==='windup'&&clod.progress<.24)continue;
      const dodge=this.backAway(s,clod.target,clod.radius);
      if(dodge!==undefined)return dodge;
    }
    if(h.mountain&&(h.state==='windup'||h.state==='attack')){
      if(h.attack==='pounce'||h.attack==='slam'||h.attack==='quake'){
        const center=h.attack==='pounce'?h.target:h.pos;
        const dodge=this.backAway(s,center,moves[h.attack].radius);
        if(dodge!==undefined)return dodge;
      }else if(h.attack==='frost'&&!h.mountain.heated(s.pos)){
        const d=Math.hypot(s.pos.x-h.pos.x,s.pos.z-h.pos.z);
        if(d<moves.frost.radius+1){
          const dodge=this.sidestep(s,h,moves.frost.radius,Math.sin(moves.frost.half)*d);
          if(dodge!==undefined)return dodge;
        }
      }
    }
    const part=this.scans.get(s)?.part;
    const a=part!==undefined?this.foes[-2-part]:undefined;
    if(a?.hp&&a.target===s&&(a.phase==='windup'&&a.progress>.24||a.phase==='lunge')){
      const move=h.mountain?mountainMove(h.mountain.frost,a.leader):a.leader?herdMoves.leader:herdMoves.mini;
      if(!move.reach)return this.backAway(s,a.pos,move.radius);
      const length=move.reach*(a.phase==='lunge'?1-a.progress:1);
      return this.sidestep(s,a,length,move.radius);
    }
  }
  private backAway(s:Soldier,center:{x:number;z:number},radius:number){
    const b=s.ai!,x=s.pos.x-center.x,z=s.pos.z-center.z,d=Math.hypot(x,z);
    if(d>radius+1.5)return;
    if(d>radius+.65)return 0;
    b.mx=d?x/d:1;b.mz=d?z/d:0;
    b.repathT=0;b.destX=1e9;b.sideT=0;
    return 6.9;
  }
  private sidestep(s:Soldier,source:BeastEncounter|Foe,length:number,radius:number){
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
  private threat(a:Foe){
    return !('cave' in a&&a.cave)&&a.alert&&a.hp>0&&a.phase!=='flee'&&a.phase!=='emerge';
  }
  private sight(s:Soldier,part:number,fire=false){
    const a=this.foes[-2-part],p=a?.pos??this.boss.pos;
    const x=s.pos.x,y=s.pos.y+s.eye,z=s.pos.z;
    const dx=p.x-x,dy=p.y+this.height(a)-y,dz=p.z-z;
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
    // Prioritize the boss during an opening unless a pack member gets close.
    if(this.boss.canAssist && s.dist2(this.boss)<60**2 && this.sight(s,bossPart)){
      part=bossPart;best=8**2;
    }
    for(const a of this.foes){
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
    const a=this.foes[-2-scan.part];
    if(a ? !this.threat(a) : !this.boss.canAssist){
      scan.part=undefined;scan.next=0;
      return false;
    }
    const p=a?.pos??this.boss.pos;
    const dx=p.x-s.pos.x,dz=p.z-s.pos.z;
    const yaw=yawTo(dx,dz);
    const pitch=Math.atan2(p.y+this.height(a)-s.pos.y-s.eye,Math.hypot(dx,dz));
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
