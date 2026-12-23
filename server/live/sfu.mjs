// Provider sessions and subscription targets are resolved only from authenticated voice sockets.
export function createSFU({rtc,peers,live,mixFor,limit}){
 const opened=new Map(),pending=new Set();
 let draining=false;
 function track(job){pending.add(job);job.finally(()=>pending.delete(job)).catch(()=>{});return job;}
 let stats={},lastSample=0,enforced=0,sampled=0,changed=false;
 const send=(v,m)=>{if(v.ws.readyState===1&&v.ws.bufferedAmount<65536)v.ws.send(JSON.stringify(m))};
 const ok=v=>!draining&&v&&live(v)&&v.room===v.p.room&&rtc.canVoice(v.p)&&v.settings?.sfu;
 function close(s,mids){
   if(!s?.id||!mids.length)return;
   // Disconnect, roster revocation and client close can overlap. Serialize
   // provider calls per session and combine pending mids into the next batch.
   s.closing??=new Set();
   for(const mid of mids)s.closing.add(mid);
   if(s.cleanup)return s.cleanup;
   s.cleanup=track(Promise.resolve().then(async()=>{
     while(s.closing.size){
       const batch=[...s.closing];
       let remaining=batch;
       for(const delay of [0,150,500]){
         if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
         try{
           const r=await rtc.call(s.id,'tracks/close',{tracks:remaining.map(mid=>({mid})),force:true});
           if(Array.isArray(r?.tracks)){
             const closed=new Set(r.tracks.filter(t=>!t.errorCode||t.errorCode==='close_track_error').map(t=>String(t.mid)));
             remaining=remaining.filter(mid=>!closed.has(mid));
             if(remaining.length)throw Error('incomplete');
           }
           break;
         }catch(error){
           if(!s.dead){s.dead=true;send(s.v,{t:'sfuStop'});s.v.ws.terminate();}
           if(delay===500)console.warn('Voice track cleanup unavailable after retries',error?.message==='incomplete'?'partial':error?.name,remaining.length);
         }
       }
       for(const mid of batch)s.closing.delete(mid);
     }
     s.cleanup=null;
   }));
   return s.cleanup;
 }
 function drop(v){
   const s=v.sfu;if(!s)return;
   rtc.endTracks?.(s.id);
   v.sfu=undefined;s.dead=true;
   close(s,[...s.sub.keys(),...(s.mic?[s.mic]:[])]);
   for(const d of peers.values())if(d.sfu)for(const [mid,src] of d.sfu.sub)if(src===s){
     d.sfu.sub.delete(mid);close(d.sfu,[mid]);
   }
 }
 const valid=d=>typeof d?.sdp==='string'&&d.sdp.length<30000&&/^v=0/.test(d.sdp)&&
   !/^m=(?!audio )/m.test(d.sdp);
 async function handle(v,m){
   const {action,id,sessionDescription:d,tracks}=m,now=Date.now();
   const reply=result=>send(v,{t:'sfu',id,result});
   if(m.t==='sfuTalk'){
     if(v.sfu){
       const active=m.held===true;
       if((v.sfu.until>now)!==active)changed=true;
       v.sfu.until=active?now+3000:0;
     }
     return;
   }
   if(!Number.isSafeInteger(id)||!ok(v)||v.busy)throw Error();
   if(!(v.window>now)){v.window=now+10000;v.calls=0}
   if(++v.calls>24)throw Error();
   v.busy=true;
   try{
     if(action==='open'){
       if(v.sfu||(opened.get(v.p.owner)||0)>now)return send(v,{t:'sfu',id,error:'Try later'});
       opened.set(v.p.owner,now+5000);
       const r=await rtc.call(null,'new');
       if(!ok(v)||!r.sessionId)throw Error();
       v.sfu={v,id:r.sessionId,sub:new Map(),allowed:new Map(),until:0};
       return reply({sessionId:r.sessionId});
     }
     const s=v.sfu;if(!s||s.dead)throw Error();
     if(action==='answer'){
       if(!valid(d)||d.type!=='answer'||!s.pending)throw Error();
       await rtc.call(s.id,'renegotiate',{sessionDescription:{type:'answer',sdp:d.sdp}});
       s.pending=false;return reply({});
     }
     if(!Array.isArray(tracks)||!tracks.length||tracks.length>limit)throw Error();
     if(action==='close'){
       const mids=tracks.map(t=>String(t.mid)).filter(mid=>s.sub.delete(mid));
       await close(s,mids);return reply({});
     }
     let body,targets;
     if(action==='publish'){
       const mid=String(tracks[0].mid);
       if(s.mic||tracks.length!==1||!/^\d{1,5}$/.test(mid)||!valid(d)||d.type!=='offer'||d.sdp.match(/^m=audio /gm)?.length!==1)throw Error();
       body={sessionDescription:{type:'offer',sdp:d.sdp},tracks:[{location:'local',mid,trackName:'mic'}]};
     }else if(action==='subscribe'){
       // Wait for a previous unsubscribe before reusing transport mids.
       if(s.cleanup)await s.cleanup;
       if(s.dead||!ok(v)||s.pending||s.sub.size+tracks.length>limit)throw Error();
       targets=tracks.map(t=>s.allowed.get(t.sessionId));
       if(new Set(targets).size!==targets.length||targets.some(src=>!src||!ok(src.v)||src.dead||
         !mixFor(src.v,v,now,true)||[...s.sub.values()].includes(src)))throw Error();
       // A short push may end while the authorized roster is in flight.
       if(targets.some(src=>src.until<=now))return reply({stale:true});
       body={tracks:targets.map(src=>({location:'remote',sessionId:src.id,trackName:'mic'}))};
     }else throw Error();
     if(targets&&rtc.allowTracks&&(!await rtc.allowTracks(v.p,s.id,s.sub.size+tracks.length)||s.dead||!ok(v)||
       targets.some(src=>src.dead||!ok(src.v)||!mixFor(src.v,v,Date.now(),true))))throw Error();
     if(targets?.some(src=>src.until<=Date.now()))return reply({stale:true});
     const r=await rtc.call(s.id,'tracks/new',body);
     const rows=r.tracks||[],mids=rows.filter(t=>t.mid!=null).map(t=>String(t.mid));
     if(s.dead||!ok(v)||new Set(mids).size!==mids.length||mids.some(mid=>s.sub.has(mid)||s.mic===mid)||mids.length!==tracks.length||rows.some(t=>t.errorCode)||
       targets?.some(src=>src.dead||!ok(src.v)||src.until<=Date.now()||!mixFor(src.v,v,Date.now(),true))){
       close(s,mids);throw Error();
     }
     if(targets)targets.forEach((src,i)=>s.sub.set(mids[i],src));else s.mic=mids[0];
     s.pending=!!r.requiresImmediateRenegotiation;
     reply({tracks:rows,sessionDescription:r.sessionDescription,requiresImmediateRenegotiation:s.pending});
   }finally{v.busy=false}
 }
 function sweep(now){
   // Prioritize a push/release on the next relay tick. Multiple simultaneous
   // changes coalesce and untrusted clients cannot force a synchronous sweep.
   if(now-lastSample<(changed?45:190))return;
   lastSample=now;changed=false;
   for(const [owner,until] of opened)if(until<=now)opened.delete(owner);
   if(now-enforced>1000){enforced=now;void rtc.enforce?.()}
   let sessions=0,streams=0;
   for(const v of peers.values()){
     const s=v.sfu;if(!s)continue;
     if(!ok(v)||s.sub.size&&rtc.tracksLive&&!rtc.tracksLive(v.p,s.id,s.sub.size)){send(v,{t:'sfuStop'});drop(v);continue}
     sessions++;s.allowed.clear();
     const speakers=[],remove=[];
     for(const [mid,src] of s.sub){
       if(src.dead||!ok(src.v)||!mixFor(src.v,v,now,true)){remove.push(mid);s.sub.delete(mid)}
     }
     const max=rtc.usage.refresh().level>=700?1:limit;
     for(const src of peers.values()){
       if(!src.sfu?.mic||!(src.sfu.until>now)||src.room!==v.room||!ok(src))continue;
       const mix=mixFor(src,v,now);if(!mix)continue;
       speakers.push({...mix,id:src.p.id,sessionId:src.sfu.id,trackName:'mic'});
       s.allowed.set(src.sfu.id,src.sfu);if(speakers.length>=max)break;
     }
     for(const [mid,src] of s.sub)if(!s.allowed.has(src.id)){remove.push(mid);s.sub.delete(mid)}
     close(s,remove);streams+=s.sub.size;
     if(speakers.length||s.had)send(v,{t:'sfuMix',room:v.room.id,rev:v.settings.rev,speakers});
     s.had=speakers.length;
   }
   if(sessions||now-sampled>1000){stats=rtc.usage.sample(sessions,streams,peers);sampled=now}
 }
 return {drop,sweep,stats:()=>stats,message(v,m){
   if(!draining)track(handle(v,m).catch(()=>send(v,{t:'sfu',id:m.id,error:'Unavailable'})));
 },async dispose(){
   draining=true;
   for(const v of peers.values())drop(v);
   while(pending.size)await Promise.allSettled([...pending]);
 }};
}
