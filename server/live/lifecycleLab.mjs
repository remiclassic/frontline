// Local, offline repeated match lifecycle audit. node --expose-gc server/live/lifecycleLab.mjs 100
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {WebSocket,WebSocketServer} from 'ws';
import {Room} from './rules.mjs';
import {workerCount} from './squad.mjs';
import {broadcast} from './broadcast.mjs';
import {route} from './voice.mjs';

const cycles=Number(process.argv[2]??100);
assert.ok(global.gc&&Number.isInteger(cycles)&&cycles>=1&&cycles<=100);
const server=new WebSocketServer({host:'127.0.0.1',port:0,perMessageDeflate:false});
await once(server,'listening');
const refs=[],channels={},entities={},metrics=[];
let networkPeak=0,recovered=0;
async function until(test){
  const deadline=performance.now()+20000;
  while(!test()){assert.ok(performance.now()<deadline,'worker or socket timeout');await delay(10);}
}
function track(kind,obj){refs.push([kind,new WeakRef(obj)]);}
async function join(p){
  const accept=once(server,'connection');
  const c=new WebSocket('ws://127.0.0.1:'+server.address().port);
  const [[socket]]=await Promise.all([accept,once(c,'open')]);
  p.ws=socket;p.client=c;p.received=0;
  c.on('message',()=>p.received++);
  track('socket',socket);track('client',c);
}
async function drop(p){
  const done=Promise.all([once(p.ws,'close'),once(p.client,'close')]);
  p.client.close();await done;
  p.ws=null;p.client=null;p.expires=Date.now()+120000;
}
async function match(i){
  const room=new Room('private');
  track('room',room);
  const seats=Array.from({length:8},(_,j)=>({id:'seat'+j,setup:{cls:'rifleman'},gzip:true,delta:true,nested:true}));
  try{
    for(const p of seats){await join(p);room.add(p);track('seat',p);}
    room.queue('duel',{arena:true,map:i%2?'dust':'valley',mode:'tdm',seed:i});
    for(let t=0;t<room.queueTicks;t++)room.step();
    await until(()=>room.phase==='play');
    track('field',room.field);
    for(const channel of ['local','squad','party','local']){
      const opts={channel,room:room.id,muted:[]};
      const mix=route(seats[0],seats[1],opts,opts,{communicate:()=>true});
      if(mix)channels[channel]=(channels[channel]??0)+1;
      for(const p of seats)room.input(p,{controls:[1,0,5,0,0,0,0,0]});
      room.step();
      const tick=room.tick;
      await until(()=>room.tick>tick);
      assert.equal(broadcast(room).sent,8);
      networkPeak=Math.max(networkPeak,...seats.map(p=>p.ws.bufferedAmount));
      if(channel==='squad'){
        await drop(seats[0]);room.step();
        await until(()=>room.tick>tick+2);
        await join(seats[0]);seats[0].expires=0;
      }
    }
    await until(()=>seats[0].received>=2);
    recovered++;
    for(const [prefix,obj] of [['world',room.field.world],['fx',room.field.fx],['field',{players:room.field.players}]]){
      for(const [key,value] of Object.entries(obj??{}))if(Array.isArray(value)){
        const k=prefix+'.'+key;
        entities[k]=Math.max(entities[k]??0,value.length);
        track(k,value);
      }
    }
    await Promise.all(seats.map(drop));
    room.players.clear();room.step();
    assert.equal(room.phase,'end');
    await until(()=>!workerCount()&&!server.clients.size);
  }finally{
    room.field?.end();
    for(const p of seats){p.client?.terminate();p.ws?.terminate();}
  }
}
async function sample(i){
  await delay(50);global.gc();await delay(30);global.gc();
  const retained={};
  for(const [kind,r] of refs)if(r.deref())retained[kind]=(retained[kind]??0)+1;
  refs.length=0;
  const {rss,heapUsed,external,arrayBuffers}=process.memoryUsage();
  const sample={cycle:i,rss,heapUsed,external,arrayBuffers,retained,workers:workerCount(),sockets:server.clients.size,
    listeners:server.eventNames().reduce((n,k)=>n+server.listenerCount(k),0),
    timers:process.getActiveResourcesInfo().filter(k=>k==='Timeout').length};
  metrics.push(sample);console.error(JSON.stringify(sample));
}
try{
  await sample(0);
  for(let i=1;i<=cycles;i++){
    await match(i);
    if(i===1||i%10===0||i===25||i===cycles)await sample(i);
  }
  console.log(JSON.stringify({cycles,recovered,channels,entities,networkPeak,metrics},null,2));
}finally{server.close();}
