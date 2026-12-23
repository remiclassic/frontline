import { slotRoot, lastSlotKey, validId, progressStore } from './CaptainStorage';
import { captainKey, validIdentity } from './Captain';
import {notebookKey,validNotebook} from './AtlasNotebook';
import {discoveriesKey,validDiscoveries} from './CampDiscoveries';
import {forgetWorldSession,worldProgressKey,validWorldProgress} from './WorldProgress';
import {validBook,bookKey} from './Rotation';
import {storyKey,validStory} from './StorySave';
import { HUNTER_KEY, validHunter } from './Hunts';
import {hearthKey,validHearth} from './Hearth';
import {kitFor} from './Kits';
import {ABILITY_PREFIX, validAbilities} from './AbilityLoadout';
import {CLASSES,CLASS_IDS,type ClassId} from '../config';
import { validRealm } from './Realm';
import { LOCKER_KEY, BACKUP_KEY, decodeProfile } from '../loot/Store';
import {validHome,validCounts} from '../warcamp/housing/HomePlan';
import { VERSION } from '../version';
import { validWardrobe } from './Regalia';
import { validCelebrations, validStitchPurchases } from './Career';
import { stitchFeatsKey, validStitchFeats } from './StitchFeats';
import { stitchById } from './Stitches';
import { reconcileStitches } from './StitchWardrobe';
import { MECH_KEY, validMech } from './Mechs';
import { hollowKey, validHollow } from './HollowNight';
import { blackwakeKey, validBlackwake } from './BlackwakeSave';

/** Local backup namespace. Account tokens and sync metadata must stay outside it. */
export const SAVE_PREFIX = 'frontline.';
const LABELS: Record<string, string> = {
  [captainKey]:'Captain and player identity',
  [stitchFeatsKey]:'Armour collection · Challenges and discoveries',
  [LOCKER_KEY]:'Field locker, gear, workshop and specializations',
  [BACKUP_KEY]:'Field locker · recovery copy',
  ...Object.fromEntries(CLASS_IDS.map(cls=>[ABILITY_PREFIX+cls,CLASSES[cls].name+' · Ability bar'])),
  [MECH_KEY]:'Personal mech, heraldry and cockpit keepsake',
  [hollowKey]:'Hollow Night · Powers, escapes, Dawnwoken and Grave Sovereign',
  [storyKey]:'Story Mode · The Ninth Bell',
  [HUNTER_KEY]:'Beast Hunts, armour fittings, materials, professions and expeditions',
  [hearthKey]:'Warcamp, homes, company roll and keepsakes',
  [notebookKey]:'Ascendant · Passenger registers and star charts',
  [discoveriesKey]:'Warcamp · Discoveries, companions and cosmetics',
  [worldProgressKey]:'Ascendant · Field records, favourites and mastery',
  [blackwakeKey]:'Blackwake · Expedition, company roll and standing order',
  'frontline.rotation.v1':'Favourite maps, modes and match queue',
  'frontline.replay.seconds':'Map replay duration',
  'frontline.realm.1.0':'Grand Campaign · slot 1',
  'frontline.realm.1.1':'Grand Campaign · slot 2',
  'frontline.realm.1.2':'Grand Campaign · slot 3',
  'frontline.settings.v1': 'Settings and key bindings',
  'frontline.stats.v1': 'Match statistics',
  'frontline.battle.v1': 'Custom battle setup',
  'frontline.career.v1': 'Service record, Laurels, armour, finishes and celebrations',
  'frontline.maps.v1': 'Battlefields made in the editor',
  'frontline.hints.v1': 'Which tips have been shown',
  'frontline.training.v1': 'Training progress',
  'frontline.journal.v1': 'Field Journal bookmarks',
  'frontline.editor.draft': 'Unsaved editor draft',
  'frontline.bench.v1': 'Benchmark results',
  'frontline.operations': 'Operation progress',
  'frontline.scenarios': 'Scenarios made in the scenario editor',
  'frontline.favourites': 'Favourites in Browse',
  'frontline.recent': 'Recently played',
};
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;
const MAX_BYTES = 6 * 1024 * 1024;

const keys = (store: Store) => {
  const out: string[] = [];
  for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k && k.startsWith(SAVE_PREFIX)) out.push(k); }
  return out.sort();
};

const scopeOf=(key:string)=>key.match(/^frontline\.slot\.[a-f0-9]{32}\.(?=frontline\.)/)?.[0]??'';
export function listSaves(store: Store = localStorage) {
  return keys(store).map(key=>{
    const scope=scopeOf(key),local=key.slice(scope.length);
    let owner='';
    if(scope)try{
      const profile=JSON.parse(store.getItem(scope+captainKey)??'null');
      if(validIdentity(profile))owner=profile.captain.name+' · ';
    }catch{/* Show the record even if its owner is unreadable. */}
    return {key,label:owner+(LABELS[local]??local.slice(SAVE_PREFIX.length)),bytes:(store.getItem(key)??'').length};
  });
}

/** One JSON document holding every save, for backup or moving to another browser. */
export function exportSaves(store: Store = localStorage, now = new Date()) {
  const data: Record<string, string> = {};
  for (const k of keys(store)) data[k] = store.getItem(k) ?? '';
  for(const scope of new Set(Object.keys(data).map(scopeOf))){
    const records:Record<string,string>={};
    for(const key of Object.keys(data))if(scopeOf(key)===scope)records[key.slice(scope.length)]=data[key];
    prepareBackup(records,now);
    for(const [key,value] of Object.entries(records))data[scope+key]=value;
  }
  return JSON.stringify({ app: 'frontline', version: VERSION, exported: now.toISOString(), data }, null, 1);
}
function prepareBackup(data:Record<string,string>,now:Date){
  // A crash between a payment (or Career reset) and mirroring its new
  // balance to the hunter must still produce a self-consistent backup.
  if(data[HUNTER_KEY])try{
    const h=JSON.parse(data[HUNTER_KEY]),career=JSON.parse(data['frontline.career.v1']??'{}');
    if(h?.stitches&&validHunter(h)&&validStitchPurchases(career)){
      const updated=reconcileStitches(h,{},career.stitchPurchases??[]);
      if(updated!==h)data[HUNTER_KEY]=JSON.stringify(updated);
    }
  }catch{ /* Keep unreadable records intact. Import validates them. */ }
  // Mirror recovery on read. A damaged copy must not make an otherwise
  // usable backup unimportable. Keep the original bytes in the export only.
  if(LOCKER_KEY in data||BACKUP_KEY in data){
    const good=decodeProfile(data[LOCKER_KEY]??null)?LOCKER_KEY:
      decodeProfile(data[BACKUP_KEY]??null)?BACKUP_KEY:undefined;
    if(good){
      const other=good===BACKUP_KEY?LOCKER_KEY:BACKUP_KEY;
      if(other in data&&!decodeProfile(data[other])){
        let n=0;
        const prefix='frontline.recovery.raw.'+now.getTime()+'.';
        while(Object.hasOwn(data,prefix+n))n++;
        data[prefix+n]=JSON.stringify({key:other,raw:data[other]});
        data[other]=data[good];
      }else if(!(LOCKER_KEY in data))data[LOCKER_KEY]=data[good];
    }
  }
}

/**
 * Restore saves from an exported document. Nothing is written unless the whole file checks out:
 * right app marker, only Frontline keys, every value a string of valid JSON, sane size.
 */
export function importSaves(text: string, store: Store = localStorage): { ok: boolean; count: number; error?: string } {
  if (text.length > MAX_BYTES) return { ok: false, count: 0, error: 'That file is too large to be a Frontline save.' };
  let doc: unknown;
  try { doc = JSON.parse(text); } catch { return { ok: false, count: 0, error: 'That file is not valid JSON.' }; }
  const d = doc as { app?: unknown; data?: unknown };
  if (!d || typeof d !== 'object' || d.app !== 'frontline' || !d.data || typeof d.data !== 'object' || Array.isArray(d.data)) return { ok: false, count: 0, error: 'That file is not a Frontline save export.' };
  const entries = Object.entries(d.data as Record<string, unknown>);
  for (const [rawKey, v] of entries) {
    const scope=scopeOf(rawKey),k=rawKey.slice(scope.length);
    if (k.startsWith(slotRoot)||!k.startsWith(SAVE_PREFIX) || k.length > 60) return { ok: false, count: 0, error: `Unexpected entry "${k.slice(0, 40)}" in the file.` };
    if (typeof v !== 'string') return { ok: false, count: 0, error: `Entry "${k}" is damaged.` };
    try {
      const value=JSON.parse(v);
      if((k===LOCKER_KEY||k===BACKUP_KEY)&&!decodeProfile(v))throw Error('Invalid field locker');
      if(k===lastSlotKey&&value!==''&&!validId(value))throw Error('Invalid last Captain');
      if(k===captainKey&&(!validIdentity(value)||scope&&value.captainId!==scope.slice(slotRoot.length,-1)))throw Error('Invalid Captain');
      if(k===MECH_KEY&&!validMech(value))throw Error('Invalid mech');
      if(k===hollowKey&&!validHollow(value))throw Error('Invalid Hollow Night record');
      if(k===notebookKey&&!validNotebook(value))throw Error('Invalid atlas notebook');
      if(k===discoveriesKey&&!validDiscoveries(value))throw Error('Invalid Warcamp discoveries');
      if(k===worldProgressKey&&!validWorldProgress(value))throw Error('Invalid field records');
      if(k===blackwakeKey&&!validBlackwake(value))throw Error('Invalid Blackwake record');
      if(k===stitchFeatsKey&&!validStitchFeats(value))throw Error('Invalid armour challenges');
      if(k==='frontline.career.v1'&&!validStitchPurchases(value))throw Error('Invalid armour payments');
      if(k==='frontline.career.v1'&&value?.regalia!==undefined&&!validWardrobe(value.regalia,value.totals??{}))throw Error('Invalid armour collection');
      if(k==='frontline.career.v1'&&value?.celebrations!==undefined&&!validCelebrations(value))throw Error('Invalid celebrations');
      if(k===bookKey&&!validBook(value))throw Error('Invalid rotation');
      if(k===storyKey&&!validStory(value))throw Error('Invalid story');
      if(k===HUNTER_KEY&&(!validHunter(value)||value.furnishings!==undefined&&!validCounts(value.furnishings)))throw Error('Invalid hunter record');
      if(k===HUNTER_KEY&&value.stitches){
        const paid=JSON.parse((d.data as Record<string,string>)[scope+'frontline.career.v1']??'{}').stitchPurchases??[];
        if(value.stitches.owned.some((id:string)=>stitchById(id)?.route==='Laurels'&&!paid.includes(id)))
          throw Error('Missing Laurel purchase');
      }
      if(k===hearthKey&&(!validHearth(value)||value.housing!==undefined&&!validHome(value.housing)))throw Error('Invalid Warcamp');
      if(k==='frontline.replay.seconds'&&![30,90,180].includes(value))throw Error('Invalid duration');
      if(k.startsWith(ABILITY_PREFIX)&&!validAbilities(k.slice(ABILITY_PREFIX.length) as ClassId,value))throw Error('Invalid ability bar');
      if(k.startsWith('frontline.kit.v1.')){
        const cls=k.slice('frontline.kit.v1.'.length) as ClassId;
        if(!CLASS_IDS.includes(cls)||kitFor(cls,value).id!==value)throw Error('Invalid kit');
      }
      if(k.startsWith('frontline.realm.1.')&&!validRealm(value))throw Error('Invalid kingdom');
    } catch { return { ok: false, count: 0, error: `Entry "${k}" is damaged.` }; }
  }
  const original=new Map<string,string|null>();
  try {
    for(const [k,v] of entries){
      const old=store.getItem(k);
      original.set(k,old);
      store.setItem(k,v as string);
      if(store.getItem(k)!==v)throw Error('Save interrupted');
    }
  } catch {
    let restored=true;
    for(const [key,value] of [...original].reverse()){
      try {
        const current=store.getItem(key);
        if(current===value)continue;
        if(current!==(d.data as Record<string,string>)[key]){restored=false;continue;}
        if(value===null)store.removeItem(key);else store.setItem(key,value);
        if(store.getItem(key)!==value)restored=false;
      }
      catch {restored=false;}
    }
    return {ok:false,count:0,error:restored?'Storage full or blocked. Prior data restored.':'Import interrupted and rollback incomplete. Check saved data.'};
  }
  if(Object.hasOwn(d.data,worldProgressKey))forgetWorldSession(store);
  if(entries.some(([k])=>scopeOf(k)&&k.endsWith(worldProgressKey)))forgetWorldSession(progressStore());
  return { ok: true, count: entries.length };
}

export function clearSaves(store: Store = localStorage) {
  const ks = keys(store);
  for (const k of ks) store.removeItem(k);
  forgetWorldSession(store);
  if(ks.some(k=>scopeOf(k)))forgetWorldSession(progressStore());
  return ks.length;
}

/** Keep unreadable data in exports. If the copy fails, leave the source intact.
 * Campaign slots have explicit in-game recovery with their own confirmation. */
export function repairSaves(store: Store = localStorage) {
  const bad: string[] = [];
  for (const k of keys(store)) {
    if(k.slice(scopeOf(k).length).startsWith('frontline.realm.1.'))continue;
    const raw=store.getItem(k);
    if(raw===null)continue;
    try{JSON.parse(raw);continue;}catch{/* malformed record */}
    const archive='frontline.recovery.raw.'+Date.now()+'.'+bad.length;
    const backup=JSON.stringify({key:k,raw});
    try{
      if(store.getItem(archive)!==null)continue;
      store.setItem(archive,backup);
      if(store.getItem(archive)!==backup||store.getItem(k)!==raw)continue;
      store.removeItem(k);
      bad.push(k);
    }catch{/* a blocked or full store must not trigger deletion */}
  }
  return bad;
}
