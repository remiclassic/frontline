// Run from the repository root with a prebuilt server/live/generated bundle.
// node server/live/capacity.mjs [seconds=15] [seats per match=8] [duel,wild]
// node server/live/capacity.mjs 60 8 versus,versus
// LARGE_MATCH_CAP=100 node server/live/capacity.mjs 30 100 duel dust
// One fresh process per run. Only simulated clients live in the child process.
// cpuPctOneCore includes the host, both workers, worker IPC, zlib and runtime
// GC. Values can exceed 100%. No authentication or TLS. Optional loopback
// voice runs only when CAPACITY_VOICE is legacy or mock-sfu.
// Baseline RSS is after socket admission but before terrain loads. OS maxRSS
// covers the whole process lifetime, while window sampling can miss short peaks.
// The worker emits timing batches every 30 ticks, so percentile boundaries
// can overlap up to 29 warmup ticks. Durations are wall time, not CPU cost.
// Payload excludes TCP, WebSocket framing and controls in the other direction.
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {PerformanceObserver} from 'node:perf_hooks';
import {setTimeout as delay} from 'node:timers/promises';
import {WebSocketServer} from 'ws';
import {broadcast} from './broadcast.mjs';
import {Room,HZ,CAP,LARGE_CAP,largeMaps} from './rules.mjs';
import {workerLimit,workerCount} from './squad.mjs';

const seconds=Number(process.argv[2]??15),size=Number(process.argv[3]??8);
const modes=(process.argv[4]??'duel,wild').split(',');
const sustained=process.env.SUSTAINED==='1';
const reconnectEvery=sustained?Number(process.env.CAPACITY_REJOIN_SECONDS??0):0;
const voiceMode=process.env.CAPACITY_VOICE??'off';
assert.ok(['off','legacy','mock-sfu'].includes(voiceMode));
if(voiceMode!=='off')assert.ok(!reconnectEvery&&modes.length===1,'Use one stable room for voice comparisons');
let voice;
assert.ok(Number.isInteger(reconnectEvery)&&(reconnectEvery===0||reconnectEvery>=5));
assert.ok(Number.isInteger(seconds)&&seconds>=3&&seconds<=(sustained?7200:120));
const large=size>CAP;
assert.ok(Number.isInteger(size)&&size>=2&&size<=LARGE_CAP);
assert.ok(modes.length>=1&&modes.length<=workerLimit);
if(large)assert.ok(modes.every(mode=>mode==='duel')&&largeMaps.includes(process.argv[5]??'valley'));
assert.ok(modes.every(mode=>['duel','wild','versus'].includes(mode)));
if(sustained)assert.equal(modes.length,1);
let gcMs=0,collections=0;
const gc=new PerformanceObserver(list=>{for(const e of list.getEntries()){gcMs+=e.duration;collections++;}});
if(sustained)gc.observe({entryTypes:['gc']});
process.env.PROFILE_TICKS='1';
const rooms=modes.map((_,i)=>new Room(large?'':'bench'+i));
const mib=n=>+(n/1048576).toFixed(2);
const round=n=>+n.toFixed(2);
const cpu=()=>({time:performance.now(),usage:process.cpuUsage()});
function usage(start){
  const {user,system}=process.cpuUsage(start.usage);
  const elapsed=(performance.now()-start.time)/1000;
  return {elapsedSec:round(elapsed),userMs:round(user/1000),systemMs:round(system/1000),
    cpuPctOneCore:round((user+system)/10000/elapsed)};
}
const server=new WebSocketServer({host:'127.0.0.1',port:0,perMessageDeflate:false,maxPayload:512});
await once(server,'listening');
let inputs=0;
const peers=new Set(),seats=new Map();
server.on('connection',(ws,req)=>{
  const [match,seat]=req.url.slice(1).split('/').map(Number);
  const room=rooms[match];
  if(!room||!Number.isInteger(seat)||seat<0||seat>=size)return ws.terminate();
  const id='m'+match+'s'+seat;
  let player=seats.get(id);
  if(player){
    if(!reconnectEvery||player.ws)return ws.terminate();
    player.ws=ws;player.expires=0;
  }else{
    player={ws,id,large,gzip:true,delta:true,nested:true,setup:{cls:'rifleman'}};
    room.add(player);seats.set(id,player);
  }
  if(sustained)player.motion=true;
  peers.add(ws);
  ws.on('close',()=>{peers.delete(ws);if(player.ws===ws){
    player.ws=null;player.controls=null;player.dx=player.dz=0;player.action=player.mark=false;
    player.expires=Date.now()+120000;
  }});
  ws.on('message',buf=>{room.input(player,JSON.parse(buf));inputs++;});
});
const child=fork(new URL('./capacity-clients.mjs',import.meta.url),
  [server.address().port,modes.length,size].map(String),{windowsHide:true});
const messages=[];
child.on('message',m=>messages.push(m));
async function until(predicate,reason){
  const deadline=performance.now()+30000;
  while(!predicate()){
    assert.ok(child.exitCode===null&&performance.now()<deadline,reason);
    await delay(15);
  }
}
try{
  await until(()=>messages[0]?.ready&&peers.size===size*modes.length,'client startup');
  const baseline=process.memoryUsage.rss(),boot=cpu();
  const maps=['valley','dust'];
  for(const [i,r] of rooms.entries()){
    const mode=modes[i];
    const map=process.argv[5]??maps[i%maps.length];
    r.queue(mode,mode==='versus'?{versus:true,mode:process.argv[6]??'conquest',map,seed:52}:{large,arena:true,map,mode:'tdm',seed:0});
    for(let t=0;t<r.queueTicks;t++)r.step();
  }
  assert.equal(workerCount(),rooms.length);
  await until(()=>rooms.every(r=>r.phase==='play'),'worker startup');
  const startup=usage(boot);
  if(voiceMode!=='off')voice=await (await import('./capacity-voice.mjs')).startVoice(voiceMode,seats);
  child.send('start');
  let sent=0,bytes=0,expected=0,offline=0;
  let encodeMaxMs=0,queueMaxBytes=0;
  function snapshot(room){
    const begin=performance.now();
    expected+=size;
    offline+=size-room.online.length;
    const frame=broadcast(room);sent+=frame.sent;bytes+=frame.bytes;
    encodeMaxMs=Math.max(encodeMaxMs,performance.now()-begin);
    for(const p of room.players)queueMaxBytes=Math.max(queueMaxBytes,p.ws?.bufferedAmount??0);
  }
  // Large official arenas replicate from the worker's completed frame,
  // not the scheduled input pump. Keep historical short probes unchanged.
  if(sustained&&large)for(const room of rooms)room.onArenaFrame=()=>snapshot(room);
  function pump(n){
    for(const room of rooms){
      assert.equal(room.phase,'play');
      room.step();
      if(!room.onArenaFrame&&n%room.field.stride===0)snapshot(room);
    }
  }
  const warm=performance.now();
  for(let n=0;n<2*HZ;n++){
    pump(n);
    await delay(Math.max(0,warm+(n+1)*1000/HZ-performance.now()));
  }
  for(const r of rooms)r.field.cost.length=0;
  const before=rooms.map(r=>r.tick),warmSent=sent;
  inputs=sent=bytes=expected=offline=0;
  voice?.begin();
  const start=cpu();
  let peak=process.memoryUsage.rss(),steps=0;
  const costs=[],lags=[];
  let tickTotal=0,restarts=0,anchor=start.time,next=60000,playMs=0;
  let due=start.time,resets=0;
  const roundStartRss=mib(peak);
  let disconnects=0,nextRejoin=reconnectEvery*1000;
  while(performance.now()-start.time<seconds*1000){
    if(sustained){
      const r=rooms[0];
      if(r.phase==='end'){
        assert.ok(r.winner!==undefined,'Unexpected worker shutdown');
        playMs+=performance.now()-anchor;
        tickTotal+=r.tick-before[0];restarts++;
        await until(()=>!workerCount()&&r.online.length===size,'worker drain or seat recovery');
        r.queue(r.mode,r.op);
        for(let t=0;t<r.queueTicks;t++)r.step();
        await until(()=>r.phase==='play','round restart');
        before[0]=r.tick;anchor=due=performance.now();
      }
      costs.push(...r.field.cost.splice(0));
      const now=performance.now();
      if(reconnectEvery&&now-start.time>=nextRejoin&&now-start.time<seconds*1000-4000&&r.tick<8500){
        const p=seats.get('m0s'+(disconnects%size));
        assert.equal(p.ws?.readyState,1);
        p.ws.close(4001,'local recovery check');
        disconnects++;nextRejoin+=reconnectEvery*1000;
      }
      lags.push(Math.max(0,now-due));
      if(now-start.time>=next){
        console.log(JSON.stringify({progress:next/1000,time:new Date(),rssMiB:mib(process.memoryUsage.rss()),
          ticks:tickTotal+r.tick-before[0],steps,restarts,sent,inputs,bytes,skips:expected-sent,...usage(start)}));
        next+=60000;
      }
    }
    pump(steps++);
    peak=Math.max(peak,process.memoryUsage.rss());
    // Match the official loop's reset after a stall. Replaying all missed
    // sends produces bursts of duplicate old snapshots under contention.
    const now=performance.now();
    due+=1000/HZ;
    if(sustained&&due<now-1000/HZ){due=now+1000/HZ;resets++;}
    await delay(Math.max(1,due-now));
  }
  for(const room of rooms)room.onArenaFrame=undefined;
  const window=usage(start),maxRssKiB=process.resourceUsage().maxRSS;
  const battles=rooms.map((r,i)=>{
    const samples=(sustained?costs:r.field.cost.slice()).sort((a,b)=>a-b);
    const ticks=tickTotal+r.tick-before[i];
    assert.ok(ticks>0&&samples.length>0);
    return {mode:modes[i],map:r.op.map,score:r.score,ticks,hz:round(ticks/window.elapsedSec),samples:samples.length,
      workerStepP95WallMs:round(samples[Math.ceil(samples.length*.95)-1]),
      workerStepP99WallMs:round(samples[Math.ceil(samples.length*.99)-1]),
      workerStepMeanWallMs:round(samples.reduce((a,b)=>a+b,0)/samples.length)};
  });
  const data={encodeMaxMs:round(encodeMaxMs),queueMaxBytes,node:process.version,platform:process.platform,pid:process.pid,clientsPid:child.pid,
    seatsPerMatch:size,startup,window,baselineRssMiB:mib(baseline),sampledWindowPeakRssMiB:mib(peak),
    processPeakRssMiB:mib(maxRssKiB*1024),steps,inputs,sent,skips:expected-sent,offline,onlineSkips:expected-sent-offline,
    inputsPerSeatHz:round(inputs/size/rooms.length/window.elapsedSec),
    outboundPayloadMbps:round(bytes*8/window.elapsedSec/1e6),battles};
  assert.ok(inputs>0,'No player controls received');
  if(sustained){
    lags.sort((a,b)=>a-b);
    Object.assign(data,{restarts,resets,roundStartRss,endRssMiB:mib(process.memoryUsage.rss()),
      activeHz:round(battles[0].ticks*1000/(playMs+performance.now()-anchor)),mainGcMs:round(gcMs),collections,
      schedulingP99ms:round(lags[Math.ceil(lags.length*.99)-1]),schedulingMaxMs:round(lags.at(-1))});
  }
  if(voice){
    data.voice=await voice.report(window.elapsedSec);
    assert.equal(data.voice.connected,size,'Unexpected voice disconnects');
    if(voiceMode==='mock-sfu')assert.equal(data.voice.published,size,'Voice publish failures');
  }
  child.send({expect:sent+warmSent});
  await until(()=>messages[1]?.received===sent+warmSent,'client snapshot drain');
  assert.ok(messages[1].minimum>0);
  const {gaps,samples,decodeMaxMs}=messages[1];
  Object.assign(data,{gaps,samples,decodeMaxMs});
  if(sustained){
    assert.equal(messages[1].recoveries,disconnects);
    Object.assign(data,{disconnects,recoveries:messages[1].recoveries,worstResumeMs:messages[1].worstResumeMs,
      longestFrameGapMs:messages[1].longestFrameGapMs});
  }
  if(large)assert.equal(messages[1].shooters,size*modes.length,'Some controls failed to fire');
  console.log(JSON.stringify({...data,decodedIncludingWarmup:messages[1].received,shooters:messages[1].shooters}));
}finally{
  voice?.stop();
  gc.disconnect();
  for(const room of rooms)room.field?.end();
  for(const peer of peers)peer.terminate();
  server.close();
  if(child.connected)child.disconnect();
  child.kill();
}
