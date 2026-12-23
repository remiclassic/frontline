import type { BattleConfig, GameMode, Weather } from '../config';
import { fieldBattle } from '../core/Battlefields';
import { mulberry32 } from '../core/math';
import { BATTLEGROUPS, type BattlegroupId } from '../sim/Battlegroups';
import { MAPS } from '../world/maps';
import { NAMED, SETS } from './Catalog';
import { settleLegendary } from './Legendary';
import { acquire, currentWeek, roll, seedFor } from './Economy';
import type { Profile } from './Types';

export interface OperationRun { week:number; stage:number; legendary?:string }
/** Four weeks per collection. A new season changes the reward set and the
 * opposing elite faction. The world boss component stays exclusive to bosses. */
const seasons=[
  {name:'Briar Moon',set:'hunter',elite:'rangers',featured:'ironfang'},
  {name:'Copper Tide',set:'engineer',elite:'strike',featured:'stormcaller'},
  {name:'The Long Watch',set:'fortress',elite:'bastion',featured:'mountain'},
  {name:'Winter Wings',set:'surgeon',elite:'mountain',featured:'mercy'}
] as const;
const signatures=['ironfang','laststand','stormcaller','mercy','mountain'];
const routes:readonly (readonly [string,GameMode])[][]=[
  [['iron','koth'],['capital','tdm'],['ashwick','koth'],['blackhammer','skirmish']],
  [['valley','convoy'],['alpine','raas'],['reactor','aas'],['jungle','caches']],
  [['oakheart','siege'],['frostwatch','siege'],['sunstone','siege'],['kingsfall','siege']]
];
const receipt=(week:number,stage:number)=>'weekly-op-'+week+'-'+stage;
const seal=(season:number,index:number)=>'season-'+season+'-seal-'+index;
const seals=['Scout','Vanguard','Sentinel','Crown'];
const operationNames=['Briar Road','The Last Crossing','Ashen Gate','Highwater'];

function schedule(week:number,low:boolean){
  const season=Math.floor(week/4), theme=seasons[season%seasons.length];
  const faction=BATTLEGROUPS[theme.elite].faction!;
  const random=mulberry32(seedFor('weekly-operations-'+season));
  // Each stage visits all four of its maps before the season ends.
  const stages=routes.map((pool,index):BattleConfig=>{
    const [id,mode]=pool[(Math.floor(random()*pool.length)+week)%pool.length];
    const enemy:BattlegroupId=index===2?theme.elite:index===1?
      (week%2?'mechanized':'armored'):(week%2?'light':'recon');
    const preferred:Weather[][]=[['clear'],['overcast','rain'],week%2?['fog','rain','overcast']:['rain','fog','overcast']];
    const weather=preferred[index].find(w=>MAPS[id].weather.allowed.includes(w))??MAPS[id].weather.default;
    return {
      ...fieldBattle(id,mode,low),layer:'standard',
      seed:seedFor('route-'+week+'-'+index)||1,
      factions:['nwc',faction],battlegroups:['combined',enemy],
      teamSize:(low?[6,8,12]:[8,12,20])[index],switching:'squad',
      difficulty:(['casual','normal','veteran'] as const)[index],
      time:(['morning','afternoon','sunset'] as const)[index],weather,
      vehicles:index>0,events:index>0,
    };
  });
  return {stages,theme,season};
}

/** No active quest or checkpoint save is required. The same Monday-based
 * clock drives weekly challenges, the faction shop and the operation. */
export function weeklyOperation(p:Profile,low=false,week=currentWeek()){
  const {stages,theme,season}=schedule(week,low);
  let stage=0;
  while(stage<stages.length&&Object.hasOwn(p.receipts,receipt(week,stage)))stage++;
  const rotation=week%4;
  const featured=signatures[(signatures.indexOf(theme.featured)+rotation)%signatures.length];
  const owned=(id:string)=>p.collection.includes(id)||p.pending.some(item=>item.named===id);
  const awarded=signatures[p.receipts[receipt(week,2)]-1];
  const rewardId=awarded??(!owned(featured)?featured:signatures.find(id=>!owned(id))??featured);
  const collection=seals.map((name,index)=>({name,earned:p.collection.includes(seal(season,index))}));
  return {
    name:operationNames[rotation],week,stage,stages,battle:stages[stage] as BattleConfig|undefined,
    theme,season,collection,rewardId,reward:NAMED[rewardId].name,setName:SETS[theme.set].name,
    completed:stage===3
  };
}

/** Called inside the same transaction as the mission settlement. Repeated
 * callbacks, defeats and ordinary battles cannot spend a weekly win. */
export function settleOperation(p:Profile,run:OperationRun,battle:BattleConfig,won:boolean):string {
  if(run.legendary!==undefined)return settleLegendary(p,run,battle,won);
  if(!won)return 'Operation paused · Retry this stage from Warcamp';
  const op=weeklyOperation(p,battle.teamSize===[6,8,12][run.stage]);
  const target=op.battle;
  if(run.week!==op.week)return 'Weekly operation expired';
  if(!target||op.stage!==run.stage)return 'Operation stage already settled or unavailable';
  if(target.map!==battle.map||target.mode!==battle.mode||target.difficulty!==battle.difficulty||
      target.seed!==battle.seed||target.teamSize!==battle.teamSize||
      target.battlegroups?.[1]!==battle.battlegroups?.[1]||target.factions?.[1]!==battle.factions?.[1])
    return 'Operation configuration changed';
  const key=receipt(op.week,op.stage), finale=op.stage===2;
  p.receipts[key]=finale?1+signatures.indexOf(op.rewardId):1;
  const item=roll(p,op.theme.name+' · '+op.name,key,finale?
    {named:op.rewardId}:{set:op.theme.set,rarity:2+op.stage});
  acquire(p,item,true);
  let message=op.name+' · '+(op.stage+1)+'/3 · '+item.name;
  if(finale){
    const token=seal(op.season,op.week%4);
    if(!p.collection.includes(token)){
      p.collection.push(token);
      message+=' · '+seals[op.week%4]+' seal';
      if(seals.every((_,i)=>p.collection.includes(seal(op.season,i)))){
        p.materials.alloy+=4;
        message+=' · Collection complete · +4 star alloy';
      }
    }
    if(!p.blueprints.includes(op.theme.set))p.blueprints.push(op.theme.set);
  }
  p.history.unshift(message);
  return message;
}

