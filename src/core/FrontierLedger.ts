import { GOODS, type Cargo } from './FrontierGoods';

export const FIELD_IDS=[
  'razorbug','burrower','spitter','nightstalker','ironclaw','thornback',
  'frostfang','stormwing','broodmother','tidebreaker','stonemaw','worldbreaker',
] as const;
export type FieldId=typeof FIELD_IDS[number];
export type FieldStudy={encounters:number; kills:number; regions:string[]};
export type Upgrades={pack:number; vehicle:number; harvest:number; resist:number};

/** Checkpoints from the simulation are cumulative. No loose cargo is represented here. */
export type FrontierRun={
  id:string; team:number; map:string; banks:readonly Cargo[]; xp:number;
  seen?:readonly string[]; kills?:Readonly<Record<string,number>>; final?:boolean;
};
export type FrontierRecord={
  stock:Cargo; rival:Cargo; recovered:Cargo; upgrades:Upgrades;
  studies:Partial<Record<FieldId,FieldStudy>>;
  trophy:FieldId|null;
  /** Sealed receipts retain only an id. An old extraction callback can never pay again. */
  receipts:Record<string,FrontierRun|true>;
};
export function freshFrontier():FrontierRecord{
  return {stock:{},rival:{},recovered:{},upgrades:{pack:0,vehicle:0,harvest:0,resist:0},
    studies:{},trophy:null,receipts:{}};
}
const object=(value:unknown)=>!!value&&typeof value==='object'&&!Array.isArray(value);
const count=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const key=(s:string)=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,96}$/.test(s)&&!(s in Object.prototype);
const species=(s:string)=>FIELD_IDS.includes(s as FieldId);
const cargo=(c:Cargo)=>object(c)&&Object.entries(c).every(([k,n])=>Object.hasOwn(GOODS,k)&&count(n));

export function validRun(r:FrontierRun){
  return object(r)&&key(r.id)&&key(r.map)&&(r.team===0||r.team===1)&&count(r.xp)&&
    Array.isArray(r.banks)&&r.banks.length===2&&cargo(r.banks[0])&&cargo(r.banks[1])&&
    (r.final===undefined||typeof r.final==='boolean')&&
    (r.seen===undefined||Array.isArray(r.seen)&&r.seen.every(species))&&
    (r.kills===undefined||object(r.kills)&&Object.entries(r.kills).every(([id,n])=>species(id)&&count(n)));
}
export function validFrontier(f:FrontierRecord) {
  return object(f)&&cargo(f.stock)&&cargo(f.recovered)&&cargo(f.rival)&&
    Object.entries(f.stock).every(([id,n])=>n<=(f.recovered[id as keyof Cargo]??0))&&
    object(f.upgrades)&&(['pack','vehicle','harvest','resist'] as const).every(k=>count(f.upgrades[k])&&f.upgrades[k]<=2)&&
    object(f.studies)&&Object.entries(f.studies).every(([id,s])=>species(id)&&object(s)&&
      count(s.encounters)&&s.encounters>0&&count(s.kills)&&Array.isArray(s.regions)&&
      s.regions.length>0&&s.regions.length<=s.encounters&&s.regions.every(key)&&new Set(s.regions).size===s.regions.length)&&
    (f.trophy===null||species(f.trophy)&&!!f.studies[f.trophy]?.kills)&&
    object(f.receipts)&&Object.entries(f.receipts).every(([id,r])=>key(id)&&(r===true||validRun(r)&&id===r.id&&!r.final));
}
