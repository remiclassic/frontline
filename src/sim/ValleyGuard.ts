import { angleDiff, dampAngle, yawTo } from '../core/math';
import { turnToward } from './Facing';
import type { BeastEncounter } from './BeastEncounter';
import type { Match } from './Match';
import type { Soldier } from './Soldier';
import type { Animal, Valley } from './Valley';

type Focus={next:number;part?:number};
const bossPart=-1;
const aimHeight=(a?:Animal)=>!a ? 3 : a.leader ? 1.55 : .74;

/** Companions guard the party during the search. They don't start fights,
 * seal caves, or finish a leader the player has not engaged. */
export class ValleyGuard {
  private readonly scans=new WeakMap<Soldier,Focus>();
  private readonly tagged=new WeakSet<Animal>();
  constructor(private m:Match,private boss:BeastEncounter,private valley:Valley){}

  private protectedHealth(a:Animal){
    return a.leader&&!this.tagged.has(a) ? a.maxHp*.25 : 0;
  }
  hit(s:Soldier,damage:number,part:number){
    const a=this.valley.herd[-2-part];
    if(!a?.hp)return;
    if(s.isPlayer){
      if(a.leader)this.tagged.add(a);
    }else{
      if(a.cave)return;
      damage=Math.min(damage*(a.leader ? .22 : .28),a.hp-this.protectedHealth(a));
      if(damage<=0)return;
    }
    this.valley.hit(s,damage,part);
  }

  aiming(s:Soldier){return this.scans.get(s)?.part!==undefined;}
  private threat(a:Animal){
    return !a.cave&&a.alert&&a.hp>this.protectedHealth(a)&&a.phase!=='flee'&&a.phase!=='emerge';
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
    if(!b||!this.boss.hp||this.m.over||s.state!=='alive'||s.vehicle||s.knockdownT>0||
       s.climbing||s.dragging||s.swimming||b.reviveTarget||b.assist||s.treatT>0||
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
