import {StagPace} from '../../src/living/StagMotion.ts';
import {trailAct,remount,riding,park,follow} from './frontierActions.mjs';
import {newHunt,stepHunt,actHunt} from '../../src/living/ThornHunt.ts';
import {advance,catalog,height,accessible,expeditionGeometry} from './regionSurvey.mjs';
export {advance};
import {runner,checkpointRunner,steer,stepRunner,pose} from './verticalQA.mjs';
// Loopback QA transport for the existing Room. No cloud account or reward path.
import {Room,HZ} from './rules.mjs';
import {environmentHost} from './environment.mjs';
import {WebSocketServer} from 'ws';
import {readFileSync,writeFileSync,renameSync,existsSync,openSync,closeSync,unlinkSync} from 'node:fs';
import {randomUUID} from 'node:crypto';

export function checkpoint(path){
 let db=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):{epoch:0,version:0,seats:[],grants:[],objects:[{id:'gate',x:1.25,y:4,z:24,revision:0,state:'ready'}]};
 function save(next){
   // A local advisory guard makes the disk revision check and rename indivisible
   // across overlapping hosts. An interrupted write fails closed on a stale lock.
   const guard=path+'.lock',fd=openSync(guard,'wx');
   try{
     const last=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):null;
     if((last?.epoch??0)!==db.epoch||(last?.version??0)!==db.version)throw Error('Superseded regional host');
     writeFileSync(path+'.new',JSON.stringify(next),{flush:true});
     renameSync(path+'.new',path);db=structuredClone(next);
   }finally{closeSync(fd);unlinkSync(guard);}
 }
 function migrate(){
   const objects=Array.from(catalog,([id,{x,y,z}])=>({x,y,z,...db.objects.find(o=>o.id===id)??{id,revision:0,state:'ready'}}));
   save({...db,objects,epoch:db.epoch+1,version:db.version+1});
 }
 migrate();
 return {migrate,read:()=>structuredClone(db),commit(v,e,n){
   if(db.version!==v||db.epoch!==e||n.epoch!==e||n.version!==v+1)return false;
   try{save(n);return true;}catch{return false;}
 }};
}
export function serve(path,{mastery=process.env.WARCAMP_MASTERY_QA==='1',frontier=process.env.WARCAMP_FRONTIER_QA==='1',vertical=process.env.WARCAMP_VERTICAL_QA==='1',hunt=process.env.WARCAMP_HUNT_QA==='1',port=35184}={}){
 if(mastery)frontier=true;
 if(frontier)hunt=true;
 if(hunt&&vertical)throw Error('Use the dedicated western ridge room');
 const moveGround=mastery?expeditionGeometry.advance:advance;
 const db=checkpoint(mastery?path+'.mastery':vertical?path+'.vertical':frontier?path+'.frontier':hunt?path+'.hunt':path),room=new Room(),players=new Map(),positions=new Map();
 let finds=mastery?db.read().finds??{}:undefined;
 let stable=frontier?db.read().stable??remount():undefined;
 if(stable?.phase==='ridden')park(stable,stable.owner);
 let trailRevision=frontier?db.read().trailRevision??0:0;
 let lastFish=frontier?db.read().lastFish:undefined,restUntil=frontier?db.read().restUntil??0:0;
 let expedition=hunt?db.read().expedition??newHunt():undefined;
 const wss=new WebSocketServer({host:'127.0.0.1',port,maxPayload:1024,
   verifyClient:({origin})=>origin==='http://127.0.0.1:35183'});
 const now=()=>Math.floor(Date.now()*HZ/1000);
 const store={read:db.read,commit(version,epoch,next){
   if(stable)Object.assign(next,{stable,finds,trailRevision,lastFish,restUntil});
   if(expedition)next.expedition=expedition;
   for(const seat of next.seats)if(positions.has(seat.id))seat.last=vertical||mastery?checkpointRunner(positions.get(seat.id)):{...positions.get(seat.id)};
   return db.commit(version,epoch,next);
 }};
 function failClosed(){
   room.environment=undefined;
   for(const q of room.online)q.ws.close();
 }
 function trail(p,m){
   if(!frontier||!room.environment)return;
   const snap=db.read(),seat=snap.seats.find(q=>q.id===p.id);
   snap.stable={...stable};snap.trailRevision=trailRevision;
   if(!trailAct(seat,positions.get(p.id),snap,m,Date.now()))return;
   ({stable,finds,trailRevision,lastFish,restUntil=0}=snap);
   seat.last={...positions.get(p.id)};
   snap.version++;
   if(!store.commit(snap.version-1,snap.epoch,snap))return failClosed();
   if(m.verb==='ride'){p.pace=new StagPace();p.until=0;}
   if(m.verb==='reel')for(const member of room.online)member.line=undefined;
   p.line=seat.line;
   broadcast();
 }
 function encounter(p,m){
   if(riding(stable,p.id)||!expedition||!room.environment||!m||!Number.isSafeInteger(m.seq))return false;
   const snap=store.read(),seat=snap.seats.find(s=>s.id===p.id),pos=positions.get(p.id);
   if(!seat||!pos||m.epoch!==snap.epoch||m.seq<=seat.seq||m.stage!==expedition.stage)return false;
   const trial=structuredClone(expedition);
   if((m.verb==='blade'||m.verb==='rifle')&&!accessible(pos,{x:trial.x,z:trial.z,y:height(trial.x,trial.z)+1.5}))return false;
   if(!actHunt(trial,{...pos,id:p.id},m.verb,m.yaw))return false;
   const previous=expedition;
   seat.seq=m.seq;snap.version++;expedition=trial;
   if(!store.commit(snap.version-1,snap.epoch,snap)){expedition=previous;failClosed();return false;}
   // Publish a short presentation cue only after the authoritative commit.
   if(m.verb==='blade'||m.verb==='rifle'){
     p.face=m.yaw;
     p.cue={seq:m.seq,verb:m.verb,until:performance.now()+310};
   }
   return true;
 }
 function bind(){
   room.environment=environmentHost({policy:'exploration',registry:catalog,
     position:id=>positions.get(id),store,epoch:db.read().epoch,tick:now});
 }
 bind();
 const broadcast=()=>{
   if(!room.environment)return;
   const stamp=performance.now();
   const online=room.online,rows=vertical?online.map(q=>{const s=positions.get(q.id);return [q.id,s.x,s.z,pose(s)];}):online.map(q=>{
     const {x,z}=positions.get(q.id);
     if(!hunt)return [q.id,x,z];
     const cue=q.cue?.until>stamp?q.cue:null;
     const s=positions.get(q.id);
     return [q.id,x,z,{...(mastery?pose(s):{}),cls:q.cls,yaw:mastery?s.yaw:q.face??0,pitch:q.pitch??0,seq:cue?.seq,verb:cue?.verb}];
   });
   for(const q of online)if(q.ws.readyState===1&&q.ws.bufferedAmount<8192){
     const view=room.environment.view(q.version);
     const here=positions.get(q.id);
     const nearby=rows.filter(([,x,z])=>Math.hypot(x-here.x,z-here.z)<48);
     
     const left=q.line?q.line.bite-Date.now():-Infinity;
     const trail=frontier?{stable,finds,revision:trailRevision,lastFish,restUntil,
       line:restUntil>Date.now()||left< -2500?'ready':left>0?'waiting':'bite'}:undefined;
     const packet=JSON.stringify({rows:nearby,view,expedition,trail});
     if(!view&&packet===q.lastRows&&(!(hunt||vertical)||q.heartbeat>now()))continue;
     q.heartbeat=now()+HZ/2;
     q.lastRows=packet;
     q.ws.send(packet);
     if(view)q.version=view.version;
   }
 };
 wss.on('connection',ws=>{
   let p;
   const timeout=setTimeout(()=>{if(!p)ws.close();},4000);
   ws.on('error',()=>ws.close());
   ws.on('message',buf=>{
     let m;try{m=JSON.parse(buf);}catch{return;}
     if(!m||typeof m!=='object')return;
     if(!p){
       if(!room.environment||m.t!=='join'||(m.mastery===true)!==mastery||(m.vertical===true)!==vertical||(m.hunt===true)!==hunt||(m.frontier===true)!==frontier)return ws.close();
       const state=db.read();
       let seat=state.seats.find(s=>s.ticket===m.ticket);
       if(!seat){
         if(room.online.length>=4||state.seats.length>=32)return ws.close();
         seat={id:randomUUID(),ticket:randomUUID(),seq:0,next:0};state.seats.push(seat);
         state.version++;
         if(!db.commit(state.version-1,state.epoch,state))return ws.close();
       }
       const prior=players.get(seat.id);
       if(prior?.ws||room.online.length>=4)return ws.close();
       p=prior??{id:seat.id};
       if(!prior){room.add(p);players.set(p.id,p);}
       if(frontier)p.line=seat.line;
       p.ws=ws;p.version=-1;p.nextLook=0;p.cue=null;p.lastRows=null;p.until=0;p.budget=40;p.start=now();
       positions.set(p.id,vertical||mastery?runner(seat.last,mastery):seat.last??{x:0,y:4,z:27});
       ws.send(JSON.stringify({ticket:seat.ticket,id:p.id,seq:seat.seq}));
       broadcast();return;
     }
     if(now()-p.start>=HZ){p.start=now();p.budget=40;}
     if(--p.budget<0)return;
     if(hunt&&m.t==='appearance'){
       if((p.nextLook??0)<=now()&&['leader','rifleman','medic','engineer','support','marksman','scout','crewman'].includes(m.cls)){
         p.cls=m.cls;p.nextLook=now()+HZ;
       }
       return;
     }
     if(vertical){
       // Movement-only course. No inventory, loot, stone or world writes.
       steer(positions.get(p.id),m);
       return;
     }
     if(mastery&&!riding(stable,p.id)){
       const state=positions.get(p.id);
       if(m.t==='move'){
         if(steer(state,m))p.pitch=m.pitch*.48;
         return;
       }
       if(state.mode!=='walk'&&!(state.mode==='dive'&&m.t==='trail'&&m.verb==='arch'))return;
       if(state.z< -145&&!(m.t==='trail'&&['ledger','chime'].includes(m.verb)))return;
     }
     if(m.t==='trail'){trail(p,m);return;}
     if(m.t==='hunt'){if(encounter(p,m))broadcast();return;}
     if(m.t==='move'&&[m.tx,m.tz].every(v=>Number.isFinite(v)&&Math.abs(v)<=145)){
       if(hunt){
         p.sprint=m.sprint===true;
         if(Number.isFinite(m.yaw)&&Math.abs(m.yaw)<=Math.PI)p.face=m.yaw;
         if(Number.isFinite(m.pitch)&&Math.abs(m.pitch)<=1.57)p.pitch=m.pitch;
       }
       p.tx=m.tx;p.tz=m.tz;p.until=now()+12;
     }else if(m.t==='input'&&m.environment&&room.input(p,m))broadcast();
   });
   ws.on('close',()=>{
     clearTimeout(timeout);if(!p||p.ws!==ws)return;
     const leader=room.online[0]===p;
     if(riding(stable,p.id)){park(stable,p.id);trailRevision++;}
     const state=db.read();state.version++;
     if(!store.commit(state.version-1,state.epoch,state)){
       room.environment=undefined;
       for(const q of room.online)q.ws.close();
     }
     p.ws=null;positions.delete(p.id);
     if(leader&&room.environment){
       try{db.migrate();bind();for(const q of room.online)q.version=-1;}
       catch{room.environment=undefined;for(const q of room.online)q.ws.close();return;}
     }
     broadcast();
   });
 });
 let tick=0,last=performance.now(),credit=0;
 const timer=setInterval(()=>{
   // On Windows the interval can fire considerably later than 33 ms.
   // Accumulate bounded 30 Hz steps from server time, never client time.
   if(vertical){
     const ts=performance.now();
     credit=Math.min(4,credit+(ts-last)*HZ/1000);last=ts;
     let emit=false;
     while(credit>=1){
       credit--;
       for(const p of room.online)stepRunner(positions.get(p.id));
       if(++tick%3===0)emit=true;
     }
     if(emit&&room.online.length)broadcast();
     return;
   }
   const ts=performance.now();
   credit=Math.min(4,credit+(ts-last)*HZ/1000);last=ts;
   while(credit>=1){
   credit--;
   for(const p of room.online){
     const pos=positions.get(p.id),mounted=riding(stable,p.id);
     if(mastery&&!mounted){stepRunner(pos);continue;}
     if(p.until<now()){
       if(mounted)p.pace.step(1/HZ,0,false,false);
       continue;
     }
     if(!mounted&&!p.sprint){moveGround(pos,p.tx-pos.x,p.tz-pos.z);continue;}
     const d=Math.hypot(p.tx-pos.x,p.tz-pos.z);
     const hub=Math.abs(pos.x)<55&&Math.abs(pos.z)<42;
     if(mounted)p.pace.step(1/HZ,Math.min(d*HZ,p.pace.speed),p.sprint,hub);
     const speed=mounted?(hub?2.7:p.pace.speed):7.7;
     const k=Math.min(1,speed/HZ/Math.max(.001,d));
     const x=pos.x+(p.tx-pos.x)*k,z=pos.z+(p.tz-pos.z)*k;
     for(let i=0;i<3;i++)moveGround(pos,x-pos.x,z-pos.z);
     if(mounted){
       follow(stable,pos);
       if(mastery){pos.safe={x:pos.x,z:pos.z};pos.yaw=stable.yaw;pos.ttl=0;}
     }
   }
   if(++tick%3===0&&room.online.length){
     if(expedition&&room.environment){
       const swings=expedition.swings;
       stepHunt(expedition,room.online.map(p=>({...positions.get(p.id),id:p.id})),3/HZ);
       if(swings!==expedition.swings){
         const state=store.read();state.version++;
         if(!store.commit(state.version-1,state.epoch,state))failClosed();
       }
     }
     broadcast();
   }
   }
 },1000/HZ);
 wss.on('close',()=>clearInterval(timer));
 return wss;
}
