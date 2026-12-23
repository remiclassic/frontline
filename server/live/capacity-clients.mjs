// Invoked by capacity.mjs. No account, production connection or browser.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import {gunzipSync} from 'node:zlib';
import {createDecoder} from './delta.mjs';

const [port,count,size]=process.argv.slice(2).map(Number);
const received=Array(count*size).fill(0),clients=[];
const shooters=new Set();
const teams=[];
let total=0,expect,interval,frame=0;
let recoveries=0,worstResumeMs=0,longestFrameGapMs=0;
const gaps={combat:0,round:0,respawn:0,reconnect:0},samples={...gaps};
let decodeMaxMs=0;
function check(){
  if(total===expect){
    process.send({gaps,samples,decodeMaxMs,received:total,minimum:Math.min(...received),shooters:shooters.size,recoveries,worstResumeMs,longestFrameGapMs});
    expect=undefined;
  }
}
process.on('disconnect',()=>process.exit(0));
process.on('message',message=>{
  if(message==='start'){
    let due=performance.now();
    const send=()=>{
      clients.forEach((ws,j)=>{
        const phase=frame+j;
        const engaging=size>8&&teams[j]!==undefined;
        const heading=engaging?(teams[j]?1:-1)*Math.PI/2+.15*Math.sin(phase/13):Math.sin(frame/16+j);
        if(ws.readyState===1)ws.send(JSON.stringify({controls:[
          phase%40<20?1:0,0,phase%(engaging?5:12)===0?5:0,heading,engaging?.05*Math.sin(phase/7):.45,0,0,0
        ]}));
      });
      frame++;
      due+=1000/15;
      const now=performance.now();
      if(process.env.SUSTAINED==='1'&&due<now-1000/15)due=now+1000/15;
      interval=setTimeout(send,Math.max(1,due-now));
    };
    send();
  }else{clearTimeout(interval);expect=message.expect;check();}
});
async function connect(i,resume=0){
  const m=Math.floor(i/size),id='m'+m+'s'+i%size;
  const ws=clients[i]=new WebSocket('ws://127.0.0.1:'+port+'/'+m+'/'+i%size);
  const decode=createDecoder();
  let last=0,tick=-1,hp=0;
  ws.on('close',code=>{
    if(code===4001&&process.connected){
      const start=performance.now();
      setTimeout(()=>void connect(i,start),750);
    }
  });
  ws.on('message',(data,binary)=>{
    const began=performance.now();
    const state=decode(JSON.parse(binary?gunzipSync(data):data));
    const mine=state.players.find(row=>row[0]===id);
    assert.ok(mine);
    const now=performance.now();
    decodeMaxMs=Math.max(decodeMaxMs,Math.ceil(performance.now()-began));
    if(last||resume){
      const phase=!last?'reconnect':state.tick<tick?'round':hp<=0&&mine[11]>0?'respawn':'combat';
      samples[phase]++;
      gaps[phase]=Math.max(gaps[phase],Math.round(now-(last||resume)));
    }
    tick=state.tick;hp=mine[11];
    if(last)longestFrameGapMs=Math.max(longestFrameGapMs,Math.round(now-last));
    if(!last&&resume){recoveries++;worstResumeMs=Math.max(worstResumeMs,Math.round(now-resume));}
    last=now;
    teams[i]=mine[4];
    if(mine[6]>0)shooters.add(i);
    assert.ok(!state.players.some(row=>row[0].startsWith('m')&&!row[0].startsWith('m'+m+'s')));
    received[i]++;total++;check();
  });
  await once(ws,'open');
}
await Promise.all(received.map((_,i)=>connect(i)));
process.send({ready:true});
