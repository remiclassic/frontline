// Opt-in host adapter. A social pose is never an authoritative location.
// The host supplies a registry of non-quest entities and a revision-checked
// transaction store. A failed write must never publish an effect or a reward.
const verbs={
 social:new Set(['ring']),
 exploration:new Set(['ring','take','release','throw','break','gather','claim','discover','dig','repair','salvage','harvest','cook']),
 competitive:new Set()
};
export function environmentHost({policy,registry,position,store,epoch,tick}){
 const allowed=verbs[policy];
 if(!(allowed instanceof Set)||!Number.isSafeInteger(epoch))throw Error('Invalid host settings');
 const recent=[];
 // Input use is a fact about the destination, never a second inventory.
 function consume(next,verb,destination){
   const src=next.objects.find(o=>o.state==='spent'&&!next.objects.some(d=>d.input===o.id)&&registry.get(o.id)?.actions.includes(verb));
   if(!src)return false;
   next.objects.find(o=>o.id===destination).input=src.id;
   return true;
 }
 function change(user,msg){
   if(!user||typeof user!=='string'||!msg||!allowed.has(msg.verb)||msg.epoch!==epoch||
      !Number.isSafeInteger(msg.seq)||msg.seq<=0||typeof msg.id!=='string')return false;
   const def=registry.get(msg.id);
   if(!def||def.protected||!def.actions.includes(msg.verb))return false;
   const at=position(user),now=tick();
   if(!at||!Number.isFinite(at.x)||!Number.isFinite(at.y)||!Number.isFinite(at.z)||!Number.isSafeInteger(now))return false;
   const before=store.read();
   if(before.epoch!==epoch)return false;
   const seat=before.seats.find(s=>s.id===user);
   if(!seat||seat.next>now||seat.seq>=msg.seq)return false;
   const row=before.objects.find(q=>q.id===msg.id);
   if(!row||!Number.isSafeInteger(row.revision)||msg.revision!==row.revision||row.landAt>now||
      ![row.x,row.y,row.z].every(Number.isFinite))return false;
   const other=row.owner&&row.owner!==user&&row.expires>now;
   if(other||row.state==='spent')return false;
   const drop=msg.verb==='release'||msg.verb==='throw';
   if(!drop&&(Math.hypot(at.x-row.x,at.z-row.z)>2.35||Math.abs(at.y-row.y)>2||
       def.accessible&&!def.accessible(at,row)))return false;
   const next=structuredClone(before);
   const q=next.objects.find(o=>o.id===row.id),s=next.seats.find(p=>p.id===user);
   switch(msg.verb){
     case 'take':
       if(q.state!=='ready'||next.objects.some(o=>o.owner===user&&o.expires>now))return false;
       q.owner=user;q.expires=now+300;delete q.path;delete q.landAt;break;
     case 'throw':{
       if(q.owner!==user||q.expires<=now)return false;
       const flight=def.trajectory?.(at,msg.yaw,msg.pitch);
       if(!flight)return false;
       Object.assign(q,flight,{owner:null,expires:0,landAt:now+flight.path.length-1});
       break;
     }
     case 'release':
       if(q.owner!==user||q.expires<=now)return false;
       // Return to the authored anchor. Never accept a client-selected landing.
       q.owner=null;q.expires=0;break;
     case 'break':
       if(q.state!=='ready'||q.owner&&q.expires>now)return false;
       q.state='open';break;
     case 'claim':case 'gather':
       if(q.state!==(msg.verb==='claim'?'open':'ready')||!def.reward)return false;
       q.state='spent';
       if(next.grants.some(g=>g.source===q.id))return false;
       next.grants.push({seat:user,source:q.id,reward:def.reward});break;
     case 'harvest':case 'salvage':case 'dig':case 'discover':
       q.state='spent';break;
     case 'cook':
       if(q.state!=='ready'||!consume(next,'harvest',q.id))return false;
       q.state='served';break;
     case 'repair':
       if(!q.stage&&!consume(next,'salvage',q.id))return false;
       q.stage=(q.stage??0)+1;
       if(q.stage===3)q.state='spent';
       break;
     case 'ring':
       if(q.next>now)return false;
       q.next=now+90;break;
     default:return false;
   }
   s.seq=msg.seq;s.next=now+6;q.revision++;next.version++;
   if(!store.commit(before.version,epoch,next))return false;
   recent.push({version:next.version,object:structuredClone(q)});
   if(recent.length>64)recent.shift();
   return true;
 }
 return {
   change,
   view(since=-1){
     const state=store.read();
     if(state.epoch!==epoch)return;
     if(since===state.version)return;
     const first=recent.findIndex(r=>r.version===since+1);
     const contiguous=first>=0&&recent.length-first===state.version-since;
     return structuredClone({epoch,version:state.version,full:!contiguous,
       objects:contiguous?recent.slice(first).map(r=>r.object):state.objects});
   }
 };
}
