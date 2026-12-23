// Loopback companion to capacity.mjs. The relay runs in the measured game
// process. Synthetic clients run in a child, never on a hosted provider.
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {WebSocket} from 'ws';
import {createVoice} from './voice.mjs';
import {budget} from './rtcBudget.mjs';

export async function startVoice(mode,seats){
  const sessions=new Map(),tickets=[],connections=[];
  for(const p of seats.values()){
    p.owner='fixture-'+p.id;
    sessions.set(p.owner,p);
  }
  let ids=0,published=0,subscriptions=0,closed=0;
  const rtc=mode==='mock-sfu'?{usage:budget({}),canVoice:()=>true,async call(id,action,body){
    if(!id)return {sessionId:'session'+(++ids)};
    if(action==='tracks/close')closed+=body.tracks.length;
    return {tracks:body.tracks.map(t=>{
      if(t.location==='remote'){subscriptions++;return {...t,mid:String(++ids)};}
      if(t.location==='local')published++;
      return t;
    })};
  }}:undefined;
  const voice=createVoice({sessions,rtc,social:{communicate:()=>true},send:(p,m)=>tickets.push({room:p.room.id,key:m.key})});
  const http=createServer();
  http.on('connection',s=>connections.push(s));
  http.on('upgrade',voice.upgrade);
  http.listen(0,'127.0.0.1');
  await once(http,'listening');
  const child=fork(new URL(import.meta.url),['client'],{windowsHide:true,execArgv:[]});
  const stop=()=>{child.kill();voice.dispose();http.close();};
  const wait=async()=>{
    const signal=AbortSignal.timeout(12000);
    const [message]=await once(child,'message',{signal});
    return message;
  };
  try{
    for(const p of sessions.values())voice.ticket(p);
    const ready=wait();
    child.send({mode,port:http.address().port,tickets});
    const {talkers}=await ready;
    const snapshot=()=>({rx:connections.reduce((sum,s)=>sum+s.bytesRead,0),
      tx:connections.reduce((sum,s)=>sum+s.bytesWritten,0),subscriptions,closed});
    let start;
    return {
      begin(){start=snapshot();},
      async report(seconds){
        const end=snapshot();
        const result=wait();child.send('report');
        const clients=await result;
        const wsIn=end.rx-start.rx,wsOut=end.tx-start.tx;
        return {mode,talkers,wsIn,wsOut,upMbps:+(wsIn*8/seconds/1e6).toFixed(4),
          downMbps:+(wsOut*8/seconds/1e6).toFixed(4),published,subscribedDuringWindow:end.subscriptions-start.subscriptions,
          closedDuringWindow:end.closed-start.closed,subscriptionsIncludingWarmup:subscriptions,
          activeAtEnd:voice.stats?.().rtcStreams,...clients};
      },
      stop
    };
  }catch(e){stop();throw e;}
}

if(process.argv[2]==='client'){
  process.on('disconnect',()=>process.exit(0));
  const [{mode,port,tickets}]=await once(process,'message');
  const sfu=mode==='mock-sfu',sockets=[];
  let audio=0,mixes=0,errors=0;
  await Promise.all(tickets.map(async({key,room})=>{
    const socket=new WebSocket('ws://127.0.0.1:'+port+'/voice');
    sockets.push(socket);
    await once(socket,'open');
    const response=once(socket,'message');socket.send(key);
    if(String((await response)[0])!=='ready')throw Error('No voice ticket');
    let sequence=0,waiting=false;
    const subscribed=new Map();
    const send=payload=>{if(socket.readyState===1)socket.send(JSON.stringify(payload));};
    function rpc(action,body={}){
      waiting=true;send({t:'sfu',id:++sequence,action,...body});
    }
    socket.on('error',()=>errors++);
    socket.on('message',(data,binary)=>{
      if(binary){audio++;return;}
      if(String(data)==='beat')return;
      const m=JSON.parse(data);
      if(!sfu){if(m.audio)audio++;return;}
      if(m.t==='sfu'){
        waiting=false;
        if(m.error){errors++;return;}
        if(m.id===1)rpc('publish',{tracks:[{mid:'0'}],sessionDescription:{type:'offer',sdp:'v=0\r\nm=audio 1 RTP/AVP 0\r\n'}});
        for(const t of m.result?.tracks??[])if(t.location==='remote')subscribed.set(t.sessionId,t.mid);
      }
      if(m.t==='sfuMix'&&!waiting){
        mixes++;
        const allowed=new Set(m.speakers.map(s=>s.sessionId));
        // The server closes revoked tracks on the same sweep.
        for(const id of subscribed.keys())if(!allowed.has(id))subscribed.delete(id);
        const tracks=m.speakers.filter(s=>!subscribed.has(s.sessionId));
        if(tracks.length)rpc('subscribe',{tracks});
      }
    });
    send({wire:2,scope:'team',channel:'shout',room,muted:[],sfu,packed:true});
    if(sfu)rpc('open');
  }));
  const tone=Buffer.alloc(320,200),talkers=Math.min(24,Math.max(2,Math.ceil(tickets.length/4)));
  const speak=()=>{
    for(const ws of sockets.slice(0,talkers))if(ws.readyState===1)
      ws.send(sfu?JSON.stringify({t:'sfuTalk',held:true}):tone);
  };
  const timer=setInterval(speak,sfu?900:40);
  process.send({talkers});
  await once(process,'message');clearInterval(timer);
  process.send({connected:sockets.filter(ws=>ws.readyState===1).length,errors,
    audioFramesIncludingWarmup:audio,mixesIncludingWarmup:mixes});
}
