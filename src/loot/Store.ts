import { progressStore } from '../core/CaptainStorage';
import { FIELD_IDS } from '../core/FrontierLedger';
import { validFrostState, type FrostReport, type FrostState } from '../core/FrostfallSave';
import { FACTIONS } from '../sim/Factions';
import { POWERS } from '../sim/Powers';
import { NAMED, SETS, STAT_CAPS, restoreItemFields, validItem, type Stat } from './Catalog';
import { acquire, applyAction, checkBuild, currentWeek, emptyWeek, roll, space, targets, validName } from './Economy';
import { MATERIALS, PARTS, type Action, type Loadout, type Profile } from './Types';
import { validGarage } from './Fleet';
import { validExpeditions } from './ExpeditionRanks';

export const LOCKER_KEY='frontline.locker.v1', BACKUP_KEY='frontline.locker.backup';
type Store=Pick<Storage,'getItem'|'setItem'>;
/** Serialize the complete read/validate/write in supporting browsers. The
 * revision and raw-value checks still apply on platforms without Web Locks. */
export function withLockerLock<T>(operation:()=>T):Promise<T>{
  if(globalThis.navigator?.locks)return navigator.locks.request(LOCKER_KEY,operation);
  return Promise.resolve(operation());
}
export type Result={ok:boolean;message:string;profile:Profile};
const uuid=()=>globalThis.crypto?.randomUUID?.()??Math.random().toString(36).slice(2)+Date.now().toString(36);
const sessionOwner=uuid();

export function newProfile(owner:string=sessionOwner):Profile {
  const p:Profile={
    version:1,revision:0,next:1,owner,xp:0,credits:200,
    materials:{scrap:12,tech:3,hide:0,core:0,alloy:0,scale:0,claw:0,horn:0,bone:0,venom:0,crystal:0},supplies:{ammo:1,medical:1,repair:1},
    equipped:{},mods:{},specs:{},items:[],pending:[],library:{},loadouts:{},fleet:{},
    collection:[],blueprints:[],rep:{},hunts:{},receipts:{},pity:0,bosses:0,
    weekly:emptyWeek(),history:[],autoCollect:true,target:'any',display:''
  };
  // Preserve the existing class kit until the player elects to replace a slot.
  for(const opts of [
    {kind:'weapon',baseId:'rifle',rarity:1},{kind:'armor',slot:'chest',rarity:2},
    {kind:'mod',baseId:'optic',rarity:1},{kind:'skill',baseId:'mending',rarity:1},
  ] as const)acquire(p,roll(p,'Warcamp issue','issue-'+p.next,{...opts,seed:4110+p.next}));
  return p;
}
const plain=(v:unknown)=>!!v&&typeof v==='object'&&!Array.isArray(v);
const count=(v:number)=>Number.isSafeInteger(v)&&v>=0;
const safe=(id:string)=>typeof id==='string'&&/^[\w-]{1,128}$/.test(id)&&!(id in Object.prototype);
const ledger=(obj:Record<string,number>,allowed?:(k:string)=>boolean)=>plain(obj)&&Object.entries(obj)
  .every(([k,v])=>safe(k)&&count(v)&&(!allowed||allowed(k)));
const strings=(arr:string[])=>Array.isArray(arr)&&arr.every(safe)&&new Set(arr).size===arr.length;
const species=(id:string)=>FIELD_IDS.some(key=>key===id);
const securedValue=(report:FrostReport)=>report.secured.reduce((sum,item)=>sum+item.value,0);
export function validProfile(p:Profile):boolean {
  try{
    if(!plain(p)||p.version!==1||!safe(p.owner)||![p.xp,p.credits,p.revision,p.next,p.pity,p.bosses].every(count)||!p.next||
      p.frostfall!==undefined&&!validFrostState(p.frostfall)||
      p.frostfall?.report&&p.frostfall.report.value!==securedValue(p.frostfall.report)||
      p.garage!==undefined&&!validGarage(p.garage)||
      p.expeditions!==undefined&&!validExpeditions(p.expeditions)||
      !ledger(p.materials)||Object.keys(p.materials).length!==Object.keys(MATERIALS).length||
      !Object.keys(MATERIALS).every(k=>Object.hasOwn(p.materials,k))||
      !ledger(p.supplies)||Object.keys(p.supplies).length!==3||![p.supplies.ammo,p.supplies.medical,p.supplies.repair].every(n=>count(n)&&n<=20)||
      !plain(p.library)||!Object.entries(p.library).every(([k,v])=>Object.hasOwn(STAT_CAPS,k)&&count(v)&&v>0&&v<=STAT_CAPS[k as Stat])||
      !ledger(p.receipts)||!ledger(p.hunts,species)||!ledger(p.rep,k=>Object.hasOwn(FACTIONS,k))||
      !strings(p.collection)||!strings(p.blueprints)||!p.blueprints.every(k=>[NAMED,SETS,POWERS].some(o=>Object.hasOwn(o,k)))||
      typeof p.autoCollect!=='boolean'||typeof p.target!=='string'||!Object.hasOwn(targets,p.target)||!(p.display===''||species(p.display)&&p.hunts[p.display])||
      ![p.weekly.week,p.weekly.missions,p.weekly.support,p.weekly.bosses].every(count)||
      !Array.isArray(p.history)||!p.history.every(s=>typeof s==='string'&&s.length<=512)||
      !Array.isArray(p.items)||!Array.isArray(p.pending)||space(p)<0||space(p,true)<0)return false;
    const ids=new Set<string>();
    for(const i of [...p.items,...p.pending]){
      const n=Number(i.id.slice(p.owner.length+1));
      if(!Number.isSafeInteger(n)||n<1||n>=p.next||i.id!==p.owner+'-'+n||ids.has(i.id)||!validItem(i))return false;
      ids.add(i.id);
    }
    function valid(l:Loadout){
      if(!plain(l)||!plain(l.equipped)||!plain(l.mods)||!plain(l.specs))return false;
      checkBuild(p,l);
      return true;
    }
    return plain(p.fleet)&&valid(p)&&plain(p.loadouts)&&Object.keys(p.loadouts).length<=6&&
      Object.entries(p.loadouts).every(([k,l])=>validName(k)&&valid(l));
  }catch{return false;}
}
/** Earlier service records seed reputation and earned trophies once, without
 * withdrawing anything from the hunter, housing or career saves. */
function migrate(s:Store){
  const p=newProfile();
  try{
    const career=JSON.parse(s.getItem('frontline.career.v1')??'null');
    if(count(career?.xp)){
      // A restored journal credits co-op XP separately, even when the locker was lost.
      const coop=Object.keys(career.totals??{}).filter(k=>k.startsWith('coop-')&&career.totals[k]===1)
        .reduce((xp,k)=>xp+(k.endsWith('-win')?100:25),0);
      p.xp=Math.min(2000,Math.floor(Math.max(0,career.xp-coop)/10));
    }
    for(const id of Object.keys(FACTIONS)){
      const n=career?.totals?.['rep_'+id];
      if(n&&count(n))p.rep[id]=n;
    }
    const h=JSON.parse(s.getItem('frontline.hunter.v1')??'null');
    for(const id of FIELD_IDS){
      const wins=h?.records?.[id]?.wins,kills=h?.frontier?.studies?.[id]?.kills;
      const n=(count(wins)?wins:0)+(count(kills)?kills:0);
      if(n&&count(n))p.hunts[id]=n;
    }
    if(Object.keys(p.hunts).length)p.blueprints.push('ironfang');
  }catch{ /* An unrelated corrupt record must not block the locker. */ }
  return p;
}
function restoreFrostGear({active,death,report}:FrostState){
  // Check the saved manifest against its original rolls before updating prices.
  // Only the displayed secured value changes. Paid rewards stay historical.
  if(report&&(!count(report.value)||report.value!==securedValue(report)))return false;
  for(const list of [active?.bag,active?.secured,death?.items,report?.lost,report?.secured]){
    if(list===undefined)continue;
    if(!Array.isArray(list))return false;
    for(const item of list){
      const gear=item.gear;
      if(gear===undefined)continue;
      if(item.name!==gear.name||item.value!==gear.value||!restoreItemFields(gear))return false;
      item.name=gear.name;
      item.value=gear.value;
    }
  }
  if(report)report.value=securedValue(report);
  return true;
}
export function decodeProfile(raw:string|null):Profile|undefined{
  if(raw===null)return;
  try{
    const p=JSON.parse(raw);
    if(p?.version!==1)return;
    p.pending??=[];p.fleet??={};
    if(plain(p.materials)&&Object.keys(PARTS).every(k=>!Object.hasOwn(p.materials,k)))
      for(const k of Object.keys(PARTS))p.materials[k]=0;
    if(validProfile(p))return p;
    // Older saves can contain stale catalogue text, prices and gear scores.
    // Repair only the parsed copy. The next transaction persists the migration.
    if(!Array.isArray(p.items)||!Array.isArray(p.pending))return;
    const blades=new Set<string>();
    for(const list of [p.items,p.pending])for(const item of list){
      const old=item.slot;
      if(!restoreItemFields(item))return;
      if(old==='secondary'&&item.slot==='melee')blades.add(item.id);
    }
    // Move only links to actual migrated items. Never overwrite another slot.
    if(blades.size)for(const {equipped} of [p,...Object.values(p.loadouts)] as Loadout[]){
      if(equipped.secondary&&blades.has(equipped.secondary)&&!Object.hasOwn(equipped,'melee')){
        equipped.melee=equipped.secondary;
        delete equipped.secondary;
      }
    }
    if(p.frostfall!==undefined&&!restoreFrostGear(p.frostfall))return;
    if(validProfile(p))return p;
  }catch{ /* Caller will try recovery. */ }
}
function load(store:Store){
  const raw=store.getItem(LOCKER_KEY);
  const current=decodeProfile(raw);
  if(current)return {p:current,raw,healthy:true};
  const backup=store.getItem(BACKUP_KEY), recovered=decodeProfile(backup);
  if(recovered)return {p:recovered,raw,healthy:false};
  if(raw!==null||backup!==null)throw Error('Locker save damaged. Restore a backup in About & Data.');
  return {p:migrate(store),raw,healthy:true};
}
function refreshWeek(p:Profile){
  if(p.weekly.week<currentWeek())p.weekly=emptyWeek();
  return p;
}
export function readLocker(store?:Store){
  try{
    const {p,healthy}=load(store??progressStore());
    return {profile:refreshWeek(p),warning:healthy?'':'Showing the last good backup. Your next change will restore it.'};
  }catch(e){
    return {profile:newProfile(),warning:e instanceof Error&&e.name==='Error'?e.message:
      'Storage unavailable. Preview only. Check site permissions.'};
  }
}
export const readProfile=(store?:Store):Profile=>readLocker(store).profile;
/** Both the receipt and its contents live in one document. No observable
 * mutation precedes commit. A stale menu never replays an action on new data. */
export function commit(change:(draft:Profile)=>string,expectedRevision?:number,store?:Store):Result{
  let before:Profile|undefined;
  try{
    const s=store??progressStore(),{p,raw,healthy}=load(s);
    before=refreshWeek(p);
    const conflict='Locker changed in another tab. Review the refreshed contents.';
    if(expectedRevision!==undefined&&p.revision!==expectedRevision)throw Error(conflict);
    const draft=structuredClone(p);
    const message=change(draft);
    draft.revision++;
    draft.history.length=Math.min(24,draft.history.length);
    if(!validProfile(draft))throw Error('Invalid locker change. Nothing spent.');
    const next=JSON.stringify(draft);
    if(s.getItem(LOCKER_KEY)!==raw)throw Error(conflict);
    // A full origin may lack space to grow yesterday's backup. Preserve it
    // and still allow a smaller primary (sale or salvage) to free storage.
    let skippedBackup=false;
    if(healthy&&raw!==null){
      try{s.setItem(BACKUP_KEY,raw);}
      catch(e){
        if(!(e instanceof Error&&e.name==='QuotaExceededError'&&next.length<raw.length))throw e;
        skippedBackup=true;
      }
    }
    if(s.getItem(LOCKER_KEY)!==raw)throw Error(conflict);
    s.setItem(LOCKER_KEY,next);
    if(s.getItem(LOCKER_KEY)!==next)throw Error('Locker write interrupted. Check storage.');
    return {ok:true,message:skippedBackup?message+' · Storage low, backup unchanged':healthy?message:'Backup recovered · '+message,profile:draft};
  }catch(e){
    const message=e instanceof Error&&e.name==='Error'?e.message:'Storage unavailable. Check space and site permissions.';
    return {ok:false,message,profile:before??readProfile(store)};
  }
}
export const transact=(a:Action,expectedRevision?:number,store?:Store)=>commit(p=>applyAction(p,a),expectedRevision,store);
