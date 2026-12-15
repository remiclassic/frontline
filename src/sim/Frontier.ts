import type { Vector3 } from 'three/webgpu';
import { GOODS, cargoMass, cargoValue, type Cargo, type Good } from '../core/FrontierGoods';
import type { Upgrades } from '../core/FrontierLedger';
import { MAP } from '../world/Layout';
import type { Match } from './Match';
import { seeded, type Verdict } from './Modes';
import type { Soldier } from './Soldier';
import type { TrailEncounter } from './TrailEncounter';
import { activeSignature } from './Signatures';
import type { Vehicle, VehicleType } from './Vehicle';
import { WildDirector, type WildBeast, type WildId } from './WildDirector';
import { FrontierField, distance2, type FrontierExit, type FrontierSite } from './FrontierField';
import { contracts, orders, PHASES, EXITS, tribute, unitValue, type FrontierOrder } from './FrontierRules';
export type { FrontierExit, FrontierSite } from './FrontierField';

type Carrier=Soldier|Vehicle;
const trophies:Record<Exclude<WildId,'razorbug'>,Cargo>={
  stonemaw:{fragment:3,heart:1,amber:2},thornback:{hide:2,tusk:1,bark:2},
  ironclaw:{shell:2,claw:1},frostfang:{crystal:3,hide:2},stormwing:{silk:3,amber:2},
  burrower:{chitin:1,ore:1},broodmother:{resin:4,heart:1,shell:2},tidebreaker:{pearl:5,fragment:2,heart:1},
  spitter:{resin:2,herbs:2},nightstalker:{hide:2,bark:3},worldbreaker:{heart:2,fragment:4,relic:1}
};
const capacities:Record<VehicleType,number>={atv:80,rover:200,medic:200,apc:400,tank:80,truck:1500,heli:800,boat:1000};

function transfer(from:Cargo,to:Cargo,limit=Infinity){
  let remaining=limit-cargoMass(to);
  for(const good of Object.keys(from) as Good[]){
    const n=Math.min(from[good]!,Math.floor(remaining/GOODS[good].kg));
    if(n<=0)continue;
    remaining-=n*GOODS[good].kg;
    to[good]=(to[good]??0)+n;
    if(!(from[good]!-=n))delete from[good];
  }
}

/** Logical cargo belongs to a particular body or hull until a handoff
 * completes. Only the two banks are ever passed to persistent storage. */
export class Frontier extends FrontierField {
  readonly wild:WildDirector;
  trail?:TrailEncounter;
  landmark(x:number,z:number){return this.place(x,z,2.1)}
  readonly banks:Cargo[]=[{},{}];
  readonly scores=[0,0];
  readonly bankedBy = new Map<Soldier,number>();
  readonly keeps=[100,100];
  readonly seen=new Set<string>();
  readonly kills:Record<string,number>={};
  readonly contracts;
  readonly carried=new Map<Carrier,Cargo>();
  readonly runners=new Set<Soldier>();
  private deliveries=new Map<Soldier,{exit:FrontierExit,progress:number}>();
  private jobs=new Map<Soldier,{site:FrontierSite,until:number,work:number}>();
  private fieldTick=0;
  private clock=0;
  private boardedAt:FrontierExit|null=null;
  private readonly originalDuration;
  phase=0;
  private nightfall=false;
  evac=false;
  boarding=0;
  extracted=false;
  personal=0;
  freight=[0,0];
  gathering:FrontierSite|null=null;
  gather=0;
  constructor(m:Match,order:FrontierOrder,readonly bonus:Upgrades={pack:0,vehicle:0,harvest:1,resist:1}){
    super(m,order,seeded(m.seed||Math.floor(Math.random()*0x7fffffff)));
    this.originalDuration=m.duration;
    this.contracts=contracts(order,this.rand);
    // One courier per field squad on either side. The command squads can
    // operate independently, so the human is never replacing a courier.
    for(const team of m.teams){
      for(const s of team)if(s.squad>0&&team.find(q=>q.squad===s.squad)===s)this.runners.add(s);
    }
    this.wild=new WildDirector(m,{
      difficulty:order.difficulty,mode:order.mode,population:order.population,
      phase:()=>this.phase,dens:this.sites.filter(q=>q.kind==='nest').map(q=>q.pos),
      onKill:(b,killer)=>this.trophies(b,killer),
      onCue:(cue,beast)=>m.ev.emit('wildCue',{cue,beast})
    });
    m.ev.on('dead',({target}:{target:Soldier})=>{
      this.spill(target);this.jobs.delete(target);this.deliveries.delete(target);
      if(target.isPlayer)this.cancelGather();
    });
    m.ev.on('vehicleDestroyed',(v:Vehicle)=>{
      this.spill(v);
      this.dropAt(v.pos,'parts',2);
    });
    m.ev.on('enterVehicle',({s,v}:{s:Soldier,v:Vehicle})=>{
      if(s.state!=='alive'||m.over)return;
      const bag=this.cargo(s),before=cargoMass(bag);
      transfer(bag,this.cargo(v),this.capacity(v));
      if(s.isPlayer){
        this.cancelGather();
        const moved=before-cargoMass(bag);
        if(moved)m.notice(moved+' kg stowed · Bring this vehicle to extraction',true);
      }
    });
  }

  get xp(){
    const c=this.banks[this.m.player.team];
    if(!this.personal)return 0;
    return (this.extracted?25:0)+this.contracts.reduce((n,q)=>n+(q.amount(c)>=q.target?q.xp:0),0);
  }
  cargo(c:Carrier){
    let bag=this.carried.get(c);
    if(!bag){bag={};this.carried.set(c,bag);}
    return bag;
  }
  capacity(c:Carrier){
    if('spec' in c)return (c.variant==='airship'?2500:c.variant==='train'?5000:capacities[c.type])+
      (c.team===this.m.player.team?this.bonus.vehicle:0)+(this.m.fleet?.freight(c)??0);
    return (c.cls==='support'?40:20)+(c.isPlayer?this.bonus.pack+(c.loot?.base.carry??0):0)+(activeSignature(this.m,c)==='stonemaw'?10:0);
  }
  load(s:Soldier){
    return this.value(this.cargo(s))+(s.vehicle&&s.vehicle.driver===s?this.value(this.cargo(s.vehicle)):0);
  }
  /** A titan heart broadcasts its location until banked. Teams can escort
   * its carrier or give chase, even if the heart changes vehicles. */
  heartCarrier(){
    for(const [carrier,c] of this.carried)if(c.heart)return carrier;
  }
  value(bag:Cargo){
    if(this.order.mode==='resource')return cargoValue(bag);
    let score=0;
    for(const key in bag){
      const id=key as Good;
      score+=this.price(id)*(bag[id]??0);
    }
    return score;
  }
  private price(id:Good){
    return unitValue(this.order.mode,id,this.nightfall);
  }
  priority(q:FrontierSite,team:number){
    const mode=this.order.mode,bank=this.banks[team];
    if(mode==='royal'&&(bank[q.good]||((q.good==='heart'||q.good==='fragment')&&(bank.heart||bank.fragment))))return false;
    return orders[mode].includes(q.good);
  }
  spill(c:Carrier){
    const bag=this.cargo(c);
    for(const key of Object.keys(bag) as Good[])this.dropAt(c.pos,key,bag[key]!);
    this.carried.delete(c);
  }
  private trophies(b:WildBeast,killer:Soldier){
    if(this.m.over)return;
    if(killer.isPlayer)this.kills[b.id]=(this.kills[b.id]??0)+1;
    const prizes:Cargo=b.id==='razorbug'?(this.rand()<.33?{resin:1}:{chitin:1}):trophies[b.id];
    const at=b.id==='tidebreaker'?this.place(b.pos.x,Math.min(b.pos.z,216),1):b.pos;
    for(const good of Object.keys(prizes) as Good[])this.dropAt(at,good,prizes[good]!,true);
    if(prizes.heart)this.m.ev.emit('wildBulletin',{title:'Titan heart exposed',body:'Both armies can recover it · '+this.m.gridRef(at.x,at.z)});
  }

  /** The closest reachable bundle wins. A lighter neighbouring drop is
   * still selectable with a nearly full pack. */
  nearby(s:Soldier){
    let best:FrontierSite|null=null,score=Infinity;
    const free=this.capacity(s)-cargoMass(this.cargo(s));
    for(const q of this.sites){
      if(!q.count||distance2(q.pos,s.pos)>4.5**2)continue;
      const d=this.m.reachableSupply(s,q.pos.x,q.pos.y,q.pos.z,4.5);
      const g=GOODS[q.good],rank=d+(free<g.kg?100:0)-Math.min(2,g.value*.003);
      if(rank<score){best=q;score=rank;}
    }
    return best;
  }

  interact(pressed:boolean){
    const p=this.m.player;
    if(this.m.over||p.state!=='alive'||p.vehicle||p.dragging||p.climbing||p.swimming||p.knockdownT)return '';
    if(this.gathering)return 'Gathering '+GOODS[this.gathering.good].name+' · stay close';
    const pad=this.atExit(p.team,p.pos),q=this.nearby(p);
    // A pack dropped on the landing zone can still be recovered. Step
    // clear of the pack before signalling to avoid an accidental call.
    if(pad && (this.load(p)||!q&&(this.evac||this.personal))){
      if(this.load(p))return 'Securing cargo · hold '+EXITS[pad.kind];
      if(this.evac)return 'Final extraction · defend the landing zone';
      if(pressed)this.callEvac();
      return '[E] Call final extraction · ends the match';
    }
    if(!q)return '';
    const g=GOODS[q.good],qty=this.quantity(p,q);
    if(!qty){
      if(pressed)this.m.notice('Stow cargo in a vehicle or return to a friendly pad');
      return '';
    }
    if(pressed){this.gathering=q;this.gather=0;this.wild.disturb(q.pos.x,q.pos.z);}
    return '[E] Gather '+g.name+' ×'+qty+' · '+(g.kg*qty)+' kg · '+(this.price(q.good)*qty)+' value';
  }
  private cancelGather(){this.gathering=null;this.gather=0;}
  private quantity(c:Carrier,q:FrontierSite){
    const space=this.capacity(c)-cargoMass(this.cargo(c));
    // A temporary bonus can expire mid-haul. Keep collected cargo, but
    // require an unload before picking up anything beyond the current limit.
    return Math.max(0,Math.min(q.count,Math.floor(space/GOODS[q.good].kg)));
  }
  private collect(c:Carrier,q:FrontierSite){
    const n=Math.min(this.quantity(c,q),c===this.m.player?Infinity:'spec' in c?2:1);
    if(n<=0)return;
    const bag=this.cargo(c);
    q.count-=n;
    bag[q.good]=(bag[q.good]??0)+n;
    if(q.good==='heart'){
      const allied=c.team===this.m.player.team;
      this.m.ev.emit('wildBulletin',{title:allied?'Heart recovered':'Rivals have the heart',
        body:(allied?'Cover the carrier':'Intercept the carrier')+' · '+this.m.gridRef(c.pos.x,c.pos.z)});
      this.wild.disturb(c.pos.x,c.pos.z);
    }
    if(c===this.m.player){
      this.m.notice(GOODS[q.good].name+' ×'+n+' · Return to a green pad',true);
      this.m.ev.emit('wildPickup',q);
    }else this.wild.disturb(q.pos.x,q.pos.z);
  }
  private harvest(dt:number){
    const p=this.m.player,q=this.gathering;
    if(!q)return;
    if(!q.count||p.state!=='alive'||p.vehicle||p.knockdownT||p.dragging||p.swimming||p.climbing||
       !isFinite(this.m.reachableSupply(p,q.pos.x,q.pos.y,q.pos.z,4.5)))return this.cancelGather();
    this.gather+=dt/((q.kind==='drop'?.38:q.kind==='beast'?.72:1.15)*this.bonus.harvest);
    if(this.gather>=1){this.collect(p,q);this.cancelGather();}
  }

  /** Give carriers stable destinations, spreading the force across separate
   * sites. Reserving a route never removes goods from the shared field. */
  destination(s:Soldier){
    const p=s.vehicle?.pos??s.pos;
    if(this.load(s)||this.m.duration-this.m.time<32)return this.exitFor(s.team,p).pos;
    if(!this.runners.has(s)){
      if(this.order.mode==='hold'&&s.id%2===0)return this.exits[4*s.team+1].pos;
      const bearer=this.heartCarrier();
      if(bearer&&s.id%2)return bearer.pos;
      const runner=this.m.teams[s.team].find(q=>q.squad===s.squad&&this.runners.has(q)&&q.state==='alive');
      if(runner&&s.id%3!==0)return runner.pos;
      const bosses:Partial<Record<FrontierOrder['mode'],WildId>>={titan:'stonemaw',infestation:'broodmother',leviathan:'tidebreaker'};
      const prey=this.wild.beasts.find(b=>b.id===bosses[this.order.mode]&&b.hp>0)??this.wild.beasts.find(b=>b.heavy&&b.hp>0);
      const prize=this.sites.find(q=>q.count&&q.good==='heart');
      return prize?.pos??prey?.pos??this.exits[s.team*4+3].pos;
    }
    const job=this.jobs.get(s);
    if(job?.site.count&&job.until>this.m.time)return job.site.pos;
    let pick:FrontierSite|undefined,score=-Infinity;
    const occupied=new Set<FrontierSite>();
    for(const [mate,other] of this.jobs)if(mate.team===s.team&&mate!==s&&other.until>this.m.time)occupied.add(other.site);
    for(const q of this.sites){
      if(!q.count||this.gathering===q)continue;
      const d=Math.sqrt(distance2(p,q.pos));
      // Leave the opening seam for the local player on their first sortie.
      if(this.m.time<50&&s.team===this.m.player.team&&q===this.sites[4*s.team])continue;
      const g=GOODS[q.good];
      const merit=(65+Math.sqrt(q.count*g.value)*8)/(24+d)*(occupied.has(q)?.17:1)*(q.good==='heart'?4:1)*
        (this.priority(q,s.team)?3:1)*
        (job?.site===q?.12:1)*(s.vehicle&&this.m.nav.vehicleBlocked(q.pos.x,q.pos.z)?.42:1);
      if(merit>score){pick=q;score=merit;}
    }
    if(!pick)return this.exitFor(s.team,p).pos;
    this.jobs.set(s,{site:pick,until:this.m.time+65,work:0});
    return pick.pos;
  }
  private work(s:Soldier,dt:number){
    const job=this.jobs.get(s);
    if(!job||!this.runners.has(s)||this.load(s)||!job.site.count||this.gathering===job.site||s.state!=='alive'||s.dragging||
        s.ai?.reviveTarget||this.m.tasks.jobs.has(s)||s.ai?.order!=='none')return;
    const q=job.site,v=s.vehicle;
    const ready=v?v.driver===s&&Math.abs(v.speed)<1.8&&v.pos.distanceToSquared(q.pos)<8**2:
      distance2(q.pos,s.pos)<4.5**2&&isFinite(this.m.reachableSupply(s,q.pos.x,q.pos.y,q.pos.z,4.5));
    if(!ready){job.work=0;return;}
    job.work+=dt;
    if(job.work<(v?2.8:1.75))return;
    this.collect(v??s,q);
    this.jobs.delete(s);
    s.ai!.thinkT=0;
  }
  /** Cargo drivers give up a blocked approach instead of pushing against
   * a wall forever. The load stays with the vehicle until recovered. */
  courier(s:Soldier,v:Vehicle){
    const target=this.destination(s);
    const radius=this.load(s)?8:6.5;
    return {target,stop:distance2(target,v.pos)<radius**2};
  }

  private deliver(s:Soldier,dt:number){
    const v=s.vehicle;
    const pad=s.state==='alive'&&!s.knockdownT&&(!v||v.alive&&Math.abs(v.speed)<2&&v.alt<1.5)&&
      this.load(s)?this.atExit(s.team,v?.pos??s.pos):null;
    if(!pad){this.deliveries.delete(s);return;}
    let d=this.deliveries.get(s);
    if(!d||d.exit!==pad){d={exit:pad,progress:0};this.deliveries.set(s,d);}
    // Creatures slow the winch. A rival inside the ring stops it completely.
    if(!pad.contested){
      const danger=this.wild.beasts.some(b=>b.hp>0&&distance2(b.pos,pad.pos)<pad.radius**2);
      d.progress+=dt*(danger?.55:1)/(pad.kind==='lift'?2.5:pad.kind==='convoy'?3:4);
    }
    pad.progress=Math.max(pad.progress,d.progress);
    if(d.progress<1)return;
    const bank=this.banks[s.team],hadTribute=tribute(bank)===3;
    const previous=(bank.timber??0)+(bank.iron??0);
    let score=this.load(s);
    transfer(this.cargo(s),bank);
    if(v&&v.driver===s){
      this.freight[s.team]+=this.value(this.cargo(v));
      transfer(this.cargo(v),bank);
    }
    if(this.order.mode==='royal'&&!hadTribute&&tribute(bank)===3)score+=1500;
    if(this.order.mode==='hold'&&this.keeps[s.team]){
      const repair=(bank.timber??0)+(bank.iron??0)-previous;
      this.keeps[s.team]=Math.min(100,this.keeps[s.team]+repair*8);
    }
    this.scores[s.team]+=score;
    this.bankedBy.set(s,(this.bankedBy.get(s)??0)+score);
    this.deliveries.delete(s);
    this.jobs.delete(s);
    s.logistics++;s.score+=Math.ceil(score/5);
    if(s.ai)s.ai.thinkT=0;
    if(s.isPlayer){
      this.personal+=score;
      this.m.ev.emit('wildBulletin',{title:'+'+score+' secured',body:this.evac?'Defend the pad':'Go back for more or call final extraction'});
    }
    this.m.ev.emit('wildBank',{s,score});
  }
  progress(s:Soldier){return this.deliveries.get(s)?.progress??0;}

  private callEvac(){
    if(this.evac)return;
    this.m.duration=Math.min(this.m.duration,this.m.time+55);
    this.changePhase(4);
  }
  /** Run once when the forward lifts open. Both sides can reach the
   * discovery, including players who did not trigger a harvest alarm. */
  private migration(){
    if(this.order.map==='hollowlands'){
      for(const side of [-1,1])this.seam('relic',side*16,6,2);
      return 'Relics at Hollow Lodge · Watch the clearing';
    }
    if(this.order.map==='dreadmarsh'){
      for(const side of [-1,1])this.seam('pearl',side*52,182,7);
      return 'Mist lifting · Fresh pearls on the southern shore';
    }
    if(this.order.map==='emberfall'){
      for(const section of this.m.dyn.sections)if(section.kind==='rampart')this.m.damageSection(section,3);
      for(const side of [-1,1])this.seam('amber',side*48,side*14,8);
      return 'Eruption · Fire amber at the temple arches';
    }
    return 'Sky lifts open · heavy beasts roaming';
  }
  private changePhase(next:number){
    this.phase=next;
    this.evac=next===4;
    this.refreshField(next);
    const weather=next===2?(this.order.map==='emberfall'?'rain':this.order.map==='dreadmarsh'?'clear':'overcast'):
      next===4&&this.order.difficulty>=3?'rain':null;
    if(weather&&MAP.weather.allowed.includes(weather)){
      this.m.battle.weather=weather;
      this.m.ev.emit('weatherChange',weather);
    }
    if(next===3)this.seam('relic',0,0,1);
    if(this.order.mode==='night'&&!this.nightfall&&next>=2&&next<4){
      this.nightfall=true;
      this.m.ev.emit('nightfall');
      for(const x of [-120,-40,40,120])this.seam('relic',x,x*.6,2);
    }
    if(this.order.mode==='siege'){
      for(const section of this.m.dyn.sections)if((section.kind==='gate'||section.kind==='rampart'||section.kind==='parapet')&&section.id%3!==next%3)
        this.m.damageSection(section,next===4?3:1);
    }
    if(this.evac)for(const e of this.exits)this.wild.disturb(e.pos.x,e.pos.z);
    const body=next===2?this.migration():['','Convoys open · watch the nests','','Recover the heart before your rivals','Reach a green pad and defend it for 15 seconds'][next];
    this.m.ev.emit('wildBulletin',{title:PHASES[next],body});
  }
  private defend(dt:number){
    for(const team of [0,1]){
      if(!this.keeps[team])continue;
      const dock=this.exits[team*4+1];
      let power=0;
      for(const b of this.wild.beasts)if(b.hp&&distance2(b.pos,dock.pos)<20**2)power+=b.heavy?3:1;
      const guard=this.m.teams[team].filter(s=>s.state==='alive'&&s.dist2(dock)<20**2).length;
      this.keeps[team]=Math.max(0,this.keeps[team]-Math.max(0,power-guard*.5)*dt*.48);
      if(!this.keeps[team]){
        this.m.notice(team===this.m.player.team?'Your keep fell · Extract now':'Enemy keep fell · Extract now');
        this.callEvac();
      }
    }
  }
  private evacTick(dt:number){
    const m=this.m,p=m.player;
    const pad=p.state==='alive'&&(!p.vehicle||p.vehicle.alt<1.5&&Math.abs(p.vehicle.speed)<2)?
      this.atExit(p.team,p.vehicle?.pos??p.pos):null;
    if(this.boardedAt!==pad){this.boardedAt=pad;this.boarding=0;}
    if(pad){
      if(!pad.contested&&!p.knockdownT)this.boarding=Math.min(1,this.boarding+dt/15);
      pad.progress=Math.max(pad.progress,this.boarding);
      if(this.boarding>=1&&!pad.contested&&!p.knockdownT&&!this.load(p))this.extracted=true;
    }
    const left=Math.ceil(Math.min(m.duration-m.time,pad&&!pad.contested&&!p.knockdownT?(1-this.boarding)*15:Infinity));
    if(left>0&&left<=10&&left!==this.clock){this.clock=left;m.ev.emit('wildCount',left);}
  }
  update(dt:number){
    const m=this.m,remain=m.duration-m.time;
    // Count the part of the last tick that actually preceded departure.
    dt=Math.max(0,Math.min(dt,remain+dt));
    if(!dt)return;
    const fraction=m.time/this.originalDuration;
    const phase=remain<=Math.min(90,this.originalDuration*.23)?4:fraction>.65?3:fraction>.42?2:fraction>.2?1:0;
    if(phase>this.phase)this.changePhase(phase);
    this.wild.update(dt);
    if(this.order.mode==='hold')this.defend(dt);
    if(m.time>=this.fieldTick){
      this.fieldTick=m.time+.25;
      this.refreshField(this.phase);
      for(const b of this.wild.beasts)if(b.hp>0&&m.player.state==='alive'&&m.player.dist2(b)<85**2)this.seen.add(b.id);
    }
    this.harvest(dt);
    for(const e of this.exits){
      e.progress=0;
      e.contested=e.active&&m.enemyNear(e.team,e.pos.x,e.pos.z,e.radius);
    }
    for(const s of m.soldiers){
      if(s.ai)this.work(s,dt);
      this.deliver(s,dt);
    }
    this.trail?.update(dt);
    if(this.evac)this.evacTick(dt);
  }
  verdict():Verdict|null{
    const m=this.m,exhausted=m.tickets[m.player.team]<=0&&m.player.state==='dead'&&m.player.spawnCount>0;
    if(!this.extracted&&m.time<m.duration&&!exhausted)return null;
    const [a,b]=this.scores;
    if(!this.keeps[0]||!this.keeps[1]){
      const both=!this.keeps[0]&&!this.keeps[1];
      return {winner:both?-1:this.keeps[0]?0:1,reason:both?'Both keeps fell':this.extracted?'Extracted':'Keep breached'};
    }
    return {winner:a===b?-1:a>b?0:1,reason:this.extracted?'Extracted':exhausted?'Reinforcements exhausted':'Left behind'};
  }
}
