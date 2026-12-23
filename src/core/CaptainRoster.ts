import { captainKey, captainSlots, type CaptainSlot } from './Captain';
import { lastSlotKey, slotPrefix, selectedSlot,validId } from './CaptainStorage';

export const captainLimit=5;
/** Renderer and device flags still use the ordinary Captain flow. An
 * activity link must reach its destination even on a fresh device. */
export function isCaptainEntry(query: URLSearchParams) {
  return [...query.keys()].every(k =>
    ['webgl','gpu','touch','notouch','nowarm','debug','captain','mobile'].includes(k));
}
export const linkKey=(slot:string)=>'ascendant-sync:'+slot;
export function localCount(slots:CaptainSlot[],db:Storage=localStorage){
  return slots.filter(s=>{
    if(!s.identity)return false;
    try{
      const link=JSON.parse(db.getItem(linkKey(s.id))??'null');
      // Earlier cloud restores used a random local ID distinct from their source.
      const cached=link?.cache??(validId(link?.source)&&link.source!==link.local);
      return !cached||link.local!==s.identity.captainId;
    }catch{return true;}
  }).length;
}
export function fullRoster(db:Storage=localStorage){
  return localCount(captainSlots(db),db)>=captainLimit;
}
export function rosterWrite<T>(fn:()=>T):Promise<T>{
  return navigator.locks?navigator.locks.request('frontline-roster',fn):Promise.resolve().then(fn);
}
// A playing tab holds a shared lock until navigation. Deletion needs exclusive access.
const lockName=(id:string)=>'frontline-playing-'+id;
export function holdCaptain(){
  if(!navigator.locks)return;
  return new Promise<void>((resolve,reject)=>{
    navigator.locks.request(lockName(selectedSlot),{mode:'shared'},()=>{
      resolve();
      return new Promise<void>(()=>{});
    }).catch(reject);
  });
}
export async function removeCaptain(slot:CaptainSlot,name:string){
  if(!navigator.locks)throw Error('Use a browser with Web Locks over HTTPS to delete safely.');
  await navigator.locks.request(lockName(slot.id),{ifAvailable:true},lock=>{
    if(!lock)throw Error('Close other tabs playing this Captain and try again.');
    return rosterWrite(()=>eraseCaptain(localStorage,slot,name));
  });
}

// Original characters predate slot prefixes. Only remove known gameplay keys.
export const captainRecord=/^frontline\.(?:(?:atlas-notebook|blackwake|captain|career|hints|hollow|hunter|locker|mech|range|stats|stitch-feats|story|training|world-progress|world-quest)\.v1|locker\.backup|operations|(?:abilities\.v2|bonds\.1|kit\.v1|realm\.1|warcamp|recovery\.(?:story|[012]))\..+)$/;
export function eraseCaptain(db:Storage,slot:CaptainSlot,name:string){
  const expected=slot.identity;
  if(!expected||name.normalize('NFC')!==expected.captain.name)throw Error('Enter the exact Captain name.');
  const current=captainSlots(db).find(s=>s.id===slot.id)?.identity;
  if(!current||JSON.stringify(current)!==JSON.stringify(expected))throw Error('This save changed. Reload the register.');
  const prefix=slotPrefix(slot.id), keys=new Map<string,string>();
  for(let i=0;i<db.length;i++){
    const k=db.key(i);
    if(k&&(prefix?k.startsWith(prefix):captainRecord.test(k)))keys.set(k,db.getItem(k)!);
  }
  const last=db.getItem(lastSlotKey);
  const metadata=db.getItem(linkKey(slot.id));
  if(metadata!==null)keys.set(linkKey(slot.id),metadata);
  if(last===JSON.stringify(slot.id))keys.set(lastSlotKey,last);
  const identityKey=prefix+captainKey;
  const order=[...[...keys.keys()].filter(k=>k!==identityKey),identityKey];
  try{
    for(const key of order){
      if(db.getItem(key)!==keys.get(key))throw Error('Changed save');
      db.removeItem(key);
      if(db.getItem(key)!==null)throw Error('Blocked');
    }
  }catch{
    for(const [key,value] of keys)if(db.getItem(key)===null)db.setItem(key,value);
    throw Error('Deletion interrupted. Check storage and reload the register.');
  }
}
