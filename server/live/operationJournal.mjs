import {isDeepStrictEqual} from 'node:util';
import {decisions} from './generated/study.mjs';

function canAdvance(prior,start,book){
  if(!prior){
    if(start.index!==0||start.reserves||start.supplies)return false;
    // Private Bell fields start with the leader's story decisions. A guest
    // without an operation checkpoint still has a personal decision book.
    return start.id!=='bell-fields'||!start.choices||isDeepStrictEqual(decisions(book??{}),start.choices);
  }
  // Two branches can meet on the same battlefield with unequal supplies.
  // JSONB reorders choice keys so compare values, not serialised text.
  return prior.id===start.id&&prior.index===start.index&&
    (prior.reserves??0)===(start.reserves??0)&&(prior.supplies??0)===(start.supplies??0)&&
    isDeepStrictEqual(prior.choices??{},start.choices??{});
}

// Do not let a host replaying an earlier operation replace a guest's next
// mission. Every deployed Captain still earns their own battle journal row.
const pending=new Map();
const keyOf=(owner,source)=>JSON.stringify([owner,source]);
let lastFinished=0;
// Rejoining through a new socket can allocate a new seat while the previous
// result is in flight. Await that write before reading the persisted journal.
export async function waitForJournal(owner,source){
  const key=keyOf(owner,source);
  while(pending.has(key))await Promise.all(Array.from(pending.get(key).values(),entry=>entry.task));
}
export function settleOperation(room,seats,service){
  const start=structuredClone(room.op.chapter),{id,index}=start;
  const next=structuredClone(room.next?.chapter??null),victory=room.winner===0;
  const players=seats.filter(p=>p.room===room&&room.players.has(p));
  // Capture the outcome before room.queue can point at a different mission.
  // Wait only on writes involving these same Captains, never unrelated rooms.
  const entries=players.map(p=>{
    const key=keyOf(p.owner,p.source);
    return {key,p,previous:pending.get(key)?.get(id),book:structuredClone(p.book)};
  });
  const task=Promise.all(entries.map(e=>e.previous?.task)).then(async()=>{
    const groups=new Map();
    for(const {p,previous,book} of entries){
      if(previous&&previous.p!==p&&previous.p.checkpoints.has(id))
        p.checkpoints.set(id,previous.p.checkpoints.get(id));
      const prior=p.checkpoints.get(id)??null;
      const destination=canAdvance(prior,start,book)?next:prior;
      const key=JSON.stringify(destination);
      if(!groups.has(key))groups.set(key,{destination,party:[]});
      groups.get(key).party.push(p);
    }
    // finish_coop requires a strictly newer played_at for checkpoint updates.
    lastFinished=Math.max(Date.now(),lastFinished+1);
    const finished=new Date(lastFinished).toISOString();
    await Promise.all([...groups.values()].map(({destination,party})=>
      write(service,party,{route_id:id,step:index,victory,finished,destination})));
  }).finally(()=>{
    for(const {key} of entries){
      const routes=pending.get(key);
      if(routes?.get(id)?.task===task)routes.delete(id);
      if(!routes?.size)pending.delete(key);
    }
  });
  for(const {key,p} of entries){
    if(!pending.has(key))pending.set(key,new Map());
    pending.get(key).set(id,{task,p});
  }
  return task;
}

async function write({project,apikey,proof,send,request=fetch},players,outcome){
  const body=JSON.stringify({proof,...outcome,party:players.map(p=>({owner:p.owner,captain:p.source}))});
  for(let i=0;i<4;i++){
    try{
      const res=await request(project+'/rest/v1/rpc/finish_coop',{method:'POST',
        headers:{apikey,'Content-Type':'application/json'},body,signal:AbortSignal.timeout(6000)});
      if(res.ok){
        for(const p of players){
          p.checkpoints.set(outcome.route_id,outcome.destination);
          send(p,{t:'journal'});
        }
        return;
      }
      console.error('Journal write failed',res.status);
    }catch{console.error('Journal unavailable');}
    if(i<3)await new Promise(resolve=>setTimeout(resolve,500*2**i));
  }
  for(const p of players)send(p,{t:'error',message:'Campaign result could not be saved. Check your journal before continuing.'});
}
