// Synthetic, isolated voice transport benchmark. No provider credentials or game accounts.
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {setTimeout as sleep} from 'node:timers/promises';
import {WebSocket} from 'ws';
import {createVoice} from './voice.mjs';
import {budget} from './rtcBudget.mjs';
const mode=process.argv[2],n=100;
if(!mode){
 for(const which of ['off','legacy','sfu']){
   const child=fork(new URL(import.meta.url),[which],{execArgv:[]});
   const [{port,tickets}]=await once(child,'message');
   const sockets=[];
   if(which!=='off')await Promise.all(tickets.map(async(key,i)=>{
     const ws=new WebSocket('ws://127.0.0.1:'+port);
     sockets.push(ws);await once(ws,'open');ws.send(key);await once(ws,'message');
     const send=o=>ws.readyState===1&&ws.send(JSON.stringify(o));
     const rpc=(action,obj={})=>send({t:'sfu',action,id:++ws.seq,...obj});
     ws.seq=0;
     ws.on('message',buf=>{
       if(which!=='sfu')return;
       const m=JSON.parse(buf);
       if(m.id===1)rpc('publish',{tracks:[{mid:'0'}],sessionDescription:{type:'offer',sdp:'v=0\r\nm=audio 1 RTP/AVP 0\r\n'}});
       if(m.t==='sfuMix'&&m.speakers.length===4&&!ws.sub){ws.sub=true;rpc('subscribe',{tracks:m.speakers})}
     });
     send({wire:2,scope:'team',channel:'shout',room:'r',muted:[],sfu:which==='sfu',packed:true});
     if(which==='sfu')rpc('open');
   }));
   const tone=Buffer.alloc(320,200);
   const timer=setInterval(()=>{for(const ws of sockets.slice(0,24))if(ws.readyState===1)
     ws.send(which==='sfu'?JSON.stringify({t:'sfuTalk',held:true}):tone)},which==='sfu'?900:40);
   await sleep(2500);child.send('measure');
   const [result]=await once(child,'message');console.log(JSON.stringify(result));
   clearInterval(timer);for(const s of sockets)s.terminate();child.disconnect();await once(child,'exit');
 }
}else{
 const sessions=new Map(),room={id:'r',phase:'play',mode:'rift',players:new Set()},tickets=[],connections=[];
 let id=0;
 const rtc=mode==='sfu'?{usage:budget({}),canVoice:()=>true,
   call:async(session,action,body)=>session?{tracks:body.tracks.map((t,i)=>({...t,mid:t.mid??String(i+1)}))}:{sessionId:'s'+(++id)}}:undefined;
 const voice=createVoice({sessions,rtc,social:{communicate:()=>true},send:(_,m)=>tickets.push(m.key)});
 for(let i=0;i<n;i++){
   const p={room,owner:'qa'+i,id:String(i).padStart(10,'0'),ws:{readyState:1},team:0,x:0,y:0,z:0,yaw:0};
   sessions.set(p.owner,p);room.players.add(p);voice.ticket(p);
 }
 const http=createServer();http.on('connection',s=>connections.push(s));http.on('upgrade',voice.upgrade);
 http.listen(0,'127.0.0.1');await once(http,'listening');
 process.send({port:http.address().port,tickets});
 await once(process,'message');
 const bytes=()=>connections.reduce((sum,s)=>sum+s.bytesWritten,0);
 const start=performance.now(),cpu=process.cpuUsage(),b=bytes();await sleep(10000);
 const elapsed=performance.now()-start,used=process.cpuUsage(cpu);
 process.send({mode,elapsed,cpu:(used.user+used.system)/elapsed/10,rss:process.memoryUsage.rss()/1048576,
   mbps:(bytes()-b)*8/elapsed/1000,tracks:voice.stats?.().rtcStreams});
 voice.dispose();http.close();
}
