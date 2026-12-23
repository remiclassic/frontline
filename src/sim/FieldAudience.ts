import { signature, signaturesFor } from '../core/Celebrations';
import { AIState } from './AI';
import { CLASS_CHARACTER } from './CreatureMovement';
import { activeCelebration, canCelebrate, startCelebration, startReaction, stopCelebration } from './FieldCelebration';
import type { Match } from './Match';
import type { Soldier } from './Soldier';

function safe(m:Match,s:Soldier) {
  if(s.suppress>0||s.hp<40||m.time-Math.max(s.lastShotT,s.lastHurtT,s.suppressT)<1.25||
     !canCelebrate(s,m.time)||m.zombies&&m.zombies.phase!=='break')return false;
  const foes=m.frostfall?.foes(s)??m.enemiesOf(s.team);
  if(foes.some(o=>o.state==='alive'&&s.dist2(o)<18**2))return false;
  const wild=(m.frontier??m.frostfall)?.wild;
  return !wild?.beasts.some(o=>o.hp>0&&s.dist2(o)<22**2);
}

/** A response and an earned solo both yield to the same duties and threats. */
export function freeToPerform(m:Match,s:Soldier) {
  const b=s.ai;
  return !!b&&s!==m.player&&!b.passive&&!b.target&&!b.seen&&!b.assist&&!b.reviveTarget&&
    !b.lad&&!b.wait&&!b.journey&&!m.tasks.jobs.has(s)&&!m.hunt?.guard?.aiming(s)&&
    (b.state===AIState.Idle||b.state===AIState.Defend||b.state===AIState.Follow)&&
    m.time-b.lastSeenT>=1.25&&safe(m,s);
}

interface Response {
  source:Soldier;
  sourceEnd:number;
  sourceLife:number;
  member:Soldier;
  memberLife:number;
  at:number;
  end:number;
}

/** Only the wheel and original award can invite an answer. There is no
 * scan for playing moves, so even a full signature duet stops at two. */
export class FieldAudience {
  private response?:Response;
  private next=0;
  private again=new Map<Soldier,number>();
  private nextDuet=0;
  private count=0;
  constructor(private m:Match,private soloReady:Map<Soldier,number>) {}

  partnerFor(source:Soldier) {
    return this.response?.source===source?this.response.member:undefined;
  }

  watching(s:Soldier) {
    return this.response?.member===s?this.response.source:undefined;
  }

  private nearby(s:Soldier,source:Soldier) {
    const d=s.dist2(source);
    return d>.6**2&&d<12**2&&Math.abs(s.pos.y-source.pos.y)<2&&
      freeToPerform(this.m,s)&&this.m.ai.los(s,source);
  }

  watch(source:Soldier,patient?:Soldier) {
    const m=this.m,t=m.time,p=m.player;
    if(this.response||t<this.next||m.over||!activeCelebration(source,t)||!safe(m,source))return;
    let member:Soldier|undefined, best=Infinity;
    for(const s of m.teams[source.team]){
      if(s===source||!s.ai||s.celebration||t<(this.again.get(s)??0)||s.dist2(p)>40**2||
        (this.soloReady.get(s)??0)>t+85||!this.nearby(s,source))continue;
      // A rescued friend gets first choice. For a player solo, favour
      // someone beside the player who can share the front-facing view.
      const dx=s.pos.x-p.pos.x,dz=s.pos.z-p.pos.z;
      const ahead=-dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw);
      const rank=s===patient?-1:s.dist2(source)+(s.squad===source.squad?0:20)+
        (source===p?Math.max(0,ahead)*6:ahead<0?48:0);
      if(rank<best){best=rank;member=s;}
    }
    if(!member)return;
    this.response={source,sourceEnd:source.celebrationUntil,sourceLife:source.spawnCount,
      member,memberLife:member.spawnCount,at:t+.62+.07*(member.id%4),end:0};
  }

  update() {
    const r=this.response;
    if(!r)return;
    const {source,member:s}=r,m=this.m,t=m.time;
    const playing=r.end>0;
    const finished=t>=r.sourceEnd;
    // Let the final clap land after a natural finish. A cancelled pose,
    // reassignment, new contact or change of control ends the exchange.
    if(m.over||source.spawnCount!==r.sourceLife||s.spawnCount!==r.memberLife||
      !finished&&(source.celebrationUntil!==r.sourceEnd||!activeCelebration(source,t))||
      finished&&!playing||!safe(m,source)||!freeToPerform(m,s)||
      (playing?s.celebrationUntil!==r.end||t>=r.end:!!s.celebration)){
      if(playing&&s!==m.player&&s.celebrationUntil===r.end)stopCelebration(s);
      this.response=undefined;
      return;
    }
    if(playing||t<r.at)return;
    if(!this.nearby(s,source)||r.sourceEnd-t<.85){
      this.response=undefined;
      return;
    }
    // Vary the beat without drawing from combat or navigation randomness.
    const duet=signature(source.celebration)&&this.count%5===2&&t>=this.nextDuet&&
      t>=(this.soloReady.get(s)??0)&&s.dist2(source)<8**2;
    let started=false;
    if(duet){
      const moves=signaturesFor(CLASS_CHARACTER[s.cls]);
      const i=(s.id+this.count)%moves.length;
      const move=moves[i].id===source.celebration?moves[(i+1)%moves.length]:moves[i];
      started=startCelebration(s,t,move.id);
      if(started){this.soloReady.set(s,t+120);this.nextDuet=t+90;}
    }else{
      const clap=source.celebration==='rabbit-heart'||source.celebration==='bow'||this.count%2===0;
      started=startReaction(s,t,clap?'clap':'cheer');
    }
    if(!started){this.response=undefined;return;}
    this.count++;
    r.end=s.celebrationUntil;
    this.next=t+12;
    this.again.set(s,t+35);
  }
}
