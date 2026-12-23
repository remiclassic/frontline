import type { ClassId } from '../config';
import {postExchange} from './FrostPost';
import {takeQuest} from '../sim/FrostQuests';
import { generateItem } from '../loot/Catalog';
import { acquire, credit, levelOf, seedFor } from '../loot/Economy';
import { commit, readLocker } from '../loot/Store';
import type { Kind, Profile } from '../loot/Types';
import { frostEntries, frostExits, frostSites, type FrostSite } from '../world/Frostfall';
import {rescueFor} from '../sim/FrostRescue';
import {changeLife,newField,newLife,residents,type CityAction,type CityContact} from './FrostLife';
import {frostPolitics,type FrostPolitics,type FrostEvent} from '../sim/FrostCity';
import {
  beastId, fieldNotes, frostGoods, FROST_CAPACITY, FROST_INSURANCE, FROST_CONTRACTS, FROST_RECOVERY_MS,
  type FrostCheckpoint, type FrostGood, type FrostItem, type FrostPos, type FrostResult, type FrostRun,
  type FrostState, type FrostStats,
} from './FrostfallSave';

export * from './FrostfallSave';
type Store=Pick<Storage,'getItem'|'setItem'>;
type Change=(state:FrostState,p:Profile)=>string;
const fresh=():FrostState=>({version:1,revision:0,runs:0,rep:0,records:[]});
const premium=(s:FrostState)=>Math.max(18,FROST_INSURANCE-s.rep)-(s.stories?.includes('paper-settle')?6:0);
const best=(items:FrostItem[])=>items.reduce((a,b)=>a.value>=b.value?a:b);
const contract=(run:FrostRun)=>FROST_CONTRACTS.find(m=>m.id===run.mission)!;
const sites=new Map(frostSites.map(site=>[site.id,site]));
const point=({x,y,z}:FrostPos)=>({x,y,z});
const stats=({time,distance,kills}:FrostStats)=>({time,distance,kills});
export type CityProgress={
  politics:FrostPolitics;events:readonly FrostEvent[];hour?:number;survived?:readonly string[];
  /** Live escort at departure. A suspended checkpoint alone cannot prove delivery. */
  rescue?:FrostPos&{id:string};
};
function delivered(run:FrostRun,p:FrostPos,escort:CityProgress['rescue']){
  if(run.stage!==1||!escort||escort.id!==run.mission)return false;
  // Mirror FrostEscape.nearby and the escort's small following allowance.
  return frostExits.some(e=>Math.abs(p.y-e.y)<1.8&&Math.hypot(p.x-e.x,p.z-e.z)<=e.route.radius&&
    Math.abs(escort.y-e.y)<=1.5&&Math.hypot(escort.x-e.x,escort.z-e.z)<=e.route.radius+2);
}
export const NIGHT_PAY=35;
// Event rewards and the simulation clock must commit together. A failed write
// leaves the events with the session for the next save or final settlement.
function applyCity(s:FrostState,account:Profile,progress?:CityProgress){
  if(!progress)return;
  const city=s.city??=newLife(),field=s.active!.field??=newField();
  city.politics=frostPolitics(progress.politics);
  for(const e of progress.events){
    if(field.events.includes(e.id))continue;
    field.events.push(e.id);
    if(field.events.length>128)field.events.shift();
    if(e.kind==='distress'&&city.residents<residents.length)city.residents++;
    city.supplies+=(e.kind==='distress'&&city.yard.includes('hall')?4:2)+(s.stories?.includes('line-trap')?1:0);
    account.credits+=20;
  }
}

// A site's first roll decides between workshop materials and equipment.
// Repeated entries weight the local stock. Gear rarity follows locker tables.
const pools:Record<FrostSite['kind'],{goods:FrostGood[],gear:Kind[]}>={
  clinic:{goods:['filter','filter','record'],gear:['skill','armor']},
  home:{goods:['enamel','filter','spool'],gear:['armor','armor','mod']},
  depot:{goods:['spool','spool','filter'],gear:['weapon','vehicle','armor']},
  shop:{goods:['enamel','filter','spool'],gear:['mod','armor','weapon']},
  relay:{goods:['record','battery','spool'],gear:['mod','skill']},
  lab:{goods:['record','battery','prism'],gear:['skill','skill','mech']},
  metro:{goods:['spool','battery','record'],gear:['weapon','vehicle']},
};

function tradeGood(id:string,good:FrostGood,note?:string):FrostItem{
  const {name,rarity,value}=frostGoods[good];
  return {id,good,name,rarity,value,note};
}
function find(owner:string,run:FrostRun,site:FrostSite):FrostItem{
  const id=run.id+'-'+site.id,seed=seedFor(owner+'-'+id),pool=pools[site.kind],note=fieldNotes[site.id];
  const n=seed>>>8;
  if(seed%100<48-site.tier*5){
    const stock:FrostGood[]=site.tier===3?[...pool.goods,'battery','prism']:pool.goods;
    return tradeGood(id,stock[n%stock.length],note);
  }
  const gear=generateItem({id,seed,source:'Frostfall · '+site.name,kind:pool.gear[n%pool.gear.length],
    level:run.level,risk:site.tier-1,minRarity:site.tier-1});
  return {id,gear,name:gear.name,rarity:gear.rarity,value:gear.value,note};
}

// Ownership is assigned here, after any intervening locker changes. The
// expedition ID and immutable roll stay in the expedition manifest.
function transfer(p:Profile,item:FrostItem){
  if(item.gear){
    const place=acquire(p,{...item.gear,id:p.owner+'-'+p.next},true);
    p.pity=item.rarity>=4?0:Math.min(34,p.pity+1);
    return place==='recycled'?'Overflow recycled':place==='pending'?'Claim in Records':place==='stash'?'Stashed':'Locker';
  }
  credit(p,{...frostGoods[item.good].cost,credits:item.value});
  return '+'+item.value+' credits and materials';
}

/** Range checks, extraction countdown and combat belong to the simulation.
 * The ledger takes site IDs and outcomes, never caller-supplied gear or prices.
 * Inventory movement and world-state changes share a single locker write. */
export class Frostfall {
  private profile:Profile;
  private save:FrostState;
  warning:string;

  constructor(private store?:Store,private now=()=>Date.now()){
    const {profile,warning}=readLocker(store);
    this.profile=profile;
    this.save=profile.frostfall??fresh();
    this.warning=warning;
  }
  get credits(){return this.profile.credits;}
  get state(){
    if(this.save.death&&this.save.death.expires<=this.now())delete this.save.death;
    return this.save;
  }
  get premium(){return premium(this.save);}
  get run(){return this.save.active;}

  private change(action:Change){
    const result=commit(p=>{
      const s=p.frostfall??=fresh();
      // Accept unrelated supply purchases. Reject stale callbacks from a
      // resumed tab, even when the UI is still looking at the same run ID.
      if(p.owner!==this.profile.owner||s.revision!==this.save.revision)
        throw Error('Frostfall changed in another tab. Reopen the expedition.');
      if(s.death&&s.death.expires<=this.now())delete s.death;
      const message=action(s,p);
      s.revision++;
      return message;
    },undefined,this.store);
    if(result.ok){
      this.profile=result.profile;
      this.save=this.profile.frostfall!;
      this.warning='';
    }
    return {ok:result.ok,message:result.message};
  }
  private during(action:(run:FrostRun,state:FrostState,p:Profile)=>string){
    return this.change((s,p)=>{
      if(!s.active)throw Error('No active expedition.');
      return action(s.active,s,p);
    });
  }
  start(mission:string,insured:boolean,entry:string,squad?:boolean,cls?:ClassId,startDark=false){
    return this.change((s,p)=>{
      if(s.active)throw Error('Resume or abandon your current expedition first.');
      if(!FROST_CONTRACTS.some(m=>m.id===mission)||!frostEntries.some(e=>e.name===entry))
        throw Error('Unknown route or contract.');
      const rescue=rescueFor(mission);
      if(rescue&&s.rescued?.includes(mission))throw Error(rescue.person+' is already safe in the New Lands.');
      if(insured){
        const price=premium(s);
        if(p.credits<price)throw Error('Insurance costs '+price+' credits.');
        p.credits-=price;
      }
      s.active={id:'ff-'+(++s.runs),level:levelOf(p.xp).level,mission,entry,insured,squad,cls,startDark:!!rescue||startDark,
        bag:[],secured:[],opened:[],stage:0};
      return 'Entering '+entry;
    });
  }
  recruit(id:string,pos:FrostPos){
    return this.during(r=>{
      const rescue=rescueFor(r.mission);
      if(!rescue||rescue.id!==id)throw Error('This rescue is not your current contract.');
      if(!(Math.abs(pos.y-rescue.y)<=.9&&Math.hypot(pos.x-rescue.x,pos.z-rescue.z)<=2.35))
        throw Error('Stand beside '+rescue.person+' on the ground floor.');
      // Safe to repeat after a crash between this write and the next
      // simulation snapshot. The first and only payout is on departure.
      r.stage=1;
      return rescue.detail;
    });
  }
  cityAction(action:CityAction,contact:CityContact){
    return this.during((_,s,p)=>changeLife(s,p,action,contact));
  }
  quest(id:string,pos:FrostPos){
    return this.during((_,s,p)=>{
      const {step,message}=takeQuest(s,id,pos);
      const reward=step.reward;
      if(!reward)return message;
      p.credits+=reward.credits;
      (s.city??=newLife()).supplies+=reward.supplies;
      return message+' · +'+reward.credits+' credits · +'+reward.supplies+' supplies · '+reward.perk;
    });
  }
  post(person:string,action:'collect'|'deliver'){
    return this.during((_,s)=>{
      const result=postExchange(s.post??={delivered:[]},person,action);
      if(result.supplies)(s.city??=newLife()).supplies+=result.supplies;
      s.rep+=result.rep;
      return result.message;
    });
  }
  checkpoint(pos:FrostPos,progress:FrostStats,hp:number,exposure=0,resume?:FrostCheckpoint['resume'],waypoint?:string,city?:CityProgress){
    return this.during((r,s,p)=>{
      applyCity(s,p,city);
      r.checkpoint={...point(pos),...stats(progress),hp,exposure,resume,waypoint,hour:city?.hour};
      return 'Expedition saved';
    });
  }
  target(){
    const r=this.run;
    if(r&&rescueFor(r.mission))return r.stage?undefined:r.mission;
    return r&&contract(r).sites.find(id=>!r.opened.includes(id));
  }
  objective(){
    const r=this.run;
    if(!r)return 'Choose a contract';
    const rescue=rescueFor(r.mission);
    if(rescue)return r.stage?'Escort '+rescue.person+' to an open exit and leave together':
      'Find '+rescue.person+' · '+rescue.building+' · Ground floor';
    const site=sites.get(this.target()??'');
    if(!site)return 'Extract to deliver the records';
    return 'Search '+site.name+' · '+r.stage+'/'+contract(r).sites.length;
  }
  preview(id:string){
    const r=this.run,site=sites.get(id);
    if(!r||!site||r.opened.includes(id))return;
    return find(this.profile.owner,r,site);
  }
  private collect(id:string,make:(run:FrostRun,p:Profile)=>FrostItem){
    return this.during((r,s,p)=>{
      if(r.opened.includes(id))throw Error('Already searched.');
      if(r.bag.length>=FROST_CAPACITY)throw Error('Pack full · Secure or discard an item');
      const item=make(r,p);
      r.opened.push(id);
      r.bag.push(item);
      if(item.note&&!s.records.includes(item.note))s.records.push(item.note);
      const stage=r.stage;
      if(contract(r).sites.includes(id))r.stage++;
      return item.name+(r.stage>stage?' · Record copied':' · Unsecured');
    });
  }
  loot(id:string){
    return this.collect(id,(r,p)=>{
      const site=sites.get(id);
      if(!site)throw Error('Unknown cache.');
      return find(p.owner,r,site);
    });
  }
  harvest(id:string){
    return this.collect(id,(r,p)=>{
      if(!beastId(id))throw Error('Unknown beast.');
      const key=r.id+'-'+id;
      return tradeGood(key,seedFor(p.owner+key)%4?'hide':'fang');
    });
  }
  discard(id:string){
    return this.during(r=>{
      const ix=r.bag.findIndex(i=>i.id===id);
      if(ix<0)throw Error('Item no longer in pack.');
      return 'Discarded '+r.bag.splice(ix,1)[0].name;
    });
  }
  deposit(){
    return this.during((r,s,p)=>{
      if(r.secured.length)throw Error('Courier already sent this expedition.');
      if(!r.bag.length)throw Error('Pack is empty.');
      const item=best(r.bag);
      r.bag.splice(r.bag.indexOf(item),1);
      r.secured.push(item);
      const message='Secured '+item.name+' · '+transfer(p,item);
      p.history.unshift('Frostfall · '+message);
      return message;
    });
  }
  recover(){
    return this.during((r,s)=>{
      if(!s.death)throw Error('Recovery cache gone.');
      const n=Math.min(FROST_CAPACITY-r.bag.length,s.death.items.length);
      if(!n)throw Error('Pack full · Secure or discard an item');
      r.bag.push(...s.death.items.splice(0,n));
      const left=s.death.items.length;
      if(!left)delete s.death;
      return 'Recovered '+n+' · Unsecured'+(left?' · '+left+' left behind':'');
    });
  }
  scavenge(){
    return this.during((r,s)=>{
      if(!s.death)throw Error('Recovery cache gone.');
      const taken=s.death.items.pop()!;
      if(!s.death.items.length)delete s.death;
      return 'A scavenger took '+taken.name;
    });
  }
  finish(result:FrostResult,pos:FrostPos,progress:FrostStats,city?:CityProgress){
    return this.during((r,s,p)=>{
      applyCity(s,p,city);
      const mission=contract(r),escaped=result==='extracted',dead=result==='dead';
      const rescue=rescueFor(r.mission);
      const completed=escaped&&(rescue?delivered(r,pos,city?.rescue):r.stage===mission.sites.length);
      if(rescue&&completed)(s.rescued??=[]).push(rescue.id);
      const rep=completed?mission.rep+(s.stories?.includes('roll-home')?1:0):0;
      const marks:readonly string[]|undefined=city?.survived??r.checkpoint?.resume?.hunt?.survived;
      const nightPay=escaped?['outer','hollow','mile'].filter(d=>marks?.includes(d)).length*NIGHT_PAY:0;
      const bonus=(completed?mission.credits+(s.stories?.includes('roll-air')?20:0):0)+nightPay;
      const kept=escaped?r.bag:dead&&r.insured&&r.bag.length?[best(r.bag)]:[];
      const lost=r.bag.filter(i=>!kept.includes(i)),secured=[...r.secured,...kept];
      for(const item of kept)transfer(p,item);
      if(dead){
        delete s.death;
        if(lost.length)s.death={...point(pos),expires:this.now()+FROST_RECOVERY_MS,items:lost};
      }
      // Night pay settles only on a successful return, alongside cargo.
      const training=secured.length&&s.stories?.includes('paper-print')?25:0;
      const xp=escaped?secured.length*12+rep*35+training:0;
      p.xp+=xp;
      p.credits+=bonus;
      s.rep+=rep;
      if(escaped&&secured.length)(s.city??=newLife()).supplies+=secured.length+(s.stories?.includes('line-quiet')?1:0);
      if(completed){
        const town=s.city??=newLife(),politics=town.politics??=frostPolitics();
        politics.standings.free=Math.min(100,politics.standings.free+rep);
      }
      const value=secured.reduce((v,i)=>v+i.value,0);
      const credits=bonus+secured.reduce((v,i)=>v+(i.good?i.value:0),0);
      s.report={...stats(progress),result,mission:r.mission,completed,secured,lost,value,xp,credits,rep,nightPay};
      delete s.active;
      const message=rescue&&completed?rescue.person+' reached the New Lands':
        completed?mission.name+' complete':escaped?(rescue?'Extracted without '+rescue.person:'Extracted'):
        dead?'Lost in Frostfall':'Expedition abandoned';
      p.history.unshift('Frostfall · '+message+' · '+secured.length+' secured · +'+xp+' XP · +'+credits+' credits');
      return message;
    });
  }
}
