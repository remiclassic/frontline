import { TEAMS } from '../config';
import { newRunId } from '../core/FrontierSave';
import type { Match } from '../sim/Match';
import type { Soldier } from '../sim/Soldier';
import type { WildBeast } from '../sim/WildBeast';
import { HQ, MAP, MAP_HALF, OBJ_DEFS, WATER_Y } from '../world/Layout';
import { seedFor } from './Economy';
import { grantReward, previewReward, type Award } from './Rewards';
import type { Profile } from './Types';
import type { OperationRun } from './Operations';

export const DROP_LIMIT=36;
export const SERVICE_COST={healing:40,repair:160};
export const SERVICE_CAP=10;
type Point={x:number;y:number;z:number};
export type Drop=Point&{award:Award; rarity:number; label:string; distance:number};
type Receipt=ReturnType<typeof grantReward>;
type Delivery=(r:Receipt,where?:Point)=>void;

/** A match owns its drops. Loose Wild Frontiers cargo still belongs to
 * Frontier and never earns workshop resources until the player banks it. */
export class FieldDrops {
  readonly drops:Drop[]=[];
  private readonly atDrop=new WeakMap<Drop,Profile>();
  private readonly claiming=new Set<Drop>();
  readonly run=newRunId();
  private serial=0;
  private support=0;
  private service=0;
  private kills=0;
  private finished=false;
  private readonly contributors=new Map<number,number>();
  private readonly captures=new Set<number>();
  readonly risk:number;
  operation?:OperationRun;
  summary='';
  constructor(private m:Match,private profile:Profile,private deliver:Delivery,private campaign=false,
      private store?:Pick<Storage,'getItem'|'setItem'>,
      private dispatch:(task:()=>void)=>void=task=>task()){
    this.risk=m.frontier?Math.min(3,Math.ceil(m.frontier.order.difficulty/2)):
      m.zombies?({story:0,normal:1,nightmare:3})[m.zombies.difficulty]:
      m.hunt?({thornback:1,frostfang:2,stonemaw:3})[m.hunt.id]:
      m.battle.difficulty==='veteran'?2:campaign||m.battle.mode==='siege'?1:0;
    m.ev.on('kill',({attacker,target}:{attacker:Soldier|null;target:Soldier})=>{
      if(m.over||target.team===m.player.team||!m.player.spawnCount)return;
      const now=m.time,last=this.contributors.get(target.id);
      this.contributors.delete(target.id);
      if(attacker!==m.player){
        if(attacker?.team===m.player.team&&last!==undefined&&now-last<=10)this.support++;
        return;
      }
      const officer=target.cls==='leader'&&!m.zombies;
      const n=seedFor(this.run+'kill'+(++this.kills))%100;
      if(!officer&&n>=(m.zombies?15:42))return;
      this.spawn(this.award(officer?'officer':'patrol',{materialsOnly:!officer&&n%3===0}),target.pos);
    });
    m.ev.on('hurt',({attacker,target})=>{
      if(attacker===m.player&&target.team!==attacker.team)this.contributors.set(target.id,m.time);
    });
    m.ev.on('bandaged',({by,target})=>{if(by===m.player&&by!==target)this.support++;});
    // Keep fractional ticks until the debrief. Repair or healing speed,
    // frame rate and switching characters cannot create extra awards.
    m.ev.on('fieldSupport',({kind,amount}:{kind:keyof typeof SERVICE_COST;amount:number})=>{
      if (!this.finished && amount>0 && Number.isFinite(amount))
        this.service=Math.min(SERVICE_CAP,this.service+amount/SERVICE_COST[kind]);
    });
    m.ev.on('capture',({obj,team})=>{
      const p=m.player;
      if(team!==p.team||p.state!=='alive'||this.captures.has(obj.idx)||
        Math.hypot(p.pos.x-obj.def.x,p.pos.z-obj.def.z)>obj.def.r+1)return;
      this.captures.add(obj.idx);
      this.pay(this.award('capture'),p.pos);
    });
    m.ev.on('battleEvent',({event,state})=>{
      if(state==='done'&&m.player.spawnCount)this.pay(this.award(event.kind==='rescue'?'rescue':'event'),m.player.pos);
    });
    m.ev.on('wildBank',({s,score})=>{
      if(s===m.player&&score>0)this.pay(this.award('extraction',{materialsOnly:score<50}),s.pos);
    });
    m.ev.on('hit',({attacker,killed,beast}:{attacker:Soldier;killed:boolean;beast?:WildBeast})=>{
      if(!m.frontier||!beast||attacker!==m.player||!killed)return;
      const boss=['worldbreaker','tidebreaker','broodmother','stonemaw'].includes(beast.id);
      this.spawn(this.award(boss?'boss':'monster',{species:beast.id,materialsOnly:!beast.heavy&&!boss}),beast.pos);
    });
    m.ev.on('matchEnd',()=>this.finish());
    if(!m.hunt&&!m.mechs?.arena)this.hideCaches();
  }
  private award(source:Award['source'],details:Partial<Award>={}):Award {
    return {id:this.run+'-'+(++this.serial),run:this.run,source,map:this.m.battle.map,risk:this.risk,
      faction:TEAMS[this.m.player.team].faction,...details};
  }
  private pay(a:Award,where?:Point,drop?:Drop){
    this.dispatch(()=>{
      const r=grantReward(a,this.store,drop&&this.atDrop.get(drop));
      this.profile=r.profile;
      if(a.complete)this.summary=r.prize?.summary??r.message;
      if(drop){
        this.claiming.delete(drop);
        const i=this.drops.indexOf(drop);
        if(r.ok&&i>=0)this.drops.splice(i,1);
      }
      this.deliver(r,where);
    });
  }
  private hideCaches(){
    const m=this.m,doors=m.dyn.doors;
    const anchor=[...OBJ_DEFS.slice(0,5),HQ[1-m.player.team]];
    // Additional caches at building entrances and the existing field cases.
    for(let k=0;k<Math.min(3,doors.length);k++)anchor.push(doors[seedFor(this.run+k)%doors.length]);
    // Search at the accessible perimeter of bunker and ruin props. Their
    // centres often have solid collision, unlike open supply cases.
    const ruins=MAP.props.filter(q=>q.k==='bunker'||q.k==='ruin');
    for(let k=0;k<Math.min(4,ruins.length);k++)anchor.push(ruins[(seedFor(this.run)+k)%ruins.length]);
    for(const c of m.caches)anchor.push(c);
    for(const a of anchor){
      for(let n=0;n<16;n++){
        const t=seedFor(this.run+a.x)*.001+n*2.4,r=2+.5*n;
        const x=a.x+r*Math.sin(t),z=a.z+r*Math.cos(t);
        if(Math.max(Math.abs(x),Math.abs(z))>MAP_HALF-4||m.nav.isBlocked(x,z))continue;
        const y=m.terrain.heightAt(x,z);
        if(y<WATER_Y+.2||m.col.resolveCircle({x,z},.85,y,1.65,.02)||this.drops.some(q=>Math.hypot(x-q.x,z-q.z)<6))continue;
        this.spawn(this.award('cache'),{x,y,z});
        break;
      }
    }
  }
  private spawn(award:Award,pos:Point){
    if(this.drops.length>=DROP_LIMIT){
      const old=this.drops.findIndex(d=>d.rarity<3&&d.award.source!=='cache'&&!this.claiming.has(d));
      if(old<0){
        if(award.source==='boss')this.pay(award,pos);
        return;
      }
      this.drops.splice(old,1);
    }
    const item=previewReward(this.profile,award);
    const z=award.species==='tidebreaker'?Math.min(216,pos.z):pos.z;
    const y=award.species?this.m.terrain.heightAt(pos.x,z):pos.y;
    const drop={x:pos.x,y,z,award,rarity:item?.rarity??0,label:item?.name??(award.species?'Beast materials':'Salvage'),distance:Infinity};
    this.atDrop.set(drop,this.profile);
    this.drops.push(drop);
  }
  /** Limit expensive line-of-sight queries to a few metres from the player. */
  nearby(){
    const p=this.m.player;
    if(p.state!=='alive'||p.vehicle||p.swimming||p.knockdownT>0||this.m.over)return [];
    const list:Drop[]=[];
    for(const q of this.drops){
      if(Math.abs(q.x-p.pos.x)>3.5||Math.abs(q.z-p.pos.z)>3.5)continue;
      q.distance=this.m.reachableSupply(p,q.x,q.y,q.z,3.5);
      if(q.distance<Infinity)list.push(q);
    }
    return list.sort((a,b)=>b.rarity-a.rarity||a.distance-b.distance);
  }
  take(drop:Drop){
    if(this.claiming.has(drop)||!this.nearby().includes(drop))return false;
    this.claiming.add(drop);
    this.pay(drop.award,drop,drop);
    return true;
  }
  private finish(){
    const m=this.m,p=m.playerSummary();
    if(this.finished||!p.spawnCount)return;
    this.finished=true;
    // A final kill can end a Frontier match before the player can interact.
    // Deliver boss chests first, without banking any loose extraction cargo.
    for(const d of [...this.drops]){
      if(d.award.source!=='boss'||this.claiming.has(d))continue;
      this.claiming.add(d);
      this.pay(d.award,d,d);
    }
    const won=m.winner===p.team, beast=won&&m.hunt?.harvested?m.hunt:undefined;
    const boss=beast||m.zombies?.bossDefeated;
    const source=boss?'boss':this.campaign?'campaign':m.battle.mode==='siege'?'siege':'mission';
    const support=this.support+Math.floor(this.service+1e-7)+p.revives*2+p.built*2+Math.floor(p.logistics/50)+Math.floor(p.leadership/100)+p.eventsDone;
    const actionXP=Math.floor(Math.max(0,p.score)/15)+p.kills*4+p.captures*12;
    this.pay(this.award(source,{complete:true,won,support,actionXP,
      operation:this.operation&&p.team===0?{run:this.operation,battle:m.battle}:undefined,
      species:beast?.id,parts:beast?.armor.filter(hp=>hp===0).length}));
  }
}
