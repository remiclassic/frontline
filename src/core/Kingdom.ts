import { DIFFICULTY_IDS, type Difficulty } from '../config';
import type { Match } from '../sim/Match';
import { captureDamage, intact, validDamage, type Damage } from './Aftermath';
import type { Realm } from './Realm';
import { hash2 } from './math';

export const goods=['food','timber','iron','herbs'] as const;
export type Good=typeof goods[number];
type Stock=Record<Good,number>;
export const specialty:Good[]=['timber','herbs','iron','food','iron','timber','herbs','iron','food'];
export const industry=['Royal sawmill','Wintergreen garden','Silver forge','Orchard','Foundry',
  'Fir mill','Apothecary quay','Canyon mine','Sun terraces'];
export const seasons=['Spring','Summer','Autumn','Winter'] as const;
export const season=(r:Realm)=>seasons[(r.turn-1)%seasons.length];
export const seedOf=(r:Realm)=>r.kingdom?.seed??(r.id>>>0);
export type Province={level:number;shortage:number;helped:boolean;damage:Damage;seal?:boolean};
type Road=[number,number];
export type Kingdom={
  seed:number;difficulty:Difficulty;stock:Stock;roads:Road[];towns:Province[];
  lastContract?:number;contracts?:number;huntTurn?:number;frontierTurn?:number;
};
export function charter(seed:number,difficulty:Difficulty='normal'):Kingdom {
  return {seed,difficulty,stock:{food:3,timber:3,iron:2,herbs:1},roads:[],
    towns:Array.from({length:9},()=>({level:0,shortage:0,helped:false,damage:intact()}))};
}
export const kingdom=(r:Realm)=>r.kingdom??charter(seedOf(r));
const within=(n:number,max:number)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
export const adjacent=(a:number,b:number)=>within(a,8)&&within(b,8)&&
  (Math.abs(a-b)===3 || (Math.floor(a/3)===Math.floor(b/3)&&Math.abs(a-b)===1));
export function validKingdom(k:Kingdom) {
  return within(k?.seed,0xffffffff)&&DIFFICULTY_IDS.includes(k.difficulty)&&
    goods.every(g=>within(k.stock?.[g],12))&&Array.isArray(k.towns)&&k.towns.length===9&&
    k.towns.every(t=>within(t?.level,2)&&within(t.shortage,2)&&typeof t.helped==='boolean'&&
      (t.seal===undefined||typeof t.seal==='boolean')&&validDamage(t.damage))&&
    (k.lastContract===undefined||within(k.lastContract,99991231))&&
    (k.huntTurn===undefined||within(k.huntTurn,1000000))&&
    (k.frontierTurn===undefined||within(k.frontierTurn,1000000))&&
    (k.contracts===undefined||within(k.contracts,1000000))&&
    Array.isArray(k.roads)&&k.roads.length<=12&&k.roads.every(p=>Array.isArray(p)&&p.length===2&&p[0]<p[1]&&adjacent(...p))&&
    new Set(k.roads.map(p=>p.join('/'))).size===k.roads.length;
}
function copy(r:Realm) {
  const k=kingdom(r);
  return {...k,towns:k.towns.map(t=>({...t})),stock:{...k.stock},roads:k.roads.slice()};
}
export function supplied(r:Realm,i:number) {
  return r.held.includes(i)&&!r.kingdom?.towns[i].shortage;
}
export const activeRoads=(r:Realm)=>kingdom(r).roads.filter(([a,b])=>supplied(r,a)&&supplied(r,b));
export function regionalBonus(r:Realm,target:number){
  if(!r.kingdom)return 0;
  const reaches=activeRoads(r).some(road=>road.some(j=>j===target||adjacent(j,target)));
  const support=r.held.reduce((sum,j)=>sum+(supplied(r,j)&&(j===target||adjacent(j,target))?r.kingdom!.towns[j].level:0),0);
  return (reaches?8:0)+Math.min(16,4*support);
}

// One report per season, shown before the player commits their force. The
// goods bonus is delivered after any change of ownership, even on a draw.
const events=[
  ['Cherry fair','food','The bakers have packed the last of the winter apples.'],
  ['Freshwater run','herbs','A raft of river mint has reached the apothecary.'],
  ['Pine auction','timber','The hill camps brought a second load of fir.'],
  ['Forge night','iron','The smelters are working by torchlight.'],
  ['Gathering day','herbs','Healers are drying the first mountain thyme.'],
  ['Cider press','food','Families are filling the granary before the frost.'],
  ['Ice sleds','timber','A sled train has crossed the pass.'],
  ['Deep seam','iron','The miners have reopened the lower galleries.']
] as const;
export function report(r:Realm) {
  const index=((r.turn-1)%4)*2+Number(hash2(r.turn,201,seedOf(r))<.5);
  const [title,good,story]=events[index];
  return {title,good,story};
}
export function production(r:Realm,i:number) {
  if(!supplied(r,i))return 0;
  const level=r.kingdom?.towns[i].level??0;
  return 1+level+Number(season(r)==='Summer'&&specialty[i]==='food');
}
export const canVisit=(r:Realm,i:number)=>r.held.includes(i)&&r.threat!==i;
export function finishErrand(r:Realm,i:number):Realm|null {
  if(!canVisit(r,i)||kingdom(r).towns[i].helped)return null;
  const k=copy(r),town=k.towns[i],good=specialty[i];
  town.helped=true;town.shortage=0;
  k.stock[good]=Math.min(12,k.stock[good]+2);
  return {...r,kingdom:k,stores:Math.min(12,r.stores+1)};
}
export type Work='upgrade'|'rebuild'|'road'|'muster'|'trade';
export const workCost=(work:Work,level:number):Partial<Stock>=>{
  switch(work) {
    case 'upgrade':return {timber:2+level,iron:1+level};
    case 'rebuild':return {timber:2};
    case 'road':return {timber:1,iron:1};
    case 'muster':return {food:2,herbs:1};
    case 'trade':return {food:2};
  }
};
export const roadExists=(r:Realm,i:number,j:number)=>kingdom(r).roads.some(p=>p.includes(i)&&p.includes(j));
/** Inputs and costs are checked again here, independently of disabled UI. */
export function publicWorks(r:Realm,i:number,work:Work,j=-1):Realm|null {
  if(!r.held.includes(i))return null;
  const k=copy(r),town=k.towns[i];
  const cost=workCost(work,town.level);
  if(!cost)return null;
  for(const good of goods) {
    k.stock[good]-=cost[good]??0;
    if(k.stock[good]<0)return null;
  }
  const next={...r,kingdom:k};
  switch(work) {
    case 'upgrade':
      if(town.shortage||town.level===2)return null;
      town.level++;break;
    case 'rebuild':
      if(!town.shortage&&!town.damage.parts.length&&!town.damage.wrecks.length)return null;
      town.damage=intact();town.shortage=0;break;
    case 'road':
      if(!adjacent(i,j)||!r.held.includes(j)||roadExists(r,i,j))return null;
      k.roads.push([Math.min(i,j),Math.max(i,j)]);break;
    case 'muster':
      if(r.recruited||r.army===100)return null;
      next.army=Math.min(100,r.army+20);next.recruited=true;break;
    case 'trade':
      if(!within(j,3)||goods[j]==='food'||k.stock[goods[j]]>=12)return null;
      k.stock[goods[j]]++;break;
  }
  return next;
}
/** Keep a guaranteed royal stipend. Even the last besieged region can always
 * play Combined Arms and recruit after two turns. */
export function harvest(r:Realm,next:Realm,m?:Match) {
  const k=copy(r);
  for(const i of r.held) {
    const good=specialty[i];
    k.stock[good]=Math.min(12,k.stock[good]+production(r,i));
    if(k.towns[i].shortage)k.towns[i].shortage--;
  }
  const {good}=report(r);
  k.stock[good]=Math.min(12,k.stock[good]+2);
  const site=k.towns[next.last];
  if(m)site.damage=captureDamage(m,site.damage);
  if(site.damage.parts.length||site.damage.wrecks.length||next.result<=0)
    site.shortage=site.damage.parts.length>=5||site.damage.wrecks.length?2:1;
  next.kingdom=k;
}

/** Local calendar days keep an offline contract stable through reloads, DST
 * changes, and a late-night battle that finishes after midnight. */
export const localDay=(d=new Date())=>d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
type Service=Pick<ReturnType<Match['playerSummary']>,'score'|'captures'|'revives'|'logistics'|'eventsDone'|'built'>;
export function dailyContract(r:Realm,day=localDay()) {
  const seed=seedOf(r);
  const n=1+Math.floor(hash2(day,22,seed)*2),score=50*(n+1);
  const tasks=[
    ['Signal fires','Complete a field event',(a:Service)=>a.eventsDone>=1],
    ['The relief column','Revive '+n+' '+(n===1?'ally':'allies'),(a:Service)=>a.revives>=n],
    ['Survey party','Capture a position',(a:Service)=>a.captures>=1],
    ['Supply train','Earn logistics credit',(a:Service)=>a.logistics>0],
    ['The forester’s guild','Build a structure',(a:Service)=>a.built>0],
  ] as const;
  const [title,goal,success]=tasks[Math.floor(hash2(day,21,seed)*tasks.length)];
  const good=goods[Math.floor(hash2(day,23,seed)*goods.length)];
  return {title,goal:goal+' or score '+score+' points in one played battle.',good,day,
    paid:(r.kingdom?.lastContract??0)>=day,met:(a:Service)=>success(a)||a.score>=score};
}
/** Pay inside the same compare-and-save as the turn, never on auto resolve. */
export function settleContract(r:Realm,next:Realm,day:number,service:Service) {
  const task=dailyContract(r,day),k=next.kingdom;
  if(!k||task.paid||!task.met(service))return;
  k.lastContract=day;
  k.contracts=(k.contracts??0)+1;
  k.stock[task.good]=Math.min(12,k.stock[task.good]+3);
  next.stores=Math.min(12,next.stores+2);
  k.towns[next.last].seal=true;
}
