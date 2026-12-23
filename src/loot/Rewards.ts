import { targetPool } from './Legendary';
import type { FieldId } from '../core/FrontierLedger';
import type { FactionId } from '../sim/Factions';
import type { BattleConfig } from '../config';
import { settleOperation, type OperationRun } from './Operations';
import { harvestPart, harvestText } from './BeastPatterns';
import { NAMED, RARITIES, SETS } from './Catalog';
import { acquire, credit, levelOf, roll, seedFor } from './Economy';
import { commit } from './Store';
import { countedMaterial, type Cost, type Item, type Profile, type RollOptions } from './Types';

export const rewards={
  cache:     {label:'Hidden cache',xp:20,credits:20,scrap:3,min:1},
  patrol:    {label:'Patrol',xp:6,credits:8,scrap:1,min:0},
  officer:   {label:'Commander',xp:18,credits:24,scrap:3,min:1},
  capture:   {label:'Objective',xp:30,credits:30,scrap:3,min:1},
  rescue:    {label:'Rescue',xp:35,credits:40,scrap:2,min:2},
  event:     {label:'Field mission',xp:35,credits:40,scrap:3,min:2},
  monster:   {label:'Wild harvest',xp:15,credits:15,scrap:1,min:1},
  extraction:{label:'Cargo secured',xp:24,credits:25,scrap:2,min:1},
  mission:   {label:'Mission',xp:45,credits:48,scrap:4,min:1},
  siege:     {label:'Castle siege',xp:60,credits:70,scrap:5,min:2},
  campaign:  {label:'Operation',xp:60,credits:65,scrap:5,min:2},
  boss:      {label:'Boss chest',xp:100,credits:115,scrap:6,min:3},
};
type Source=keyof typeof rewards;
export interface Award {
  id:string; run?:string; source:Source; map:string; risk:number; faction:FactionId;
  species?:FieldId; parts?:number; support?:number; actionXP?:number;
  complete?:boolean; won?:boolean; materialsOnly?:boolean;
  operation?:{run:OperationRun;battle:BattleConfig};
}
const zonePools:Record<string,Partial<RollOptions>>={
  valley:{family:'assault'}, ironwood:{set:'ghost'}, frost:{set:'storm'}, alpine:{set:'fortress'},
  iron:{kind:'vehicle'}, 'titans-reach':{kind:'mech'}, kingsfall:{set:'demo'}, coast:{family:'marksman'},
  jungle:{kind:'skill'}, hollowlands:{set:'hunter'}, dust:{kind:'mod'}, reactor:{set:'engineer'},
  ravenspike:{family:'carbine'}, frostbite:{family:'sniper'}, oakheart:{set:'surgeon'}
};
function blueprint(p:Profile,id:string){
  if(p.blueprints.includes(id))return;
  p.blueprints.push(id);
  p.history.unshift('New blueprint · '+(NAMED[id]?.name??SETS[id]?.name??id));
}
/** No UI price, rolled item, XP balance or inventory is accepted from the caller.
 * A future authoritative host can issue the same award from its own match events. */
export function previewReward(p:Profile,a:Award):Item|undefined {
  if(a.materialsOnly)return;
  const {source,map,id,risk}=a;
  const n=seedFor(id+'-loot'), boss=source==='boss', high=risk>=2;
  const pool=boss?['ironfang','laststand','mercy','mountain','stormcaller']:
    source==='rescue'||(a.support??0)>=3?['mercy']:high?['mountain','stormcaller','laststand']:['laststand'];
  const owned=(k:string)=>p.collection.includes(k)||p.pending.some(i=>i.named===k);
  const unique=pool.filter(k=>!owned(k));
  const named=boss&&(a.species==='worldbreaker'||p.bosses%6===5)&&!owned('worldbreaker')?'worldbreaker':
    unique.length&&((boss&&(p.bosses%3===2||n%100<12))||
    (a.won&&n%100<(high?5:2))||(source==='rescue'&&n%100<10))?unique[n%unique.length]:undefined;
  const forced=targetPool(p.target);
  const zone=Object.hasOwn(zonePools,map)?zonePools[map]:undefined;
  const preferred=forced&&(a.complete||n%100<55)?forced:
    source==='monster'||boss&&a.species?n%2?{family:'hunt' as const}:{set:'hunter'}:
    source==='rescue'?{set:'surgeon'}:n%100<60?zone:undefined;
  const minRarity=Math.max(rewards[source].min,p.pity>=34?4:a.won?2:0);
  return roll(p,rewards[source].label+' · '+(a.species??map).replace(/[<>]/g,'').slice(0,100),id,
    {risk,minRarity,...(named?{named}:preferred)});
}
export function settleReward(p:Profile,a:Award,atDrop?:Profile){
  if(!/^[\w-]{1,120}$/.test(a.id)||a.id in Object.prototype||Object.hasOwn(p.receipts,a.id))throw Error('Reward already recorded.');
  if(a.run&&(!/^[\w-]{1,90}$/.test(a.run)||!a.id.startsWith(a.run+'-')||Object.hasOwn(p.receipts,'closed-'+a.run)))
    throw Error('Battle already settled.');
  const table=rewards[a.source],boss=a.source==='boss';
  // A find already on the ground keeps its name, level and tier. Recompute
  // from the immutable drop snapshot and assign ownership only on collection.
  let item=previewReward(atDrop??p,a);
  if(item&&atDrop){
    const signature=item.named;
    if(signature&&(p.collection.includes(signature)||p.pending.some(i=>i.named===signature)))item=previewReward(p,a);
    if(item)item.id=p.owner+'-'+p.next;
  }
  const before=levelOf(p.xp), support=Math.min(20,a.support??0);
  const xp=table.xp+Math.min(250,a.actionXP??0)+support*15+(a.won?30:0);
  const cost:Cost={scrap:table.scrap+(p.target==='scrap'?3:0),credits:table.credits+(a.won?25:0),
    tech:(a.complete||boss||a.source==='event'||a.source==='cache'?1:0)+(p.target==='tech'?1:0)};
  if(a.species||boss)cost.hide=(boss?3:1)+Math.min(3,a.parts??0);
  if(boss){
    cost.core=1+(a.risk>=3?1:0);
    cost.alloy=1;
    const patterns=['ironfang','mercy','laststand','mountain','stormcaller'];
    const next=patterns.find(k=>!p.blueprints.includes(k));
    if(next)blueprint(p,next);
    p.bosses++;
  }
  if(a.species){
    p.hunts[a.species]=(p.hunts[a.species]??0)+1;
    Object.assign(cost,harvestPart(a.species,a.risk,a.parts??0));
  }
  if(a.complete){
    p.rep[a.faction]=(p.rep[a.faction]??0)+(a.won?3:1);
    const sets=Object.keys(SETS).filter(k=>!p.blueprints.includes(k));
    if(sets.length)blueprint(p,sets[seedFor(a.id)%sets.length]);
  }
  const destination=item&&acquire(p,item,true);
  if(item){
    p.pity=item.rarity>=4?0:Math.min(34,p.pity+1);
  }
  const w=p.weekly;
  const goal=(key:'missions'|'support'|'bosses',add:number,threshold:number)=>{
    const prior=w[key];w[key]+=add;
    if(prior<threshold&&w[key]>=threshold){
      cost.alloy=(cost.alloy??0)+1;cost.credits!+=100;
      p.history.unshift('Weekly '+key+' · +1 star alloy · +100 credits');
    }
  };
  goal('missions',Number(!!a.complete),3);goal('support',support,10);goal('bosses',Number(boss),2);
  p.xp+=xp;
  credit(p,cost);
  if(a.run&&a.complete){
    // Retain one receipt per finished run, including protection against
    // stale pickups. Other tabs can still settle their own active runs.
    for(const key in p.receipts)if(key.startsWith(a.run+'-'))delete p.receipts[key];
    p.receipts['closed-'+a.run]=1;
  }else p.receipts[a.id]=1;
  const after=levelOf(p.xp);
  const suffix=destination==='stash'?' · Stashed':destination==='pending'?' · Claim in Records':
    destination==='recycled'?' · Overflow recycled':'';
  const label=item?RARITIES[item.rarity].icon+' '+item.name+suffix:'Salvage ×'+cost.scrap;
  const title=table.label+' · '+label+' · +'+xp+' XP · +'+cost.credits+' credits';
  const extra=after.level>before.level?' · Level '+after.level:after.mastery>before.mastery?' · Mastery '+after.mastery:'';
  const material=(cost.hide?' · '+cost.hide+' hide':'')+(cost.core?' · '+cost.core+' '+countedMaterial('core',cost.core).toLowerCase():'')+harvestText(cost);
  p.history.unshift(title+material+extra);
  const operation=a.operation&&settleOperation(p,a.operation.run,a.operation.battle,!!a.won);
  return {item,xp,cost,message:label+extra,summary:operation||title+material+extra};
}
export function grantReward(a:Award,store?:Pick<Storage,'getItem'|'setItem'>,atDrop?:Profile){
  let prize:ReturnType<typeof settleReward>|undefined;
  const result=commit(p=>{
    prize=settleReward(p,a,atDrop);
    return prize.message;
  },undefined,store);
  return {...result,prize:result.ok?prize:undefined};
}
