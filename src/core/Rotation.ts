import type { BattleConfig,GameMode } from '../config';
import { FACTION_IDS } from '../sim/Factions';
import { signatureOf } from '../sim/Battlegroups';
import { MAP_IDS } from '../world/maps';

export const lists=['Shuffle','Infantry','Vehicles','Castles','Expeditions','My rules'];
export type Rotation={list:number;round:number;start:number;ramp:boolean;signature:boolean};
export function rotate(b:BattleConfig,r:Rotation):BattleConfig{
  const i=r.start+r.round;
  const siege=r.list===3||(r.list===5&&b.mode==='siege');
  const maps=siege?['oakheart','frostwatch','sunstone']:MAP_IDS.filter(m=>!['oakheart','frostwatch','sunstone'].includes(m));
  const modes:GameMode[][]=[['conquest','skirmish','crowns','caches','invasion'],['skirmish','koth','tdm'],['conquest','aas','frontlines'],['siege'],['caches','crowns','raas'],[b.mode]];
  const pool=modes[r.list],mode=pool[i%pool.length];
  const left=FACTION_IDS[i%FACTION_IDS.length],right=FACTION_IDS[(i+1)%FACTION_IDS.length];
  return {...b,mode,map:maps[i%maps.length],layer:'standard',seed:(i*6037)>>>0,
    factions:[left,right],battlegroups:r.signature?[signatureOf(left)?.id??'combined',signatureOf(right)?.id??'combined']:['combined','combined'],
    vehicles:r.list===5?b.vehicles:r.list!==1&&mode!=='skirmish',
    difficulty:r.ramp?(r.round<2?'casual':r.round<4?'normal':'veteran'):b.difficulty};
}
