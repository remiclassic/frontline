import { captainKey, loadIdentity, validIdentity } from './Captain';
import { captainRecord, fullRoster } from './CaptainRoster';
import { newId, slotPrefix, slotStore, validId } from './CaptainStorage';
import { importSaves } from './SaveData';
import { DRILLS } from './Training';
import { finished,storyKey } from './StorySave';

type Records = Record<string,string>;
export type Snapshot = {version:1; id:string; data:Records};

export function checkpointSummary(raw:string,id:string,other?:string){
  const {data}=decode(raw,id);
  const career=JSON.parse(data['frontline.career.v1']??'{}');
  const training=JSON.parse(data['frontline.training.v1']??'{}');
  const xp=Number.isFinite(career?.xp)?career.xp:0;
  const matches=Array.isArray(career?.history)?career.history.length:0;
  const drills=Array.isArray(training?.done)?training.done.length:0;
  const parts=[xp.toLocaleString()+' XP',matches+' recent match'+(matches===1?'':'es'),
    drills+' drill'+(drills===1?'':'s')];
  if(data[storyKey]){
    const story=JSON.parse(data[storyKey]);
    parts.push('Story '+story.selected+' ('+finished(story)+'/16 chapters)');
  }
  if(other&&drills){
    const comparison=JSON.parse(decode(other,id).data['frontline.training.v1']??'{}');
    const elsewhere=new Set(Array.isArray(comparison?.done)?comparison.done:[]);
    const unique=DRILLS.filter(d=>training.done.includes(d.id)&&!elsewhere.has(d.id));
    if(unique.length)parts.push('Only here — '+unique.map(d=>d.title).join(', '));
  }
  return parts.join(' · ');
}

function keys(db:Storage){
  return Array.from({length:db.length},(_,i)=>db.key(i)!).filter(Boolean).sort();
}

// Validate using the same schema and cross-record checks as manual imports.
// The scratch store prevents validation from touching a live captain.
export function decode(raw:string,id:string):Snapshot{
  const s=JSON.parse(raw);
  if(!validId(id)||s?.version!==1||s.id!==id||!s.data||typeof s.data!=='object'||
    Array.isArray(s.data)||Object.keys(s.data).some(k=>!captainRecord.test(k)))
    throw Error('Unknown save format. Update Frontline before continuing.');
  const scratch=new Map<string,string>();
  const result=importSaves(JSON.stringify({app:'frontline',data:s.data}),{
    length:0,key:()=>null,getItem:k=>scratch.get(k)??null,
    setItem:(k,v)=>scratch.set(k,v),removeItem:k=>scratch.delete(k)
  });
  if(!result.ok)throw Error(result.error);
  const identity=JSON.parse(s.data[captainKey]??'null');
  if(!validIdentity(identity)||identity.captainId!==id)throw Error('Captain identity mismatch.');
  return s;
}

export function capture(db:Storage,slot:string,source?:string){
  const store=slotStore(db,slot), identity=loadIdentity(store);
  if(!identity?.captainId||slot&&slot!==identity.captainId)throw Error('Register or repair this Captain first.');
  const id=source??identity.captainId;
  const data:Records={};
  for(const k of keys(store)){
    if(!captainRecord.test(k)){
      if(slot)throw Error('Unrecognized Captain record. Export a backup before continuing.');
      continue;
    }
    const value=store.getItem(k);
    if(value===null)throw Error('Save changed during backup.');
    data[k]=k===captainKey?JSON.stringify({...identity,captainId:id}):value;
  }
  const raw=JSON.stringify({version:1,id,data});
  decode(raw,id);
  return {raw,id,name:identity.captain.name};
}

// Always stage into unused space. Publish identity last so a partial copy
// cannot appear in the picker, even after a crash. No existing key is replaced.
export function restoreCopy(db:Storage,raw:string,id:string){
  const {data}=decode(raw,id);
  if(fullRoster(db))throw Error('Roster full. Free a local slot first. Cloud saves are unchanged.');
  const slot=newId(),prefix=slotPrefix(slot);
  if(keys(db).some(k=>k.startsWith(prefix)))throw Error('Slot occupied. Try again.');
  const store=slotStore(db,slot), written:string[]=[];
  try{
    for(const k of [...Object.keys(data).filter(k=>k!==captainKey),captainKey]){
      const v=k===captainKey?JSON.stringify({...JSON.parse(data[k]),captainId:slot}):data[k];
      store.setItem(k,v);
      written.push(k);
      if(store.getItem(k)!==v)throw Error();
    }
    if(capture(db,slot,id).raw!==raw)throw Error();
    return slot;
  }catch{
    for(const k of written.reverse())store.removeItem(k);
    throw Error('Could not verify the new copy. Check device storage. Original saves are unchanged.');
  }
}
