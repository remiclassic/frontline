import { CLASS_IDS, type ClassId } from '../config';
import { validItem } from '../loot/Catalog';
import type { Item } from '../loot/Types';
import type { FrostSnapshot } from '../sim/Frostfall';
import {frostRescues,rescueFor} from '../sim/FrostRescue';
import { frostEntries, frostSites } from '../world/Frostfall';
import {validField,validLife,type FieldLife,type FrostLife} from './FrostLife';
import {validPost,type FrostPost} from './FrostPost';
import {validStories} from './FrostStories';

export const FROST_CAPACITY=8, FROST_INSURANCE=30, FROST_RECOVERY_MS=30*60*1000;
export const FROST_MISSIONS=[
  {id:'watch',name:'Night shift',description:'Read the final page of the Finch Infirmary register.',
    sites:['aid'],credits:45,rep:1},
  {id:'relay',name:'The lost frequency',description:'Trace a distress call from East Dispatch to the roof of Switch House.',
    sites:['dispatch','switch'],credits:85,rep:2},
  {id:'aurora',name:'The last train',description:'Check the departure log below Platform Seven and the Aurora Institute archive.',
    sites:['tram','aurora'],credits:140,rep:3},
  {id:'bells',name:'Two little bells',description:'Follow the twins from Glass Market to Bellflower House.',
    sites:['hs-market','hs-refuge'],credits:155,rep:3},
  {id:'undercurrent',name:'The eighth car',description:'Trace the train from Hollow Station past Ashwater Pump to Flood Control in the Barricades.',
    sites:['hs-platform','hs-pump','substation'],credits:200,rep:4},
  {id:'rooftops',name:'Above the smoke',description:'Copy the rooftop codes at Ashborn Heights and The Belfry.',
    sites:['hs-ash','hs-belfry'],credits:235,rep:5},
  {id:'window',name:'Window shopping',description:'Recover the last delivery slip at The Winter Arcade and match it to the order on floor 3 of Argent Department Store.',
    sites:['fm-outfit','fm-mall'],credits:165,rep:3},
  {id:'suite',name:'A room with a view',description:'Find a room key on floor 2 of Mile Freight. Visit floor 8 of Opaline Suites.',
    sites:['fm-parcel','fm-suites'],credits:205,rep:4},
  {id:'closing',name:'Closing bell',description:'Trace the last transaction from floor 9 of Crown Exchange to the roof of Gilt Trust.',
    sites:['fm-exchange','fm-trust'],credits:260,rep:5},
];
// Existing cache missions retain their site-based progress semantics.
export const FROST_CONTRACTS=[...FROST_MISSIONS,...frostRescues];

// The journal records the text immediately, even when the cache itself never makes it home.
export const fieldNotes:Record<string,string>={
  'fm-outfit':'Window card · Closed for the storm. All remaining coats have gone to Argent. Ask for Lot 19.',
  'fm-mall':'Picking list · Lot 19. Two hundred children’s coats, each with a house key sewn into the hem.',
  'fm-parcel':'Key packet · Opaline Suites, room 806. Knock twice and tell them the water is still running.',
  'fm-suites':'Guest ledger · No names. Only a long list of people who left warm boots by the door for the next arrivals.',
  'fm-exchange':'Closing tape · The last trade was one hundred shares in the winter gardens. The purchaser lived on the roof.',
  'fm-trust':'Roof diary · The gardens never made a profit. They fed the whole Mile for a winter.',
  aid:'Finch register · Midnight. No heat left. We stitched little copper bells into the last six coats.',
  bakery:'Order slip · Two hundred rolls for Lantern Yard. No charge. Save a seat on the southbound bus for my son.',
  refuge:'Hostel door · If you find the twins, listen for the bells on their coats. We will wait in the yard.',
  dispatch:'Dispatch log · Channel nine is still calling. The operator at Switch House left three winters ago.',
  switch:'Roof recorder · The voice on channel nine is my own. It is reading tomorrow’s weather.',
  tram:'Departure log · Seven cars entered the north tunnel. The signal at Aurora counted eight.',
  aurora:'Aurora memo · The eighth car has no wheels. When we opened it, the first snow fell indoors.',
  substation:'Maintenance log · The pumps run with the mains disconnected. Under the water I can hear a train.',
  'hs-market':'Market ledger · Two small coats, six tins of milk. Paid in copper bells. Send the change to Bellflower.',
  'hs-refuge':'Intake book · The twins are asleep upstairs. We hung their bells on the door so they will hear their father come home.',
  'hs-platform':'Hollow Station · The night guard saw an eighth carriage. Only its reflection stopped at the platform.',
  'hs-pump':'Valve log · Every night at 03:17 the water starts running uphill toward Flood Control.',
  'hs-ash':'Charred roster · All crews off the north roofs by dusk. If the bell rings twice, ignore the first signal.',
  'hs-belfry':'Brass plate · The bells were removed thirty winters ago. Someone still oils the ropes.',
  'hs-hotel':'Room 801 · The front desk is gone. The old switchboard still calls up for breakfast orders.',
  'hs-law':'Tenant notice · A footbridge is a shared hallway. Leave your boots on your side.',
};

// Trade goods are converted at the point of custody. Only the key is read from
// the save, so a malformed amount can never become a locker credit.
export const frostGoods={
  enamel:{name:'Enamel fare tokens',rarity:0,value:12,cost:{scrap:2}},
  filter:{name:'Respirator filters',rarity:1,value:18,cost:{scrap:2,tech:1}},
  spool:{name:'Copper motor coil',rarity:1,value:23,cost:{scrap:5}},
  record:{name:'Glass memory plate',rarity:2,value:34,cost:{tech:3}},
  battery:{name:'Cryocell',rarity:3,value:59,cost:{tech:3,core:1}},
  prism:{name:'Aurora prism',rarity:4,value:90,cost:{tech:4,alloy:1}},
  hide:{name:'Frost Stalker pelt',rarity:2,value:35,cost:{hide:3}},
  fang:{name:'Porcelain fang',rarity:3,value:57,cost:{hide:3,core:1}},
};
export type FrostGood=keyof typeof frostGoods;
export type FrostItem={id:string;name:string;rarity:number;value:number;note?:string}&(
  {gear:Item;good?:never}|{gear?:never;good:FrostGood}
);
export type FrostPos={x:number;y:number;z:number};
export type FrostStats={time:number;distance:number;kills:number};
export type FrostCheckpoint=FrostPos&FrostStats&{hp:number;exposure:number;resume?:FrostSnapshot;waypoint?:string;hour?:number};
export type FrostResult='dead'|'abandoned'|'extracted';
export interface FrostRun {
  startDark?:boolean;
  field?:FieldLife;
  id:string;mission:string;entry:string;insured:boolean;squad?:boolean;cls?:ClassId;
  level:number;bag:FrostItem[];secured:FrostItem[];opened:string[];stage:number;
  checkpoint?:FrostCheckpoint;
}
export interface FrostReport extends FrostStats {
  nightPay?:number;
  result:FrostResult;mission:string;completed:boolean;secured:FrostItem[];lost:FrostItem[];
  value:number;xp:number;credits:number;rep:number;
}
export interface FrostState {
  /** Mission IDs on the permanent New Lands passenger list. */
  rescued?:string[];
  stories?:string[];
  post?:FrostPost;
  city?:FrostLife;
  version:1;revision:number;runs:number;rep:number;records:string[];
  death?:FrostPos&{expires:number;items:FrostItem[]};
  active?:FrostRun;report?:FrostReport;
}

const count=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const positive=(n:number)=>Number.isFinite(n)&&n>=0;
const validPoint=(p:FrostPos)=>[p.x,p.y,p.z].every(n=>Number.isFinite(n)&&Math.abs(n)<=500);
const validStats=(s:FrostStats)=>positive(s.time)&&positive(s.distance)&&count(s.kills);
const siteIds=new Set(frostSites.map(s=>s.id));
const notes=new Set(Object.values(fieldNotes));
export const beastId=(id:string)=>typeof id==='string'&&/^frost-\d{1,16}$/.test(id);
const validOrigin=(id:string)=>siteIds.has(id)||beastId(id);
const validFind=(i:FrostItem,runs:number)=>{
  const m=typeof i.id==='string'&&/^ff-([1-9]\d*)-(.+)$/.exec(i.id);
  if(!m||Number(m[1])>runs||!validOrigin(m[2])||i.note!==fieldNotes[m[2]])return false;
  const descriptor=i.gear??frostGoods[i.good!];
  if(!descriptor||i.name!==descriptor.name||i.value!==descriptor.value||i.rarity!==descriptor.rarity)return false;
  if(i.gear!==undefined)return i.good===undefined&&i.gear.id===i.id&&validItem(i.gear);
  return typeof i.good==='string'&&Object.hasOwn(frostGoods,i.good);
};

/** Legacy lockers omit the optional district. Once added it shares the locker
 * revision, backup and import checks. Reports are history, never claim tickets. */
export function validFrostState(s:FrostState){
  try{
    if(s.stories!==undefined&&!validStories(s.stories))return false;
    if(s.post!==undefined&&!validPost(s.post))return false;
    if(s.city!==undefined&&!validLife(s.city)||s.active?.field!==undefined&&!validField(s.active.field))return false;
    if(s.version!==1||![s.runs,s.revision,s.rep].every(count)||!Array.isArray(s.records)||
      new Set(s.records).size!==s.records.length||!s.records.every(n=>notes.has(n)))return false;
    if(s.rescued!==undefined&&(!Array.isArray(s.rescued)||s.rescued.length>Math.min(s.runs,frostRescues.length)||
      new Set(s.rescued).size!==s.rescued.length||!s.rescued.every(id=>!!rescueFor(id))))return false;
    const seen=new Set<string>();
    function checkItems(items:FrostItem[],limit:number){
      if(!Array.isArray(items)||items.length>limit)return false;
      for(const i of items){
        if(!validFind(i,s.runs)||seen.has(i.id))return false;
        seen.add(i.id);
      }
      return true;
    }
    if(s.death!==undefined){
      const d=s.death;
      if(!validPoint(d)||!count(d.expires)||!checkItems(d.items,FROST_CAPACITY)||!d.items.length)return false;
    }
    if(s.active!==undefined){
      const a=s.active,mission=FROST_CONTRACTS.find(m=>m.id===a.mission),c=a.checkpoint;
      if(!mission||!s.runs||a.id!=='ff-'+s.runs||typeof a.insured!=='boolean'||
        (s.rescued?.length??0)>=s.runs||
        a.startDark!==undefined&&typeof a.startDark!=='boolean'||
        a.squad!==undefined&&typeof a.squad!=='boolean'||a.cls!==undefined&&!CLASS_IDS.includes(a.cls)||
        !frostEntries.some(e=>e.name===a.entry)||!count(a.level)||a.level<1||a.level>50||
        !Array.isArray(a.opened)||!a.opened.every(validOrigin)||new Set(a.opened).size!==a.opened.length||
        (rescueFor(a.mission)
          ?a.startDark!==true||s.rescued?.includes(a.mission)||(a.stage!==0&&a.stage!==1)
          :a.stage!==mission.sites.filter(id=>a.opened.includes(id)).length)||
        !checkItems(a.bag,FROST_CAPACITY)||!checkItems(a.secured,1)||
        [...a.bag,...a.secured].some(i=>i.id.startsWith(a.id+'-')&&!a.opened.includes(i.id.slice(a.id.length+1))))return false;
      if(c!==undefined&&(!validStats(c)||!validPoint(c)||!positive(c.hp)||c.hp===0||
        c.hour!==undefined&&(!positive(c.hour)||c.hour>=24)||
        c.waypoint!==undefined&&(typeof c.waypoint!=='string'||c.waypoint.length>40)||
        !positive(c.exposure)||c.exposure>100||c.resume!==undefined&&(!c.resume||typeof c.resume!=='object')))return false;
    }
    if(s.report!==undefined){
      const r=s.report;
      seen.clear();
      if(!validStats(r)||![r.value,r.xp,r.credits,r.rep].every(count)||typeof r.completed!=='boolean'||
        r.nightPay!==undefined&&(!count(r.nightPay)||r.nightPay>r.credits)||
        !['extracted','dead','abandoned'].includes(r.result)||!FROST_CONTRACTS.some(m=>m.id===r.mission)||
        rescueFor(r.mission)&&(r.completed!==!!s.rescued?.includes(r.mission)||r.completed&&r.result!=='extracted')||
        !checkItems(r.lost,FROST_CAPACITY)||!checkItems(r.secured,FROST_CAPACITY+1))return false;
    }
    return true;
  }catch{return false;}
}
