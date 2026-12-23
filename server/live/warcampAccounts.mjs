// Dedicated Warcamp account bridge. Uses the existing authenticated session,
// regional validator and official settlement routine. No browser credentials
// or player-supplied ownership, position or reward fields reach SQL.
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {existsSync} from 'node:fs';
import {environmentHost} from './environment.mjs';
import {advance,catalog} from './regionSurvey.mjs';

// pg returns int8 as decimal strings. Normalize only the counters we own.
function counter(value){
 const n=typeof value==='string'&&/^(0|[1-9][0-9]*)$/.test(value)?Number(value):value;
 if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid authority counter');
 return n;
}
const registry=new Map(Array.from(catalog).filter(([id])=>/^site[0-4]$/.test(id)));
const key=(owner,captain)=>owner+'/'+captain;
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const bound=(p,sessions,room,ws)=>ws?.readyState===1&&p.ws===ws&&p.room===room&&
  room?.phase==='camp'&&!room.transferring&&room.players.has(p)&&sessions.get(p.owner)===p&&
  uuid.test(p.owner)&&/^[0-9a-f]{32}$/.test(p.source);

export function configured(env){
 return env.NODE_ENV==='development'&&env.WARCAMP_ONLY==='1'&&env.BIND_HOST==='127.0.0.1'&&env.WARCAMP_ACCOUNT_DEV==='1';
}

// A local writer can open only a provisioned development database. No cloud
// fallback, service-role key or production write endpoint is accepted here.
export async function openAccounts(env,sessions,send){
 if(!configured(env))return;
 const run=env.WARCAMP_ACCOUNT_RUN,expected=Number(env.WARCAMP_ACCOUNT_EPOCH);
 if(!uuid.test(run)||!Number.isSafeInteger(expected)||expected<0||
    !env.PGLITE_DIR||!env.WARCAMP_ACCOUNT_DB||!existsSync(resolve(env.WARCAMP_ACCOUNT_DB,'PG_VERSION')))
   throw Error('Development authority requires a provisioned local database and run');
 const {PGlite}=createRequire(resolve(env.PGLITE_DIR,'package.json'))('@electric-sql/pglite');
 const db=new PGlite(resolve(env.WARCAMP_ACCOUNT_DB));
 try{return await accountAuthority({db,run,expected,sessions,send});}
 catch(e){await db.close();throw e;}
}

export async function accountAuthority({db,run,expected,sessions,send,clock=()=>performance.now()}){
 const peers=new Map();
 let room,active=true,pending=Promise.resolve();
 const state=await db.transaction(async tx=>{
   if(expected===0)await tx.query('insert into frontline_private.warcamp_runs(room,epoch) values ($1,1)',[run]);
   const {rows:[head]}=await tx.query(expected===0?
     'select epoch,revision from frontline_private.warcamp_runs where room=$1 and not credit_enabled for update':
     'update frontline_private.warcamp_runs set epoch=epoch+1 where room=$1 and epoch=$2 and not credit_enabled returning epoch,revision',
     expected===0?[run]:[run,expected]);
   if(!head)throw Error('Inactive authority or production rewards enabled');
   const snapshot={epoch:counter(head.epoch),version:counter(head.revision),grants:[],seats:[],objects:
     Array.from(registry,([id,{x,y,z}])=>({id,x,y,z,revision:0,state:'ready'}))};
   const history=(await tx.query('select * from frontline_private.warcamp_events where room=$1 order by revision',[run])).rows;
   if(history.length!==snapshot.version)throw Error('Incomplete authority log');
   for(const e of history){
     e.stage=counter(e.stage);e.site=counter(e.site);e.seat_seq=counter(e.seat_seq);
     const q=snapshot.objects[e.site];
     if(!e.authority_pose||!e.seat_seq||q.revision+1!==e.stage)throw Error('Incompatible history');
     q.revision=e.stage;
     if(e.site===3){q.stage=e.stage;q.input='site2';}
     if(e.site===1)q.input='site0';
     q.state=e.site===1?'served':e.site===3&&e.stage<3?'ready':'spent';
     if(!e.owner)continue;
     const id=key(e.owner,e.captain);
     let seat=snapshot.seats.find(s=>s.id===id);
     if(!seat){seat={id,next:0};snapshot.seats.push(seat);}
     seat.seq=e.seat_seq;seat.last=e.authority_pose;
   }
   return snapshot;
 });
 const valid=q=>active&&peers.get(q.p)===q&&bound(q.p,sessions,room,q.ws)&&q.id===key(q.p.owner,q.p.source);
 function publish(q){
   if(!valid(q))return;
   const seat=state.seats.find(s=>s.id===q.id);
   const rows=[];
   for(const other of peers.values())if(other!==q&&valid(other))rows.push([other.p.id,other.pos.x,other.pos.z]);
   send(q.p,{t:'regional',epoch:state.epoch,version:state.version,objects:state.objects,rows,
     seq:seat?.seq??0,position:{...q.pos}});
 }
 function step(){
   const now=clock();
   for(const [p,q] of peers){
     if(!valid(q)){peers.delete(p);continue;}
     const ticks=Math.max(0,Math.min(4,Math.floor((now-q.last)*.03)));
     if(!ticks)continue;
     q.last+=ticks/.03;
     if(now-q.last>100)q.last=now;
     if(now<=q.until)for(let n=0;n<ticks;n++)advance(q.pos,q.dx,q.dz);
   }
   for(const q of peers.values()){
     if(!q.stream||now<q.nextPose)continue;
     q.nextPose=now+95;publish(q);
   }
 }
 async function accept(q,m,at,time){
   if(!valid(q)||m.version!==state.version)return false;
   if(m.id==='site4'&&state.objects[3].stage!==3)return false;
   const {owner,source}=q.p;
   const work=structuredClone(state);
   if(!work.seats.some(s=>s.id===q.id))work.seats.push({id:q.id,next:0,seq:0});
   const store={read:()=>work,commit:(v,e,next)=>{
     if(v!==state.version||e!==state.epoch)return false;
     Object.assign(work,next);return true;
   }};
   const host=environmentHost({registry,policy:'exploration',epoch:state.epoch,position:()=>at,store,tick:()=>time});
   if(!host.change(q.id,m))return false;
   const site=Number(m.id.slice(4)),stage=work.objects[site].revision;
   const args=[run,state.epoch,state.version,randomUUID(),owner,source,site,stage,m.seq,JSON.stringify(at)];
   await db.transaction(async tx=>{
     const lock=await tx.query('select 1 from frontline_private.warcamp_runs where room=$1 and epoch=$2 and not credit_enabled for update',[run,state.epoch]);
     if(!lock.rows.length||!valid(q))throw Error('Inactive authority');
     const result=await tx.query('select frontline_private.warcamp_account_event($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) as revision',args);
     if(counter(result.rows[0]?.revision)!==work.version||!valid(q))throw Error('Lost authority');
   });
   work.seats.find(s=>s.id===q.id).last=at;
   Object.assign(state,work);
   for(const peer of peers.values())publish(peer);
   return true;
 }
 async function input(p,m){
   if(!active||!bound(p,sessions,p.room,p.ws))return false;
   if(room&&room!==p.room){
     if(room.players.size)return false;
     room=undefined;peers.clear();
   }
   const id=key(p.owner,p.source);
   let q=peers.get(p);
   if(m.op==='join'){
     if(q&&valid(q)){publish(q);return true;}
     const ws=p.ws,r=p.room;
     const result=await db.query('select 1 from public.captain_saves where owner=$1 and captain=$2 limit 1',[p.owner,p.source]);
     if(!result.rows.length||!active||!bound(p,sessions,r,ws)||key(p.owner,p.source)!==id||room&&room!==r)return false;
     room=r;
     q=peers.get(p);
     if(!q||!valid(q)){
       const saved=state.seats.find(s=>s.id===id);
       q={p,id,ws,last:clock(),until:-1,stream:m.stream===true,nextPose:0,pos:{...saved?.last??{x:0,y:4,z:27}}};
       peers.set(p,q);
     }
     publish(q);return true;
   }
   if(!q||!valid(q)||m.epoch!==state.epoch)return false;
   if(m.op==='move'&&[m.dx,m.dz].every(Number.isFinite)){
     q.dx=m.dx;q.dz=m.dz;q.until=clock()+240;return true;
   }
   if(m.op!=='act'||q.busy||!registry.has(m.id))return false;
   const at={...q.pos},time=Math.floor(clock()*.03),request=structuredClone(m);
   q.busy=true;
   const action=pending.then(()=>accept(q,request,at,time));
   pending=action.catch(()=>{active=false;});
   try{return await action;}finally{q.busy=false;}
 }
 return {input,step,close:async()=>{active=false;await pending;peers.clear();await db.close();}};
}
