import { MODE_IDS, type BattleConfig,type GameMode } from '../config';
import { FACTION_IDS } from '../sim/Factions';
import { signatureOf } from '../sim/Battlegroups';
import { MAP_IDS } from '../world/maps';

export const lists=['Shuffle','Infantry','Vehicles','Castles','Expeditions','My rules'];
export type Rotation={list:number;round:number;start:number;ramp:boolean;signature:boolean;queue?:Round[]};
export function rotate(b:BattleConfig,r:Rotation):BattleConfig{
  const i=r.start+r.round;
  const entry=r.queue?.[r.round%r.queue.length];
  const siege=r.list===3||(r.list===5&&b.mode==='siege');
  const maps=siege?['oakheart','frostwatch','sunstone']:MAP_IDS.filter(m=>!['oakheart','frostwatch','sunstone'].includes(m));
  const modes:GameMode[][]=[['conquest','skirmish','crowns','caches','invasion'],['skirmish','koth','tdm'],['conquest','aas','frontlines'],['siege'],['caches','crowns','raas'],[b.mode]];
  const pool=modes[r.list],mode=entry?.mode??pool[i%pool.length];
  const left=FACTION_IDS[i%FACTION_IDS.length],right=FACTION_IDS[(i+1)%FACTION_IDS.length];
  return {...b,mode,map:entry?.map??maps[i%maps.length],layer:'standard',seed:(i*6037)>>>0,
    factions:[left,right],battlegroups:r.signature?[signatureOf(left)?.id??'combined',signatureOf(right)?.id??'combined']:['combined','combined'],
    vehicles:entry?mode!=='skirmish'&&(mode==='convoy'||b.vehicles):r.list===5?b.vehicles:r.list!==1&&mode!=='skirmish',
    difficulty:r.ramp?(r.round<2?'casual':r.round<4?'normal':'veteran'):b.difficulty};
}

export type Round={map:string;mode:GameMode};
export type Book={maps:string[];modes:GameMode[];queue:Round[];ramp:boolean;signature:boolean;next?:Rotation};
export const bookKey='frontline.rotation.v1';
export function legalRound(r:Round){
  return !!r&&MAP_IDS.includes(r.map)&&MODE_IDS.includes(r.mode)&&
    (r.mode!=='siege'||['oakheart','frostwatch','sunstone'].includes(r.map))&&r.mode!=='sandbox';
}
export function validBook(b:Book){
  const validQueue=(q:Round[])=>Array.isArray(q)&&q.length<=24&&q.every(legalRound);
  const r=b?.next;
  return !!b&&Array.isArray(b.maps)&&b.maps.length<=MAP_IDS.length&&b.maps.every(id=>MAP_IDS.includes(id))&&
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
