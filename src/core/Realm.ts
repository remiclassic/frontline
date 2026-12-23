import { progressStore } from './CaptainStorage';
import { DEFAULT_BATTLE, type BattleConfig, type Difficulty } from '../config';
import { FACTION_IDS, type FactionId } from '../sim/Factions';
import { type BattlegroupId, bgFor, signatureOf } from '../sim/Battlegroups';
import type { Match } from '../sim/Match';
import type { MapDef } from '../world/MapDef';
import { hash2 } from './math';
import { applyDamage } from './Aftermath';
import { activeRoads, adjacent, charter, harvest, localDay, regionalBonus, season, seedOf, settleContract, supplied, validKingdom, type Kingdom } from './Kingdom';

export const regions = ['oakheart','frost','frostwatch','valley','iron','alpine','coast','dust','sunstone'];
export const keeps = [0,2,8];
export type Realm = {
  version:1; id:number; turn:number; faction:FactionId; rival:FactionId; held:number[];
  stores:number; army:number; threat:number; wins:number; last:number; result:-1|0|1;
  /** Older v1 slots initialize the rival economy on the next settled turn. */
  rivalArmy?:number; rivalStores?:number; recruited?:boolean;
  /** Missing in early v1 slots. Materialised on the next saved action. */
  kingdom?:Kingdom;
};
export type Expedition = {slot:number; realm:Realm; target:number; team:0|1; group:BattlegroupId;day:number};
type Store=Pick<Storage,'getItem'|'setItem'>;
export const realmKey=(slot:number)=>'frontline.realm.1.'+slot;
export function found(faction:FactionId,id=Date.now(),seed=id>>>0,difficulty:Difficulty='normal'):Realm{
  const rivals=FACTION_IDS.filter(f=>f!==faction);
  const rival=rivals[Math.floor(hash2(11,7,seed)*rivals.length)];
  return {version:1,id,turn:1,faction,rival,held:[0,3,6],stores:3,army:80,threat:-1,wins:0,last:-1,result:0,
    kingdom:charter(seed,difficulty)};
}
export function neighbours(i:number){
  return regions.map((_,j)=>j).filter(j=>adjacent(i,j));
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
    && (r.kingdom===undefined||validKingdom(r.kingdom))
    && (!fate(r)||r.threat===-1);
}
export function readRealm(slot:number,store?:Store):Realm|null {
  const raw=(store??progressStore()).getItem(realmKey(slot));
  if(raw===null)return null;
  const r=JSON.parse(raw);
  if(!validRealm(r))throw Error('Invalid realm');
  return r;
}
export function saveRealm(slot:number,r:Realm,previous:Realm|null,store?:Store){
  try {
    if(!validRealm(r)||JSON.stringify(readRealm(slot,store))!==JSON.stringify(previous))return false;
    if(!Number.isInteger(slot)||slot<0||slot>2)return false;
    const s=store??progressStore(),key=realmKey(slot),raw=JSON.stringify(r);
    s.setItem(key,raw);
    return s.getItem(key)===raw;
  } catch {return false;}
}
/** Copy unreadable data into the normal backup export before releasing a slot. */
export function archiveDamaged(slot:number,expected:string,store?:Store & Pick<Storage,'removeItem'>) {
  try {
    const s=store??progressStore(), key=realmKey(slot);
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
  return {slot,realm,target,team:realm.threat===target?1:0,group:realm.stores>=3?bgFor(group,realm.faction).id:'combined',day:localDay()};
}
export const bonus=(e:Expedition)=>Math.floor(e.realm.army/2)+(e.group==='combined'?0:15)+regionalBonus(e.realm,e.target);
export const rivalGroup=(r:Realm)=>(r.rivalStores??3)>=3?signatureOf(r.rival)?.id??'combined':'combined';
export const rivalBonus=(r:Realm)=>Math.max(0,Math.floor((r.rivalArmy??70)/2)+(rivalGroup(r)==='combined'?0:15)+
  (r.kingdom?.difficulty==='casual'?-15:r.kingdom?.difficulty==='veteran'?15:0));
export function rivalTickets(e:Expedition) {
  // Castle defenders already have unlimited tickets. Their connected
  // workshops instead reduce the attacking force's reinforcements.
  return Math.max(0,rivalBonus(e.realm)-(e.team&&keeps.includes(e.target)?regionalBonus(e.realm,e.target):0));
}
export function applyReinforcements(m:{tickets:number[]},e:Expedition){
  const enemy=1-e.team;
  if(!keeps.includes(e.target)||!e.team)m.tickets[e.team]+=bonus(e);
  if(!keeps.includes(e.target)||!enemy)m.tickets[enemy]+=rivalTickets(e);
}
export function recruit(r:Realm):Realm|null{
  if(fate(r)||r.recruited||r.army>=100||r.stores<2)return null;
  return {...r,army:Math.min(100,r.army+20),stores:r.stores-2,recruited:true};
}
export const odds=(e:Expedition)=>Math.min(90,Math.max(10,50+Math.floor((bonus(e)-rivalBonus(e.realm))*0.6)+(e.team?12:keeps.includes(e.target)?-10:0)));
export const roll=(e:Expedition)=>hash2(e.realm.turn,e.target,seedOf(e.realm))*100<odds(e)?1:-1;
const forecast=(r:Realm)=>{
  switch(season(r)){
    case 'Spring':return {weather:'rain',time:'morning'} as const;
    case 'Summer':return {weather:'clear',time:'morning'} as const;
    case 'Autumn':return {weather:'fog',time:'afternoon'} as const;
    case 'Winter':return {weather:'rain',time:'sunset'} as const;
  }
};
/** Always return a new definition. A campaign never writes through to the
 * map catalogue, even if the next custom match uses the same terrain. */
export function seasonalMap(base:MapDef,{realm:r,target}:Pick<Expedition,'realm'|'target'>):MapDef {
  const now=season(r), outlook=forecast(r);
  const vegetation={...base.vegetation},palette={...base.palette},lighting={...base.lighting};
  const weather={...base.weather,allowed:[...base.weather.allowed],default:outlook.weather,time:outlook.time};
  if(!weather.allowed.includes(weather.default))weather.allowed.push(weather.default);
  if(now==='Winter') {
    weather.precip='snow';lighting.snow=.88;
    lighting.sky=0xd7e8ff;
    palette.grassA=0xc4cfcf;palette.grassB=0xe4e6df;
    vegetation.grass=Math.round(vegetation.grass*.25);
    if(vegetation.treeA==='pine'||vegetation.treeA==='fir')vegetation.treeA='snowpine';
  } else if(now==='Autumn') {
    lighting.sun=0xffdfaa;
    palette.grassA=0x9b9049;palette.grassB=0x948041;
    vegetation.tint=[1.42,.87,.58];
  } else if(now==='Spring') {
    weather.precip='rain';
    palette.dirt=0x755039;palette.dirtDark=0x50321f;
    vegetation.tint=[.91,1.14,.89];
  } else {
    vegetation.grass=Math.round(vegetation.grass*1.28);
    lighting.snow=0;lighting.sun=0xfff2ca;
  }
  const wrecks=r.kingdom?.towns[target].damage.wrecks??[];
  const props=base.props.concat(wrecks.map(([x,z,yaw])=>({k:'wreck' as const,x,z,yaw})));
  return {...base,season:now,weather,palette,vegetation,lighting,props};
}
export function restoreRegion(m:Match,e:Expedition) {
  const damage=e.realm.kingdom?.towns[e.target].damage;
  if(damage&&m.battle.map===regions[e.target])applyDamage(damage,m.dyn,m.col,m.nav,m.terrain);
}
export function battlefield(e:Expedition):BattleConfig{
  const {realm:r,group,target:i,team}=e;
  const enemy=rivalGroup(r);
  return {...DEFAULT_BATTLE,...forecast(r),difficulty:r.kingdom?.difficulty??'normal',map:regions[i],mode:keeps.includes(i)?'siege':i===4?'crowns':i===6?'caches':'conquest',
    factions:team?[r.rival,r.faction]:[r.faction,r.rival],battlegroups:team?[enemy,group]:[group,enemy],
    seed:(seedOf(r)+r.turn*71+i)>>>0,events:true,morale:true,minutes:10,tickets:180};
}
export function resolveTurn(e:Expedition,result:Realm['result'],m?:Match):Realm{
  const {realm:r,target:i}=e;
  if(!validRealm(r)||!targets(r).includes(i)||e.team!==Number(r.threat===i)||
     ![-1,0,1].includes(result)||plan(e.slot,r,i,e.group).group!==e.group)throw Error('Invalid campaign turn');
  const held=r.held.filter(j=>j!==i);
  if(result===1||(!result&&e.team))held.push(i);
  const next:Realm={...r,turn:r.turn+1,held,threat:-1,last:i,result,wins:r.wins+Number(result===1),
    stores:r.stores-(e.group==='combined'?0:3)+1,
    army:Math.min(100,Math.max(15,r.army-(result===1?16:32))+8+held.length*2),
    recruited:false,
    rivalArmy:Math.min(100,Math.max(15,(r.rivalArmy??70)-(result===-1?16:32))+8+(regions.length-held.length)*2),
    rivalStores:Math.min(12,(r.rivalStores??3)-(rivalGroup(r)==='combined'?0:3)+1+Number(!held.includes(6))+Number(!held.includes(4)))};
  harvest(r,next,m);
  if(m?.player.spawnCount)settleContract(r,next,e.day,m.playerSummary());
  next.stores=Math.min(12,next.stores+Number(supplied(next,6))+Number(supplied(next,4))+Math.min(2,activeRoads(next).length));
  // Rival presses exposed borders after a failed advance or two turns of expansion.
  if(!fate(next)&&!e.team&&(result<0||r.turn%3===2)){
    const exposure=(j:number)=>neighbours(j).filter(k=>!held.includes(k)).length;
    next.threat=held.filter(j=>exposure(j)>0).sort((a,b)=>exposure(b)-exposure(a)||a-b)[0]??-1;
  }
  return next;
}
