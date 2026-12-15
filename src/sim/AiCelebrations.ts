import { signaturesFor } from '../core/Celebrations';
import { AIState } from './AI';
import { CLASS_CHARACTER } from './CreatureMovement';
import { canCelebrate, startCelebration, stopCelebration } from './FieldCelebration';
import type { Match, Objective } from './Match';
import type { Soldier } from './Soldier';

type Feat = 'rescue' | 'capture' | 'haul' | 'streak' | 'beast' | 'wave';
interface Moment {
  actor: Soldier;
  feat: Feat;
  at: number;
  life: number;
  flag?: Objective;
  patient?: Soldier;
}

function moveFor({actor,feat}:Moment) {
  const animal=CLASS_CHARACTER[actor.cls], moves=signaturesFor(animal);
  // A medic sends the survivor a heart. A captain claims a crown at the flag.
  if(feat==='rescue')return animal==='rabbit'?'rabbit-heart':moves[0].id;
  if(feat==='capture'&&animal==='fox')return 'fox-crown';
  if(feat==='haul'&&animal==='beaver')return 'beaver-stack';
  if(feat==='beast'&&animal==='badger')return 'badger-lift';
  // A familiar flourish per soldier, independent of wardrobe unlocks and gameplay RNG.
  return moves[actor.id % moves.length].id;
}

/** A deed is an opportunity, never an order. Wait briefly for the contributor
 * to come to rest. The AI keeps making all its normal decisions throughout. */
export class AiCelebrations {
  private pending=new Map<Soldier,Moment>();
  private nextSolo=new Map<Soldier,number>();
  private lastKill=new Map<Soldier,number>();
  private waveKills=new Map<Soldier,number>();
  private next=0;
  private performing?:Moment;

  constructor(private m:Match) {
    const {ev}=m;
    ev.on('capture',({obj,team}:{obj:Objective;team:number})=>{
      if(team<0||obj.contested)return;
      const {x,z,r}=obj.def;
      for(const s of m.teams[team]){
        if((s.pos.x-x)**2+(s.pos.z-z)**2<r*r)this.offer(s,'capture',obj);
      }
    });
    ev.on('revive',({by,target})=>{
      if(by!==target)this.offer(by,'rescue',undefined,target);
    });
    ev.on('wildBank',({s,score})=>{if(score>0)this.offer(s,'haul');});
    ev.on('suppliesDelivered',({s,construction,ammo})=>{
      if(construction+ammo>=100)this.offer(s,'haul');
    });
    ev.on('hit',({attacker,beast,killed})=>{
      if(beast&&killed&&attacker)this.offer(attacker,'beast');
    });
    ev.on('kill',({attacker:s,target})=>{
      this.pending.delete(target);
      this.lastKill.delete(target);
      this.waveKills.delete(target);
      if(!s?.ai||s.zombie||s.team===target.team||s.state!=='alive')return;
      if(m.zombies){
        if(target.zombie)this.waveKills.set(s,(this.waveKills.get(s)??0)+1);
      }else{
        if(m.time-(this.lastKill.get(s)??-Infinity)<=6)this.offer(s,'streak');
        this.lastKill.set(s,m.time);
      }
    });
    ev.on('nightWave',()=>this.waveKills.clear());
    ev.on('nightBreak',()=>{
      let best:Soldier|undefined, top=0;
      for(const [s,kills] of this.waveKills)if(kills>top&&s.state==='alive'){
        best=s;top=kills;
      }
      if(best)this.offer(best,'wave');
      this.waveKills.clear();
    });
    ev.on('control',({old,player})=>{
      for(const s of [old,player]){
        stopCelebration(s);
        this.pending.delete(s);
        this.lastKill.delete(s);
        this.waveKills.delete(s);
      }
    });
  }

  private offer(s:Soldier,feat:Feat,flag?:Objective,patient?:Soldier) {
    const {time,player}=this.m;
    if(time<this.next||time<(this.nextSolo.get(s)??0)||s===player||!s.ai||s.ai.passive||
       s.zombie||s.state!=='alive'||s.dist2(player)>40**2||player.celebration)return;
    this.pending.set(s,{actor:s,feat,at:time,life:s.spawnCount,flag,patient});
  }

  private quiet({actor:s,flag,patient,life}:Moment) {
    const m=this.m,t=m.time,b=s.ai;
    if(!b||s===m.player||s.spawnCount!==life||b.passive||b.target||b.seen||b.assist||
       b.reviveTarget||b.lad||b.wait||b.journey||m.tasks.jobs.has(s)||m.hunt?.guard?.aiming(s)||
       s.suppress>0||s.hp<40||t-Math.max(b.lastSeenT,s.lastShotT,s.lastHurtT,s.suppressT)<1.25||
       !canCelebrate(s,t)||flag&&(flag.owner!==s.team||flag.contested)||patient&&patient.state!=='alive')return false;
    if(b.state!==AIState.Idle&&b.state!==AIState.Defend&&b.state!==AIState.Follow)return false;
    if(m.zombies&&m.zombies.phase!=='break')return false;
    const foes=m.frostfall?.foes(s)??m.enemiesOf(s.team);
    if(foes.some(o=>o.state==='alive'&&s.dist2(o)<18**2))return false;
    const wild=(m.frontier??m.frostfall)?.wild;
    return !wild?.beasts.some(o=>o.hp>0&&s.dist2(o)<22**2);
  }

  /** A courier at the winch normally picks a new route on the very next
   * decision. Only an idle, safe courier can linger before that next trip. */
  finishingDelivery(s:Soldier) {
    const moment=this.performing?.actor===s?this.performing:this.pending.get(s);
    return moment?.feat==='haul'&&s.ai?.state===AIState.Idle&&this.quiet(moment);
  }

  update() {
    const {time,player}=this.m;
    if(this.performing){
      const s=this.performing.actor;
      if(!s.celebration||s===player)this.performing=undefined;
      else if(!this.quiet(this.performing)){
        stopCelebration(s);
        this.performing=undefined;
      }
    }
    if(!this.pending.size)return;
    if(player.celebration||this.m.over){this.pending.clear();return;}
    let pick:Moment|undefined,best=Infinity;
    for(const [s,moment] of this.pending){
      const age=time-moment.at;
      if(age>5||s.state!=='alive'||!s.ai||s.spawnCount!==moment.life||s.lastHurtT>moment.at||
         moment.flag?.contested||moment.flag&&moment.flag.owner!==s.team){
        this.pending.delete(s);
        continue;
      }
      if(age<.45||s.celebration||s.dist2(player)>40**2||!this.quiet(moment))continue;
      // Prefer a nearby contributor in front of the player. One award clears
      // the entire group, so a crowded flag never becomes a chorus line.
      const dx=s.pos.x-player.pos.x,dz=s.pos.z-player.pos.z;
      const forward=-(dx*Math.sin(player.yaw)+dz*Math.cos(player.yaw));
      const outside=forward<.68*Math.hypot(dx,dz);
      if(outside&&moment.feat==='capture'&&age<1.5)continue;
      const rank=s.dist2(player)+(outside?400:0);
      if(rank<best){pick=moment;best=rank;}
    }
    if(!pick||!startCelebration(pick.actor,time,moveFor(pick)))return;
    this.performing=pick;
    this.pending.clear();
    this.next=time+40;
    this.nextSolo.set(pick.actor,time+120);
  }
}
