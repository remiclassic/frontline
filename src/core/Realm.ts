import { DEFAULT_BATTLE, type BattleConfig } from '../config';
import { FACTION_IDS, type FactionId } from '../sim/Factions';
import { type BattlegroupId, bgFor, signatureOf } from '../sim/Battlegroups';

export const regions = ['oakheart','frost','frostwatch','valley','iron','alpine','coast','dust','sunstone'];
export const keeps = [0,2,8];
export type Realm = {
  version:1; id:number; turn:number; faction:FactionId; rival:FactionId; held:number[];
  stores:number; army:number; threat:number; wins:number; last:number; result:-1|0|1;
  /** Older v1 slots initialize the rival economy on the next settled turn. */
  rivalArmy?:number; rivalStores?:number; recruited?:boolean;
};
export type Expedition = {slot:number; realm:Realm; target:number; team:0|1; group:BattlegroupId};
type Store=Pick<Storage,'getItem'|'setItem'>;
export const realmKey=(slot:number)=>'frontline.realm.1.'+slot;
export function found(faction:FactionId,id=Date.now()):Realm{
  const rival=FACTION_IDS[(FACTION_IDS.indexOf(faction)+1)%FACTION_IDS.length];
  return {version:1,id,turn:1,faction,rival,held:[0,3,6],stores:3,army:80,threat:-1,wins:0,last:-1,result:0};
}
export function neighbours(i:number){
  return regions.map((_,j)=>j).filter(j=>Math.abs(i-j)===3 || (Math.floor(i/3)===Math.floor(j/3)&&Math.abs(i-j)===1));
}
export const fate=(r:Realm)=>!r.held.length?'Defeat':keeps.every(i=>r.held.includes(i))?'Victory':'';
export function targets(r:Realm){
  if(fate(r))return [];
  if(r.threat>=0)return [r.threat];
  return regions.map((_,i)=>i).filter(i=>!r.held.includes(i)&&neighbours(i).some(j=>r.held.includes(j)));
}
export function validRealm(r:Realm) {
  const int=(n:number,min:number,max:number)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  return r?.version===1 && int(r.id,0,Number.MAX_SAFE_INTEGER) && int(r.turn,1,1000000)
    && FACTION_IDS.includes(r.faction)&&FACTION_IDS.includes(r.rival)&&r.faction!==r.rival
    && Array.isArray(r.held)&&r.held.length<=9&&new Set(r.held).size===r.held.length&&r.held.every(i=>int(i,0,8))
    && int(r.stores,0,12)&&int(r.army,0,100)&&int(r.threat,-1,8)&&(r.threat===-1||r.held.includes(r.threat))
    && int(r.wins,0,r.turn-1)&&int(r.last,-1,8)&&int(r.result,-1,1)
    && (r.rivalArmy===undefined||int(r.rivalArmy,0,100))
    && (r.rivalStores===undefined||int(r.rivalStores,0,12))
    && (r.recruited===undefined||typeof r.recruited==='boolean')
    && (!fate(r)||r.threat===-1);
}
export function readRealm(slot:number,store?:Store):Realm|null {
  const raw=(store??localStorage).getItem(realmKey(slot));
  if(raw===null)return null;
  const r=JSON.parse(raw);
  if(!validRealm(r))throw Error('Invalid realm');
  return r;
}
export function saveRealm(slot:number,r:Realm,previous:Realm|null,store?:Store){
  try {
    if(!validRealm(r)||JSON.stringify(readRealm(slot,store))!==JSON.stringify(previous))return false;
    if(!Number.isInteger(slot)||slot<0||slot>2)return false;
    const s=store??localStorage,key=realmKey(slot),raw=JSON.stringify(r);
    s.setItem(key,raw);
    return s.getItem(key)===raw;
  } catch {return false;}
}
/** Copy unreadable data into the normal backup export before releasing a slot. */
export function archiveDamaged(slot:number,expected:string,store?:Store & Pick<Storage,'removeItem'>) {
  try {
    const s=store??localStorage, key=realmKey(slot);
    if(s.getItem(key)!==expected)return false;
    try { if(validRealm(JSON.parse(expected)))return false; } catch { /* malformed JSON */ }
    const archive='frontline.recovery.'+slot+'.'+Date.now();
    if(s.getItem(archive)!==null)return false;
    const copy=JSON.stringify({slot,raw:expected});
    s.setItem(archive,copy);
    if(s.getItem(archive)!==copy||s.getItem(key)!==expected)return false;
    s.removeItem(key);
    return true;
  } catch { return false; }
}
export function plan(slot:number,realm:Realm,target:number,group:string):Expedition{
  if(!targets(realm).includes(target))throw Error('Unavailable region');
  return {slot,realm,target,team:realm.threat===target?1:0,group:realm.stores>=3?bgFor(group,realm.faction).id:'combined'};
}
export const bonus=(e:Expedition)=>Math.floor(e.realm.army/2)+(e.group==='combined'?0:15);
export const rivalGroup=(r:Realm)=>(r.rivalStores??3)>=3?signatureOf(r.rival)?.id??'combined':'combined';
export const rivalBonus=(r:Realm)=>Math.floor((r.rivalArmy??70)/2)+(rivalGroup(r)==='combined'?0:15);
export function applyReinforcements(m:{tickets:number[]},e:Expedition){
  const enemy=1-e.team;
  if(!keeps.includes(e.target)||!e.team)m.tickets[e.team]+=bonus(e);
  if(!keeps.includes(e.target)||!enemy)m.tickets[enemy]+=rivalBonus(e.realm);
}
export function recruit(r:Realm):Realm|null{
  if(fate(r)||r.recruited||r.army>=100||r.stores<2)return null;
  return {...r,army:Math.min(100,r.army+20),stores:r.stores-2,recruited:true};
}
export const odds=(e:Expedition)=>Math.min(90,Math.max(10,50+Math.floor((bonus(e)-rivalBonus(e.realm))*0.6)+(e.team?12:keeps.includes(e.target)?-10:0)));
export function battlefield(e:Expedition):BattleConfig{
  const {realm:r,group,target:i,team}=e;
  const enemy=rivalGroup(r);
  return {...DEFAULT_BATTLE,map:regions[i],mode:keeps.includes(i)?'siege':i===4?'crowns':i===6?'caches':'conquest',
    factions:team?[r.rival,r.faction]:[r.faction,r.rival],battlegroups:team?[enemy,group]:[group,enemy],
    seed:(r.id+r.turn*71+i)>>>0,events:true,morale:true,minutes:10,tickets:180};
}
export function resolveTurn(e:Expedition,result:Realm['result']):Realm{
  const {realm:r,target:i}=e;
  if(!validRealm(r)||!targets(r).includes(i)||e.team!==Number(r.threat===i)||
     ![-1,0,1].includes(result)||plan(e.slot,r,i,e.group).group!==e.group)throw Error('Invalid campaign turn');
  const held=r.held.filter(j=>j!==i);
  if(result===1||(!result&&e.team))held.push(i);
  const next:Realm={...r,turn:r.turn+1,held,threat:-1,last:i,result,wins:r.wins+Number(result===1),
    stores:Math.min(12,r.stores-(e.group==='combined'?0:3)+1+Number(held.includes(6))+Number(held.includes(4))),
    army:Math.min(100,Math.max(15,r.army-(result===1?16:32))+8+held.length*2),
    recruited:false,
    rivalArmy:Math.min(100,Math.max(15,(r.rivalArmy??70)-(result===-1?16:32))+8+(regions.length-held.length)*2),
    rivalStores:Math.min(12,(r.rivalStores??3)-(rivalGroup(r)==='combined'?0:3)+1+Number(!held.includes(6))+Number(!held.includes(4)))};
  // Rival presses exposed borders after a failed advance or two turns of expansion.
  if(!fate(next)&&!e.team&&(result<0||r.turn%3===2)){
    const exposure=(j:number)=>neighbours(j).filter(k=>!held.includes(k)).length;
    next.threat=held.filter(j=>exposure(j)>0).sort((a,b)=>exposure(b)-exposure(a)||a-b)[0]??-1;
  }
  return next;
}
