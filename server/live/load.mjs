// Loopback arena or --duel battlefield. Deliberately bypass admission limits without modifying production.
import {WebSocketServer,WebSocket} from 'ws';
import {gunzipSync} from 'node:zlib';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {Room,HZ} from './rules.mjs';
import {createDecoder} from './delta.mjs';
import {broadcast} from './broadcast.mjs';

process.env.PROFILE_TICKS='1';
const field=process.argv.includes('--duel');
const long=process.argv.includes('--long'),seconds=long?60:5;
const only=process.argv.find(arg=>arg.startsWith('--size='))?.slice(7);
if(only!==undefined&&!/^(2|4|8|16|32|64|100)$/.test(only))throw Error('Unsupported benchmark size');
for(const size of only?[Number(only)]:long?[100]:[2,4,8,16,32,64,100]){
  const baseline=process.memoryUsage.rss();
  let peak=baseline;
  const sampler=setInterval(()=>{peak=Math.max(peak,process.memoryUsage.rss());},100).unref();
  const server=new WebSocketServer({host:'127.0.0.1',port:0});
  const gzip=process.argv.includes('--gzip');
  const room=new Room(),clients=[],received=Array(size).fill(0);
  server.on('connection',ws=>{
    const player={ws,nested:process.argv.includes('--nested'),delta:process.argv.includes('--delta'),gzip,id:'p'+room.players.size};
    room.add(player);
    ws.on('message',data=>room.input(player,JSON.parse(data)));
  });
  await once(server,'listening');
  try{
    await Promise.all(received.map(async (_,i)=>{
      const ws=new WebSocket('ws://127.0.0.1:'+server.address().port);
      clients[i]=ws;
      const decode=createDecoder();
      ws.on('message',(data,binary)=>{
        if(binary){assert.ok(gzip);data=gunzipSync(data);}
        assert.equal(decode(JSON.parse(data)).players.length,size);
        received[i]++;
      });
      await once(ws,'open');
    }));
    room.queue(field?'duel':'bellwatch');
    for(let i=0;i<room.queueTicks;i++)room.step();
    if(field){
      const deadline=Date.now()+20000;
      while(room.phase!=='play'){
        assert.ok(Date.now()<deadline&&room.phase!=='end','Worker failed to start at '+size);
        room.step();await wait(33);
      }
    }
    const usage=process.cpuUsage();
    const initial=room.tick,start=performance.now(),cost=[];
    let total=0,sent=0;
    for(let i=0;i<seconds*HZ;i++){
      if(i%2===0)clients.forEach((ws,j)=>ws.send(JSON.stringify(field?{controls:[1,i%10===0?1:0,0,Math.sin(i+j),0,0,0,0]}:{x:Math.sin(i+j),z:Math.cos(i-j),yaw:0,action:true})));
      const begin=performance.now();
      room.step();
      if(i%2===0){
        const frame=broadcast(room);
        total+=frame.bytes;sent+=frame.sent;
      }
      cost.push(performance.now()-begin);
      await wait(Math.max(0,start+(i+1)*1000/HZ-performance.now()));
    }
    const elapsed=(performance.now()-start)/1000;
    const cpu=process.cpuUsage(usage);
    const simulationHz=(room.tick-initial)/elapsed;
    await wait(200);
    assert.equal(Math.min(...received),seconds*HZ/2);
    const samples=room.field?.cost.sort((a,b)=>a-b)??[];
    console.log(JSON.stringify({field,scope:'server + loopback clients',cpuCores:+((cpu.user+cpu.system)/1e6/elapsed).toFixed(2),baselineMiB:Math.round(baseline/1048576),sampledPeakMiB:Math.round(peak/1048576),ticks: samples.length,workerP95ms:samples.length?+samples[Math.ceil(samples.length*.95)-1].toFixed(2):null,simulationHz:+simulationHz.toFixed(1),rssMiB:Math.round(process.memoryUsage().rss/1048576),gzip,size,hz:+(seconds*HZ/elapsed).toFixed(1),sent,p99StepAndSendMs:+cost.sort((a,b)=>a-b)[Math.ceil(cost.length*.99)-1].toFixed(2),payloadMbps:+(total*8/elapsed/1e6).toFixed(2)}));
  }finally{
    clearInterval(sampler);
    room.field?.end();
    for(const ws of clients)ws?.terminate();
    server.close();
  }
}
