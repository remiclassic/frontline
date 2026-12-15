import type { BattleConfig, GameMode } from '../config';
import { families, type Family } from '../core/Arsenal';
import { fieldBattle } from '../core/Battlefields';
import { BATTLEGROUPS } from '../sim/Battlegroups';
import { acquire, credit, roll, seedFor, targets } from './Economy';
import type { OperationRun } from './Operations';
import type { Profile, RollOptions } from './Types';
import { SETS } from './Definitions';

export function targetPool(id:string):Partial<RollOptions>|undefined{
  if(Object.hasOwn(families,id))return {family:id as Family};
  if(id.startsWith('set-')&&Object.hasOwn(SETS,id.slice(4)))return {set:id.slice(4)};
  if(id==='mech'||id==='vehicle'||id==='skill'||id==='mod')return {kind:id};
}

const fields:readonly [string,GameMode][]=[
  ['frost','convoy'],['jungle','caches'],['iron','frontlines'],['reactor','aas'],
  ['dust','territory'],['oakheart','siege'],['alpine','raas'],['capital','koth']
];
const elite=['mountain','rangers','bastion','strike'] as const;
const counter='legendary-wins';

/** The route follows the selected target and completion count, independently
 * of the weekly route. Losing and retrying produce the same encounter. */
export function legendaryMission(p:Profile,low=false,target=p.target){
  if(!Object.hasOwn(targets,target))throw Error('Unknown mission target.');
  const stage=p.receipts[counter]??0;
  const [map,mode]=fields[(seedFor(target)+stage)%fields.length];
  const enemy=elite[(seedFor(target+'-faction')+stage)%elite.length];
  const seed=seedFor('legendary-'+target+'-'+stage)||1;
  const battle:BattleConfig={
    ...fieldBattle(map,mode,low),layer:'standard',difficulty:'veteran',seed,
    time:stage%2?'sunset':'afternoon',waves:stage>=4?30:15,events:true,
    morale:true,hazards:stage>=2,destruction:true,switching:'squad',
    teamSize:low?12:20,battlegroups:['combined',enemy],
    factions:['nwc',BATTLEGROUPS[enemy].faction!]
  };
  const run:OperationRun={week:0,stage,legendary:target};
  return {battle,run,enemy,rarity:stage%3===2?5:4,stage,target};
}
export function settleLegendary(p:Profile,run:OperationRun,b:BattleConfig,won:boolean){
  if(!won)return 'Legendary mission · Retry in Records';
  const {battle,rarity,stage,target}=legendaryMission(p,b.teamSize===12,run.legendary);
  const same=stage===run.stage&&battle.seed===b.seed&&battle.map===b.map&&battle.mode===b.mode&&
    battle.difficulty===b.difficulty&&battle.teamSize===b.teamSize&&battle.waves===b.waves&&
    battle.hazards===b.hazards&&battle.battlegroups![1]===b.battlegroups?.[1]&&battle.factions![1]===b.factions?.[1];
  if(!same)return 'Legendary mission changed or already cleared';
  const item=roll(p,'Legendary mission · '+targets[target],'legendary-'+battle.seed,{...targetPool(target),rarity});
  const result=acquire(p,item,true);
  p.receipts[counter]=stage+1;
  credit(p,{alloy:1,...(target==='tech'?{tech:6}:target==='scrap'?{scrap:18}:{})});
  p.pity=0;
  const message='Legendary win '+(stage+1)+' · '+item.name+' · +1 star alloy'+
    (result==='pack'?'':result==='pending'?' · Claim in Records':result==='stash'?' · Stashed':' · Overflow recycled');
  p.history.unshift(message);
  return message;
}
