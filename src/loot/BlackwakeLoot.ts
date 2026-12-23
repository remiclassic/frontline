import { buildStats } from './Build';
import { acquire, roll, seedFor } from './Economy';
import { settleReward } from './Rewards';
import { commit, readProfile } from './Store';
import { NAMED } from './Definitions';
import { expeditions, expeditionRank, newTrack, type ExpeditionTrack } from './ExpeditionRanks';
import type { Expedition } from '../core/BlackwakeSave';
import type { Profile } from './Types';

type Store=Pick<Storage,'getItem'|'setItem'>;
/** Flat units for health, shield and supply. Power is a multiplier,
 * all other numerical bonuses are fractions of the base value. */
export type WakeBuild={
  power?:number;health?:number;shield?:number;melee?:number;pulse?:number;
  haste?:number;crit?:number;supply?:number;aid?:number;speed?:number;echo?:boolean;
};

export const wakeRelics=['blackwake','bellkeeper','keelwalker','riptide','crownless'] as const;
type Relic=typeof wakeRelics[number];
const paths=expeditions.blackwake.paths;
const bossXp=[0,0,90,100,120];
export function wakeTrack(p:Profile){
  if(p.expeditions?.blackwake)return p.expeditions.blackwake;
  const t=newTrack();
  // Credit victories on pre-expansion saves without releasing another chest.
  for(const n of [2,3,4])if(p.receipts['blackwake-boss-'+n])t.xp+=bossXp[n];
  return t;
}
function writableTrack(p:Profile){
  const table=p.expeditions??={};
  return table.blackwake??=wakeTrack(p);
}
export function wakeSummary(store?:Store){
  const p=readProfile(store),{rank,available,medals}=expeditionRank('blackwake',wakeTrack(p));
  const training=available?' · '+available+(available===1?' point ready':' points ready'):'';
  return 'Rank '+rank+(medals?' · Prestige '+medals:'')+training+' · Tidewater '+(p.rep.tidewater??0);
}

// Native infantry already resolves these gear attributes on the soldier.
// Apply only expedition training and monster-specific bonuses a second layer needs.
export function resolveWakeBuild(p:Profile,infantry=false):Required<WakeBuild>{
  const {warden=0,harrier=0,chorus=0}=wakeTrack(p).training;
  // Resolve the same items, specialization ranks, set thresholds, sockets
  // and caps as deployment. The Mending module powers the healing pulse.
  const stats=buildStats(p,{power:'mending'}), close=buildStats(p,{weapon:'melee'});
  const bonus=(n:number,max:number)=>Math.min(max,Math.max(0,Math.round(n)));
  const percent=(n:number,max:number)=>bonus(n,max)/100;
  return {
    power:1+percent((infantry?0:stats.dmg)+stats.beast*.75+stats.skillPower*.25,25)+(harrier>=3?.06:0),
    health:(infantry?0:bonus(stats.health+stats.armor*.5,20))+(warden>=2?10:0),
    shield:(infantry?0:bonus(stats.shield,20))+(warden>=1?6:0),
    melee:percent((infantry?0:close.dmg)+close.stamina*.6,22)+(harrier>=2?.18:0),
    pulse:percent(stats.skillPower*.6+stats.healing*.25,23)+(chorus>=2?.12:0),
    haste:percent(stats.cooldown,18)+(chorus>=3?.07:0),
    crit:(infantry?0:percent(stats.crit+stats.weakpoint*.4+stats.critPower*.25,22))+(harrier>=1?.08:0),
    supply:Math.min(2,Math.ceil(Math.max(0,stats.reserve)/30))+(warden>=3?1:0),
    speed:percent(stats.speed,12),
    aid:percent(stats.healing,24)+(chorus>=1?.16:0),
    echo:p.items.some(i=>i.id===p.equipped.primary&&!i.junk&&!i.stash&&i.named==='riptide'),
  };
}
export const wakeBuild=(store?:Store)=>resolveWakeBuild(readProfile(store));
export const wakePower=(store?:Store)=>wakeBuild(store).power;

/** Purchases are resolved from the current profile, never from the card
 * displayed in the menu. The player can freely reset these six points. */
export function trainWake(p:Profile,id:string){
  const t=writableTrack(p);
  if(id==='reset'){
    t.training={};
    return 'Training points returned.';
  }
  if(!Object.hasOwn(paths,id))throw Error('Unknown training path.');
  if(!expeditionRank('blackwake',t).available)throw Error('No unspent training points.');
  const path=paths[id as keyof typeof paths],n=t.training[id]??0;
  if(n>=path.steps.length)throw Error('Path already mastered.');
  t.training[id]=n+1;
  return path.name+' · '+path.steps[n];
}

export function riptideChance(difficulty:Expedition['difficulty'],divers:number){
  return divers>=3?100:{story:12,normal:24,veteran:45}[difficulty];
}

type Milestone={mark:string;label:string;source:'boss'|'cache'|'event';xp:number;rep?:number};
function milestones(d:Expedition){
  const {room,depths}=d.checkpoint;
  const marks:Milestone[]=[];
  const names=['','','Ferryman','Choir','Undertow'];
  for(let n=2;n<=room;n++)marks.push({mark:'boss-'+n,label:names[n],source:'boss',xp:bossXp[n]});
  if(depths?.boss)marks.push({mark:'diver',label:'Bell Diver',source:'boss',xp:120,rep:2});
  if(depths?.prize)marks.push({mark:'vault',label:'Vault treasure',source:'cache',xp:60,rep:1});
  if(depths?.trial)marks.push({mark:'trial',label:'Trial complete',source:'event',xp:80,rep:2});
  // Process the last boss last so a final chest can earn the Veteran relic.
  return marks.sort((a,b)=>Number(a.mark==='boss-4')-Number(b.mark==='boss-4'));
}
function grantRelic(p:Profile,id:Relic,token:string){
  if(p.blueprints.includes(id))return '';
  const item=roll(p,'Blackwake · '+NAMED[id].name,token+'-'+id,{named:id});
  const destination=acquire(p,item,true);
  if(destination==='recycled')throw Error('Make room in the locker and retry the chest.');
  p.blueprints.push(id);
  const line=item.name+' · '+(destination==='pending'?'Claim in Records':destination==='stash'?'Stash':'Pack')+' + blueprint';
  p.history.unshift(line);
  return line;
}

function resolveRelics(p:Profile,t:ExpeditionTrack,d:Expedition,mark:string,token:string){
  const awards:Relic[]=[];
  if(mark==='diver'){
    // A failed write always retries the same roll. Three misses guarantee
    // a pattern on the fourth Bell Diver victory, on any difficulty.
    const chance=riptideChance(d.difficulty,t.divers);
    if(seedFor(p.owner+'-'+token+'-rare')%100<chance)awards.push('riptide');
    t.divers++;
  }
  if(mark==='vault'){t.vaults++;awards.push('bellkeeper')}
  if(mark==='trial'){t.trials++;awards.push('keelwalker')}
  if(mark==='boss-4'){
    t.clears[d.difficulty]++;
    awards.push('blackwake');
    if(d.difficulty==='veteran'&&d.checkpoint.depths?.boss&&d.checkpoint.depths.trial)awards.push('crownless');
  }
  const lines=awards.map(id=>grantRelic(p,id,token)).filter(Boolean);
  if(mark==='vault'&&!p.blueprints.includes('hunter')){
    p.blueprints.push('hunter');
    lines.push('Beast Hunter set pattern');
  }
  return lines;
}

function payout(p:Profile,d:Expedition,m:Milestone,cycle:number){
  const t=writableTrack(p),before=expeditionRank('blackwake',t);
  const end=m.mark==='boss-4',key='blackwake-'+m.mark,token=cycle?key+'-run-'+cycle:key;
  const {summary}=settleReward(p,{id:token,source:m.source,faction:'tidewater',map:'Blackwake',
    risk:d.difficulty==='veteran'?3:d.difficulty==='story'?1:2,complete:end,won:end});
  // Keep one high-water mark per chest, even after hundreds of runs.
  if(cycle)delete p.receipts[token];
  p.receipts[key]=cycle+1;
  p.receipts['blackwake-cycle']=cycle+1;
  const extra=resolveRelics(p,t,d,m.mark,token);
  const xp=Math.round(m.xp*{story:.75,normal:1,veteran:1.4}[d.difficulty]*(cycle?.8:1));
  const rep=(m.rep??0)+(end&&d.difficulty==='veteran'?2:0);
  p.rep.tidewater=(p.rep.tidewater??0)+rep;
  t.xp+=xp;
  const after=expeditionRank('blackwake',t);
  if(after.rank>before.rank)extra.push('Rank '+after.rank+' · Training point ready');
  if(after.medals>before.medals){
    p.materials.alloy+=after.medals-before.medals;
    extra.push('Prestige '+after.medals+' · +1 star alloy');
  }
  const detail='+'+xp+' mastery'+(rep||end?' · +'+(rep+(end?3:0))+' Tidewater':'');
  p.history.unshift(m.label+' · '+detail);
  return [m.label,summary,detail,...extra].join(' · ');
}

/** Write the campaign checkpoint first. On resume settle all missing
 * chests and their receipts in one locker transaction. A late save from
 * an older run cannot collect skipped optional objectives. */
export function deliverWakeLoot(d:Expedition,store?:Store){
  const cycle=d.cycle??0,p=readProfile(store);
  if(!Number.isSafeInteger(cycle)||cycle<0||cycle>1e7)return {ok:false,drops:[],error:'Invalid expedition number.'};
  // Once the final boss is settled the entire route is closed, including
  // optional chambers that another tab may have reached on a divergent save.
  if((p.receipts['blackwake-boss-4']??0)>cycle||(p.receipts['blackwake-cycle']??0)>cycle+1)
    return {ok:true,drops:[] as string[]};
  const marks=milestones(d).filter(m=>(p.receipts['blackwake-'+m.mark]??0)<=cycle);
  if(!marks.length)return {ok:true,drops:[] as string[]};
  const drops:string[]=[];
  const result=commit(draft=>{
    for(const m of marks)drops.push(payout(draft,d,m,cycle));
    return drops.join(' · ');
  },p.revision,store);
  if(!result.ok)return {ok:false,drops:[],error:result.message};
  return {ok:true,drops};
}
