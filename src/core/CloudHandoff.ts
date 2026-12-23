import { captainSlots } from './Captain';
import { newId } from './CaptainStorage';
import { rosterWrite } from './CaptainRoster';
import { capture,decode } from './CloudSnapshot';
import { install } from './CloudInstall';
import { cloud,download,hash,history,linked,sync,type Version } from './Cloud';

export type Conflict={slot:string;owner:string;head:Version;remote:string;local:string};
export type Result={slot:string;conflict?:Conflict};
export const recoveryKey=(owner:string,id:string)=>'ascendant-branch:'+owner+':'+id;

export function heads(rows:Version[]){
  const unique=new Map<string,Version>();
  for(const row of rows){
    if((unique.get(row.captain)?.revision??0)<row.revision)unique.set(row.captain,row);
  }
  // Revision counters are per Captain. Only server time orders different Captains.
  return [...unique.values()].sort((a,b)=>Date.parse(b.saved_at)-Date.parse(a.saved_at));
}

export function findLocal(owner:string,source:string){
  const ranks=captainSlots().flatMap(s=>{
    const link=linked(s.id);
    if(link)return link.owner===owner&&link.source===source?[{slot:s.id,rank:link.revision}]:[];
    return s.identity?.captainId===source?[{slot:s.id,rank:0}]:[];
  });
  return ranks.sort((a,b)=>b.rank-a.rank)[0]?.slot;
}

async function currentUser(owner:string){
  if((await cloud.auth.getSession()).data.session?.user.id!==owner)
    throw Error('Account changed. Sign in again.');
}

async function exclusive<T>(slot:string,action:()=>Promise<T>){
  if(!navigator.locks)throw Error('Open Frontline over HTTPS in a browser with Web Locks.');
  return navigator.locks.request('frontline-playing-'+slot,{ifAvailable:true},async lock=>{
    if(!lock)throw Error('Close the other tab playing this Captain first.');
    return action();
  });
}

async function apply(owner:string,slot:string,head:Version,remote:string,local:string|null,base=remote){
  const digest=await hash(base);
  await currentUser(owner);
  await rosterWrite(()=>{
    if(local===null&&findLocal(owner,head.captain)!==undefined)throw Error('Another tab restored this Captain. Retry.');
    const prior=linked(slot);
    if(prior&&(prior.owner!==owner||prior.source!==head.captain))throw Error('Captain changed. Reload.');
    const identity=captainSlots().find(s=>s.id===slot)?.identity;
    install(localStorage,slot,{owner,source:head.captain,local:identity?.captainId??slot,
      revision:head.revision,digest,cache:local===null||prior?.cache},remote,local);
  });
  return {slot};
}

// Called before any game systems load their own copies of progress.
export async function resume(owner:string,source:string,preferred?:string):Promise<Result>{
  const existing=preferred??findLocal(owner,source);
  const slot=existing??newId();
  return exclusive(slot,async()=>{
    await currentUser(owner);
    // New devices need both values. Fetch the latest immutable revision and its
    // snapshot together. Keep the local-device check metadata-only.
    if(existing===undefined){
      const {data,error}=await cloud.from('captain_saves')
        .select('captain,name,revision,saved_at,snapshot').eq('owner',owner).eq('captain',source)
        .limit(1).order('revision',{ascending:false});
      const row=data?.[0];
      if(error||row?.captain!==source||typeof row.snapshot!=='string')
        throw Error('Captain unavailable. Refresh cloud saves.');
      const {snapshot,...version}=row;
      return apply(owner,slot,version,snapshot,null);
    }
    const head=heads(await history(owner)).find(v=>v.captain===source);
    if(!head)throw Error('Captain unavailable. Refresh cloud saves.');
    const link=linked(slot);
    if(link&&(link.source!==source||link.owner!==owner))throw Error('Wrong account or Captain.');
    const identity=captainSlots().find(s=>s.id===slot)?.identity;
    if(!identity||(!link&&identity.captainId!==source))throw Error('Captain changed. Reload the register.');
    const local=capture(localStorage,slot,source).raw;
    const clean=link&&link.digest===await hash(local);
    if(link&&link.revision>head.revision)throw Error('Cloud history is behind this device. Retry later.');
    if(link?.revision===head.revision){
      if(!clean)await sync(slot,owner);
      return {slot};
    }
    const remote=await download(owner,head);
    if(clean||local===remote)return apply(owner,slot,head,remote,local);
    if(link&&link.digest===await hash(remote)){
      await sync(slot,owner,true,head);
      return {slot};
    }
    return {slot,conflict:{slot,owner,head,remote,local}};
  });
}

export async function resolveConflict(c:Conflict,useDevice:boolean){
  const {slot,head,owner,remote,local}=c;
  return exclusive(slot,async()=>{
    await currentUser(owner);
    const latest=heads(await history(owner)).find(v=>v.captain===head.captain);
    if(latest?.revision!==head.revision||capture(localStorage,slot,head.captain).raw!==local)
      throw Error('Progress changed during review. Go back and compare again.');
    if(useDevice){
      await sync(slot,owner,true,head);
      return {slot};
    }
    const key=recoveryKey(owner,head.captain);
    localStorage.setItem(key,local);
    if(localStorage.getItem(key)!==local)throw Error('Could not back up device progress.');
    return apply(owner,slot,head,remote,local);
  });
}

// Explicit history recovery is a local edit based on the latest remote head.
// A subsequent sync appends a revision and never rewrites history.
export async function recoverVersion(owner:string,head:Version,raw:string){
  decode(raw,head.captain);
  const existing=findLocal(owner,head.captain),slot=existing??newId();
  return exclusive(slot,async()=>{
    await currentUser(owner);
    const latest=heads(await history(owner)).find(v=>v.captain===head.captain);
    if(latest?.revision!==head.revision)throw Error('Cloud progress changed. Refresh first.');
    const remote=await download(owner,head);
    const local=existing===undefined?null:capture(localStorage,slot,head.captain).raw;
    if(local&&local!==remote)throw Error('Continue this Captain first to sync pending progress.');
    return apply(owner,slot,head,raw,local,remote);
  });
}
