import { captainKey } from './Captain';
import { captainRecord,linkKey } from './CaptainRoster';
import { slotPrefix } from './CaptainStorage';
import { capture,decode } from './CloudSnapshot';
import type { Link } from './Cloud';

// This is outside the manual save namespace. The roster lock covers the
// complete synchronous write, including the verified link metadata.
const journal='ascendant-pending-install';
type Before={slot:string;values:Record<string,string|null>};

export function recoverInstall(db:Storage){
  const entry=db.getItem(journal);
  if(!entry)return;
  const {slot,values}:Before=JSON.parse(entry);
  const prefix=slotPrefix(slot);
  for(const [k,value] of Object.entries(values)){
    if(k!==linkKey(slot)&&!(k.startsWith(prefix)&&captainRecord.test(k.slice(prefix.length))))
      throw Error('Invalid recovery record.');
    if(value!==null&&typeof value!=='string')throw Error('Invalid recovery data.');
  }
  // Release space occupied by new records before restoring the old ones.
  for(const k of Object.keys(values))if(db.getItem(k)!==values[k])db.removeItem(k);
  for(const [k,v] of Object.entries(values)){
    if(v!==null&&db.getItem(k)!==v)db.setItem(k,v);
    if(db.getItem(k)!==v)throw Error('Free device storage and reopen Frontline to finish recovery.');
  }
  db.removeItem(journal);
}

export function install(db:Storage,slot:string,link:Link,raw:string,expected:string|null){
  const {data}=decode(raw,link.source);
  const prefix=slotPrefix(slot);
  if(db.getItem(journal))throw Error('Reload Frontline to finish save recovery.');
  if(expected===null){
    if(!prefix)throw Error('An unused slot is required.');
    for(let i=0;i<db.length;i++)if(db.key(i)?.startsWith(prefix))throw Error('Slot occupied.');
  }else if(capture(db,slot,link.source).raw!==expected){
    throw Error('Device progress changed. Retry to check the latest save.');
  }
  const previous=expected===null?{}:decode(expected,link.source).data;
  const next=new Map<string,string|null>();
  for(const k of Object.keys(previous))if(!Object.hasOwn(data,k))next.set(prefix+k,null);
  for(const [k,v] of Object.entries(data))if(k!==captainKey)next.set(prefix+k,v);
  next.set(prefix+captainKey,JSON.stringify({...JSON.parse(data[captainKey]),captainId:link.local}));
  next.set(linkKey(slot),JSON.stringify(link));
  const values:Before['values']={};
  for(const [k,v] of next){
    const old=db.getItem(k);
    if(old!==v)values[k]=old;
  }
  const backup=JSON.stringify({slot,values});
  db.setItem(journal,backup);
  if(db.getItem(journal)!==backup)throw Error('Device backup failed.');
  try{
    for(const [k,v] of next){
      if(!Object.hasOwn(values,k))continue;
      if(v===null)db.removeItem(k);else db.setItem(k,v);
      if(db.getItem(k)!==v)throw Error('Incomplete save.');
    }
    if(capture(db,slot,link.source).raw!==raw)throw Error('Snapshot mismatch.');
    db.removeItem(journal);
  }catch{
    recoverInstall(db);
    throw Error('Could not install cloud progress. Your previous save is intact. Check device storage.');
  }
}
