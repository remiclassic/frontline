import { STAT_CAPS } from '../src/loot/Catalog';
import { applyAction, currentWeek, emptyWeek, validName } from '../src/loot/Economy';
import { settleReward, type Award } from '../src/loot/Rewards';
import { decodeProfile, newProfile, validProfile } from '../src/loot/Store';
import { SLOTS, type Action, type Profile, type Supply } from '../src/loot/Types';

/** A production adapter must atomically compare and replace the entire row.
 * Null means insert only if the owner has no row. Never delete and recreate
 * profiles to recover from an invalid record or a storage failure. */
export interface LootStore {
  read(owner:string):Promise<string|null>;
  compareAndSwap(owner:string,expected:string|null,next:string):Promise<boolean>;
}

/** Single-process reference implementation. Contents expire on restart. */
export class MemoryLootStore implements LootStore {
  private rows=new Map<string,string>();
  async read(owner:string) { return this.rows.get(owner)??null; }
  async compareAndSwap(owner:string,expected:string|null,next:string) {
    if ((this.rows.get(owner)??null)!==expected) return false;
    this.rows.set(owner,next);
    return true;
  }
}

type LockerAction=Exclude<Action,{type:'use'}>;
export type LockerIntent={revision:number;action:LockerAction};
export type LootReply=
  | {ok:true;profile:Profile;message:string}
  | {ok:false;reason:'invalid'|'conflict'|'denied';message:string};
export interface LockerSession {
  read():Promise<Profile>;
  submit(message:unknown):Promise<LootReply>;
}
const denied=(reason:'invalid'|'conflict'|'denied',message:string):LootReply=>({ok:false,reason,message});
const conflict=()=>denied('conflict','Refresh your locker before trying again.');
const key=(v:unknown):v is string=>typeof v==='string'&&/^[\w-]{1,128}$/.test(v)&&!(v in Object.prototype);
const counter=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
function checkOwner(owner:string){
  if (!key(owner)||owner.length>90) throw Error('Invalid host account key.');
}
function plain(v:unknown):v is Record<string,unknown> {
  if(!v||typeof v!=='object'||Array.isArray(v))return false;
  const proto=Object.getPrototypeOf(v);
  if(proto!==Object.prototype&&proto!==null)return false;
  return Reflect.ownKeys(v).every(k=>{
    const d=Object.getOwnPropertyDescriptor(v,k);
    return typeof k==='string'&&!!d?.enumerable&&'value' in d;
  });
}

// Only flat locker intents cross this boundary. Deny extra fields even on a
// valid command. Active play (including consumption) stays on the host.
const fields={
  equip:['id','slot'],assign:['id'],unassign:['id'],refit:['id','part'],unequip:['slot'],
  install:['id','weapon'],remove:['id'],upgrade:['id'],sell:['id'],salvage:['id'],stash:['id'],
  favorite:['id'],lock:['id'],junk:['id'],seen:['id'],extract:['id','index'],optimize:['id','index'],
  calibrate:['id','index','stat'],save:['name'],load:['name'],delete:['name'],bulkSell:[],bulkSalvage:[],
  reset:[],autoCollect:[],claim:[],buy:['id'],craft:['id'],spec:['id'],target:['id'],display:['id']
} satisfies Record<LockerAction['type'],string[]>;
function validField(type:string,k:string,v:unknown) {
  switch(k) {
    case 'slot':return SLOTS.some(s=>v===s);
    case 'name':return typeof v==='string'&&validName(v)&&v.trim()===v;
    case 'index':return counter(v)&&v<4;
    case 'stat':return typeof v==='string'&&Object.hasOwn(STAT_CAPS,v);
    case 'id':return key(v)||type==='display'&&v==='';
    case 'part':case 'weapon':return key(v);
    default:return false;
  }
}
function parse(message:unknown):LockerIntent|undefined {
  if(!plain(message)||Object.keys(message).length!==2||!Object.hasOwn(message,'revision')||
      !Object.hasOwn(message,'action')||!counter(message.revision)||!plain(message.action))return;
  const a=message.action;
  if(!Object.hasOwn(a,'type')||typeof a.type!=='string'||!Object.hasOwn(fields,a.type))return;
  const allowed:string[]=fields[a.type as LockerAction['type']];
  if(Object.keys(a).some(k=>k!=='type'&&!allowed.includes(k)))return;
  for(const k of allowed){
    if(!Object.hasOwn(a,k)){
      if(k==='slot'&&a.type==='equip')continue;
      return;
    }
    if(!validField(a.type,k,a[k]))return;
  }
  // Snapshot primitives before the first await, including for in-process hosts.
  return {revision:message.revision,action:{...a} as LockerAction};
}

/** Host-only API. Bind a session to the authenticated account's opaque
 * public locker key. A transport should expose only session.read and
 * session.submit. Match results and supply use come from the simulation.
 * Each accepted intent consumes its revision exactly once across all hosts. */
export class LootAuthority {
  constructor(private readonly store:LootStore) {}

  session(owner:string):LockerSession {
    checkOwner(owner);
    return Object.freeze({
      read:async()=> (await this.load(owner)).profile,
      submit:async(message:unknown)=>{
        const intent=parse(message);
        if(!intent)return denied('invalid','Invalid locker request.');
        return this.update(owner,intent.revision,p=>applyAction(p,intent.action));
      }
    });
  }

  /** Use the same trusted event ID when retrying a CAS conflict. The receipt
   * and the reward are committed together, including closed-run tombstones. */
  reward(owner:string,event:Award):Promise<LootReply> {
    checkOwner(owner);
    const award=structuredClone(event);
    return this.update(owner,undefined,p=>settleReward(p,award).summary);
  }

  /** Apply the in-match effect only after the host receives a successful commit. */
  consume(owner:string,revision:number,supply:Supply):Promise<LootReply> {
    checkOwner(owner);
    if(!counter(revision)||!['ammo','medical','repair'].includes(supply))throw Error('Invalid supply request.');
    return this.update(owner,revision,p=>applyAction(p,{type:'use',supply}));
  }

  private async load(owner:string) {
    let raw=await this.store.read(owner);
    if(raw===null) {
      const issued=JSON.stringify(newProfile(owner));
      raw=await this.store.compareAndSwap(owner,null,issued)?issued:await this.store.read(owner);
    }
    const profile=decodeProfile(raw);
    if(!profile||profile.owner!==owner)throw Error('Invalid stored locker.');
    if(profile.weekly.week<currentWeek())profile.weekly=emptyWeek();
    return {raw,profile};
  }

  private async update(owner:string,revision:number|undefined,change:(p:Profile)=>string):Promise<LootReply> {
    const {raw,profile}=await this.load(owner);
    if(revision!==undefined&&revision!==profile.revision)return conflict();
    let message:string;
    try { message=change(profile); }
    catch(e) { return denied('denied',e instanceof Error&&e.name==='Error'?e.message:'Locker change denied.'); }
    profile.revision++;
    profile.history.length=Math.min(profile.history.length,24);
    if(profile.owner!==owner||!validProfile(profile))throw Error('Invalid host transaction.');
    if(!await this.store.compareAndSwap(owner,raw,JSON.stringify(profile)))return conflict();
    return {ok:true,profile,message};
  }
}
