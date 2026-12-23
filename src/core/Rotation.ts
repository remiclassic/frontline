import { MODE_IDS, type BattleConfig,type GameMode } from '../config';
import { FACTION_IDS } from '../sim/Factions';
import { signatureOf } from '../sim/Battlegroups';
import { BATTLE_MAP_IDS, MAP_IDS, MAPS, SKYFALL_MAP_IDS } from '../world/maps';
import { castles, fieldBattle, fieldModes, fitsMode, railAvailable, signatureFields } from './Battlefields';
import { trenchFields } from '../world/MarchTerrain';

// Append only. Saved rotations store numeric indices.
export const lists=['Shuffle','Infantry','Vehicles','Castles','Expeditions','My rules','Field tour','Trenchline','Skyfall'];
export const tourIndex=6;
export const trenchIndex=7;
export const skyfallIndex=8;
export const skyfallFields=['ravenspike',...SKYFALL_MAP_IDS,'blackhammer','mourning','ashwick','briarwood','emberfall'];
export type Rotation={list:number;round:number;start:number;ramp:boolean;signature:boolean;queue?:Round[]};
const featured = (map:string):Round => ({map,mode:fieldModes(MAPS[map])[0]});
const playlist = (modes:GameMode[]) => [...signatureFields,...MAP_IDS.filter(id=>!signatureFields.includes(id))]
  .flatMap(map => {
    const mode=fieldModes(MAPS[map]).find(m=>modes.includes(m));
    return mode ? [{map,mode}] : [];
  });
const tours: Record<number,Round[]> = {
  0: MAP_IDS.map(featured),
  1: playlist(['skirmish','koth','tdm','survival']),
  2: playlist(['conquest','frontlines','territory','convoy','aas','invasion']).filter(r=>fieldBattle(r.map,r.mode).vehicles),
  3: castles.map(map=>({map,mode:'siege'})),
  4: playlist(['caches','crowns','raas']),
  [tourIndex]: signatureFields.map(featured),
  [trenchIndex]: trenchFields.map(featured),
  [skyfallIndex]: skyfallFields.map(map=>({map,mode:'skyfall'})),
};

export function rotate(b:BattleConfig,r:Rotation,low=false):BattleConfig{
  const i=r.start+r.round;
  const entry=r.queue?.[r.round%r.queue.length];
  const custom=!!entry||r.list===5;
  const pool=tours[r.list]??BATTLE_MAP_IDS.filter(id=>fitsMode(MAPS[id],b.mode)).map(map=>({map,mode:b.mode}));
  const {map,mode}=entry??pool[i%pool.length];
  const setup=custom && mode!=='skyfall' && map!=='titans-reach' ? {...b,map,mode,layer:'standard'} : fieldBattle(map,mode,low);
  const left=FACTION_IDS[i%FACTION_IDS.length],right=FACTION_IDS[(i+1)%FACTION_IDS.length];
  const special=setup.transport==='train'||setup.transport==='amphibian';
  return {...setup,seed:(i*6037)>>>0,
    factions:[left,right],battlegroups:r.signature&&!special?[signatureOf(left)?.id??'combined',signatureOf(right)?.id??'combined']:setup.battlegroups,
    vehicles:mode!=='skirmish'&&mode!=='skyfall'&&(mode==='convoy'||setup.vehicles),
    transport:setup.transport==='train'&&!railAvailable(map)?'standard':setup.transport,
    difficulty:r.ramp?(r.round<2?'casual':r.round<4?'normal':'veteran'):b.difficulty};
}

export type Round={map:string;mode:GameMode};
export type Book={maps:string[];modes:GameMode[];queue:Round[];ramp:boolean;signature:boolean;next?:Rotation};
export const bookKey='frontline.rotation.v1';
export function legalRound(r:Round){
  return !!r&&BATTLE_MAP_IDS.includes(r.map)&&MODE_IDS.includes(r.mode)&&fitsMode(MAPS[r.map],r.mode)&&r.mode!=='sandbox';
}
export function validBook(b:Book){
  const validQueue=(q:Round[])=>Array.isArray(q)&&q.length<=24&&q.every(legalRound);
  const r=b?.next;
  return !!b&&Array.isArray(b.maps)&&b.maps.length<=BATTLE_MAP_IDS.length&&b.maps.every(id=>BATTLE_MAP_IDS.includes(id))&&
    Array.isArray(b.modes)&&b.modes.length<=MODE_IDS.length&&b.modes.every(id=>MODE_IDS.includes(id))&&
    validQueue(b.queue)&&typeof b.ramp==='boolean'&&typeof b.signature==='boolean'&&
    (r===undefined||!!r&&Number.isInteger(r.list)&&r.list>=0&&r.list<lists.length&&
      [r.round,r.start].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=1e8)&&
      typeof r.signature==='boolean'&&typeof r.ramp==='boolean'&&
      (r.queue===undefined||validQueue(r.queue)&&r.queue.length>0));
}
export function readBook(store?:Pick<Storage,'getItem'>):Book{
  try{
    const b=JSON.parse((store??localStorage).getItem(bookKey)??'null');
    if(validBook(b))return b;
  }catch{/* allow play without storage */}
  return {maps:[],modes:[],queue:[],signature:true,ramp:false};
}
export function writeBook(b:Book,store?:Pick<Storage,'setItem'>){
  try{if(!validBook(b))return false;(store??localStorage).setItem(bookKey,JSON.stringify(b));return true;}
  catch{return false;}
}
export function saveRound(r:Rotation,finished=false){
  const b=readBook();
  b.next={...r,round:r.round+Number(finished)};
  return writeBook(b);
}
