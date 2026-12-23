import {visitOnly} from './generated/bell.mjs';

// Identity can be read on a replacement socket after the original seat leaves.
// Bell writes can also update a visitor's battle journal, so include all seats.
const inFlight=new Map();
const captainKey=(owner,source)=>JSON.stringify([owner,source]);
export function trackStory(people,task){
  const keys=new Set(people.map(p=>captainKey(p.owner,p.source)));
  for(const key of keys){
    if(!inFlight.has(key))inFlight.set(key,new Set());
    inFlight.get(key).add(task);
  }
  const release=()=>{
    for(const key of keys){
      const tasks=inFlight.get(key);
      tasks?.delete(task);
      if(!tasks?.size)inFlight.delete(key);
    }
  };
  task.then(release,release);
  return task;
}
export async function waitForStory(owner,source){
  const key=captainKey(owner,source);
  // A retry or subsequent decision may start while this identity is waiting.
  // On failure, read the last committed checkpoint instead of caching a result.
  while(inFlight.has(key))await Promise.allSettled(inFlight.get(key));
}

// Lock eligibility at invitation acceptance. Changing leader or reconnecting
// must never promote a visiting Captain into a personal checkpoint writer.
export function beginBell(room,party,run){
  room.bellVisitors=new Set(party.filter(p=>p!==room.bellHost&&visitOnly(p.bell,run)));
  room.bellWriters=new WeakSet(party.filter(p=>!room.bellVisitors.has(p)));
  room.bellExpected=new WeakMap(party.map(p=>[p,structuredClone(p.bell)]));
}

function unchanged(expected,current){
  if(!expected||!current)return expected===current;
  return !visitOnly(current,expected);
}

export function planBell(room,run,people,battle,victory,proof){
  // A disconnected seat can reappear after a dialogue or decision it missed.
  // Keep that Captain's earlier checkpoint until a new invitation. Deployed
  // seats explicitly passed by finishBell still earn their shared outcome.
  room.bellVisitors??=new Set();
  for(const p of room.players??people){
    if(!people.includes(p)||!room.bellWriters?.has(p)||!unchanged(room.bellExpected?.get(p),p.bell))
      room.bellVisitors.add(p);
  }
  const writers=people.filter(p=>room.bellWriters?.has(p)&&!room.bellVisitors.has(p));
  const visitors=people.filter(p=>!writers.includes(p));
  const writes=[];
  const finished=new Date().toISOString();
  const record=(rpc,players,fields)=>{
    const party=players.map(p=>({owner:p.owner,captain:p.source}));
    writes.push({rpc,body:JSON.stringify({proof,party,finished,victory,...fields})});
  };
  // The server journal grants each participant the same one-time battle loot.
  // A visitor's story book, decisions and next chapter are never sent for update.
  if(visitors.length&&battle!=null)record('finish_coop',visitors,{
    route_id:'ninth-bell',step:battle,destination:null
  });
  // Save the checkpoint last. If a visitor journal write fails, retrying or
  // closing the table cannot leave a newer checkpoint hidden from the party.
  if(writers.length)record('store_bell',writers,{progress:run,battle});
  return {writes,run,people,battle,writers,expected:room.bellExpected};
}

export function acceptBell(pending,p){
  if(pending.writers.includes(p)&&unchanged(pending.expected.get(p),p.bell)){
    p.bell=structuredClone(pending.run);
    pending.expected.set(p,structuredClone(p.bell));
  }
}
