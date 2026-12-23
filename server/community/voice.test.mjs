// Synthetic µ-law-sized test blocks only. No microphone, browser, real
// identities, credentials, public listener or external network access.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {once} from 'node:events';
import {setTimeout as wait} from 'node:timers/promises';
import {createDirectory,digest} from '../live/communityDirectory.mjs';
import {createHost} from './host.mjs';
const {WebSocket}=createRequire(new URL('../live/package.json',import.meta.url))('ws');
const origin='https://test.example.org';
async function until(ok,why){
 const deadline=Date.now()+20000;
 while(!ok()){
   assert.ok(Date.now()<deadline,why);
   await wait(15);
 }
}
async function flush(ws){
 const pong=once(ws,'pong');ws.ping();await pong;
}
test('simultaneous community battles isolate voice tickets, squads, team audio and moderation',{timeout:35000},async()=>{
 const directory=createDirectory(),instances=[],sockets=[];
 const connect=async(url)=>{
   const ws=new WebSocket(url,{origin});sockets.push(ws);await once(ws,'open');return ws;
 };
 const join=async(id,secret)=>{
   const endpoint='wss://'+id+'.example.org/community';
   const host=createHost({id,endpoint,origins:[origin],publicKey:directory.publicKey,protocol:1,
     name:id,region:'iad',capacity:4,map:'valley',mode:'duel'},{audit:()=>{}});
   instances.push(host);
   host.server.listen(0,'127.0.0.1');await once(host.server,'listening');
   directory.enroll({id,operatorHash:digest(secret),endpoint});
   directory.register(host.registration(),secret);directory.heartbeat(id,secret,host.presence());
   const base='ws://127.0.0.1:'+host.server.address().port;
   const seats=[];
   for(const {ticket,subject} of directory.issue(id,Array.from({length:4},(_,i)=>({
     owner:'owner-'+i,captain:{name:'Fox '+i,species:'fox',coat:'natural',silk:'pine'}
   })))){
     const game=await connect(base+'/community'),p={game,subject,heard:[],resets:[]};
     seats.push(p);
     game.on('message',data=>{
       const m=JSON.parse(data);
       if(m.t==='welcome')game.send(JSON.stringify({t:'voice'}));
       if(m.t==='voice')p.key=m.key;
       if(m.t==='roster')p.room=m.room;
       if(m.phase==='play')p.team=m.players.find(r=>r[0]===subject)?.[4];
     });
     game.send(JSON.stringify({t:'hello',ticket,protocol:1}));
     await until(()=>p.key&&p.room,'game socket failed to authorize voice');
   }
   return {seats,base,host};
 };
 const denied=async(base,key)=>{
   const ws=await connect(base+'/voice');let ready=false;
   ws.on('message',data=>{if(data.toString()==='ready')ready=true;});
   const closed=once(ws,'close');ws.send(key);await closed;
   assert.equal(ready,false);
 };
 const settings=async(p,overrides={})=>{
   p.voice.send(JSON.stringify({room:p.room,channel:'squad',scope:'team',wire:2,rev:2,muted:[],...overrides}));
   await flush(p.voice);
 };
 const speak=async(p,byte)=>{p.voice.send(Buffer.alloc(320,byte));await flush(p.voice);};
 try{
   const [a,b]=await Promise.all([join('east','1'.repeat(64)),join('west','2'.repeat(64))]);
   assert.notEqual(a.seats[0].subject,b.seats[0].subject);
   assert.notEqual(a.seats[0].room,b.seats[0].room);
   await denied(b.base,a.seats[0].key);
   for(const {seats,base} of [a,b])for(const p of seats){
     const ws=p.voice=await connect(base+'/voice');
     const opened=once(ws,'message');ws.send(p.key);
     assert.equal((await opened)[0].toString(),'ready');
     ws.on('message',data=>{
       if(data.toString()==='beat')return;
       const event=JSON.parse(data);
       if(event.audio)p.heard.push(event);
       if(event.reset)p.resets.push(event.reset);
     });
     await settings(p);
   }
   await denied(a.base,a.seats[0].key);
   await until(()=>[...a.seats,...b.seats].every(p=>p.team!==undefined),'two active workers required');
   for(const group of [a,b])assert.deepEqual(group.seats.map(p=>p.team),[0,0,1,1]);
   await Promise.all([speak(a.seats[0],21),speak(b.seats[0],208)]);
   await until(()=>a.seats[1].heard.length&&b.seats[1].heard.length,'no team audio');
   for(const [{seats},value] of [[a,21],[b,208]]){
     const [event]=seats[1].heard;
     assert.equal(event.id,seats[0].subject);assert.equal(event.room,seats[1].room);
     assert.equal(event.channel,'squad');assert.deepEqual(Buffer.from(event.audio,'base64'),Buffer.alloc(320,value));
   }
   a.host.admin(null,'mute',a.seats[0].subject);
   await until(()=>a.seats[1].resets.includes(a.seats[0].subject),'muting did not revoke buffered speech');
   await Promise.all([speak(a.seats[0],19),speak(b.seats[0],207)]);
   await until(()=>b.seats[1].heard.length===2,'unrelated relay stopped');
   a.host.admin(null,'unmute',a.seats[0].subject);
   await settings(a.seats[1],{room:b.seats[1].room});
   await speak(a.seats[0],31);
   await settings(a.seats[1],{scope:'friends'});
   await speak(a.seats[0],32);
   await settings(a.seats[1]);
   await speak(a.seats[0],33);
   await until(()=>a.seats[1].heard.length>=2,'unmuted voice missing');
   await Promise.all([...a.seats,...b.seats].map(p=>flush(p.voice)));
   for(const {seats} of [a,b])assert.deepEqual(seats.map(p=>p.heard.length),[0,2,0,0]);
   assert.equal(Buffer.from(a.seats[1].heard[1].audio,'base64')[0],33);
   assert.equal(Buffer.from(b.seats[1].heard[1].audio,'base64')[0],207);
   const speaker=b.seats[0];
   speaker.game.close();await once(speaker.game,'close');
   const closed=once(speaker.voice,'close');speaker.voice.send(Buffer.alloc(320,77));await closed;
   await flush(b.seats[1].voice);assert.equal(b.seats[1].heard.length,2);
 }finally{
   for(const ws of sockets)ws.terminate();
   await Promise.all(instances.map(host=>host.close()));
 }
});
