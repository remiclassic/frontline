/**
 * node server/live/voiceRotation.mjs
 * Local authenticated control-socket simulation. No provider secrets,
 * browser, microphone, Cloudflare traffic or actual RTP media.
 */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {setTimeout as sleep} from 'node:timers/promises';
import {WebSocket} from 'ws';
import {createVoice} from './voice.mjs';
import {budget} from './rtcBudget.mjs';

async function run(count){
 const room={id:'fixture',phase:'play',code:'test',players:new Set(),field:{}};
 const sessions=new Map(),tickets=[],clients=[];
 const rows=Array.from({length:count},(_,i)=>{
   const p={id:'p'+i,owner:'local-'+i,room,ws:{readyState:1}};
   sessions.set(p.owner,p);room.players.add(p);
   const a=[p.id,(i>>1)*3,0,0,i%2];
   a[8]=1;a[10]='alive';a[11]=100;a[13]=(i%4<2)?'leader':'soldier';a[16]=i>>2;
   return a;
 });
 // Refresh the authoritative frame before the normal 500ms stale-pose cutoff.
 const step=()=>{room.field.players=rows.map((r,i)=>{const a=r.slice();a[3]=Math.sin(performance.now()/1000+i);return a})};
 step();const timer=setInterval(step,100);
 let mid=0,requests=0,published=0,errors=0,subscriptions=0,peak=0;
 let live=0,last=0,area=0;
 const integrate=()=>{const now=performance.now();area+=live*(now-last);last=now};
 const open=new Map();
 const rtc={usage:budget({}),canVoice:()=>true,async call(id,action,body){
   requests++;
   if(!id){const sessionId='session'+requests;open.set(sessionId,new Set());return {sessionId}}
   const tracks=open.get(id);
   return {tracks:body.tracks.map(t=>{
     if(action==='tracks/close'){
       if(tracks.delete(t.mid)){integrate();live--}
     }else if(t.location==='remote'){
       const key=String(++mid);
       tracks.add(key);integrate();subscriptions++;live++;peak=Math.max(peak,live);
       return {...t,mid:key};
     }else if(t.location==='local')published++;
     return t;
   })};
 }};
 const voice=createVoice({sessions,rtc,social:{communicate:()=>true},send:(p,m)=>tickets.push(m.key)});
 const http=createServer();http.on('upgrade',voice.upgrade);http.listen(0,'127.0.0.1');
 await once(http,'listening');
 const channels=['local','squad','command','party'];
 const rounds=[];
 let round;
 const settings=channel=>({wire:2,scope:'team',channel,room:room.id,muted:[],sfu:true});
 try{
   for(const p of sessions.values())voice.ticket(p);
   await Promise.all(tickets.map(async(key,i)=>{
     const ws=new WebSocket('ws://127.0.0.1:'+http.address().port+'/voice');
     await once(ws,'open');
     const response=once(ws,'message');ws.send(key);
     assert.equal(String((await response)[0]),'ready');
     const send=m=>ws.send(JSON.stringify(m));
     clients[i]={ws,send};
     let seq=0,busy=false;
     const rpc=(action,args)=>{busy=true;send({t:'sfu',id:++seq,action,...args})};
     ws.on('message',data=>{
       const m=JSON.parse(String(data));
       if(m.t==='sfu'){
         busy=false;
         if(m.error){errors++;return}
         if(m.id===1)rpc('publish',{tracks:[{mid:'0'}],sessionDescription:{type:'offer',sdp:'v=0\r\nm=audio 1 RTP/AVP 0\r\n'}});
         if(m.result?.tracks?.some(t=>t.location==='remote'))round.first??=Math.round(performance.now()-round.start);
       }
       if(m.t!=='sfuMix'||!m.speakers.length)return;
       assert.ok(m.speakers.length<=4);
       assert.equal(new Set(m.speakers.map(s=>s.id)).size,m.speakers.length);
       for(const s of m.speakers){
         const j=Number(s.id.slice(1));
         assert.ok(j!==i&&j%2===i%2);
         if(s.channel==='squad')assert.equal(i>>2,j>>2);
         if(s.channel==='command')assert.ok(i%4<2&&j%4<2);
         if(s.channel==='local')assert.ok(Math.abs(i-j)*1.5<20&&Number.isFinite(s.x+s.y+s.z)&&s.volume>0&&s.volume<=1);
       }
       if(!busy&&!round.receivers.has(i)){
         round.receivers.add(i);rpc('subscribe',{tracks:m.speakers});
       }
     });
     send(settings('local'));rpc('open');
   }));
   for(let i=0;i<100&&published<count;i++)await sleep(30);
   assert.equal(published,count);
   const cpu=process.cpuUsage(),start=performance.now();last=start;
   for(let n=0;n<8;n++){
     const channel=channels[n%4];
     const talkers=clients.filter((_,i)=>channel!=='command'||i%4<2);
     const size=Math.max(2,Math.ceil(count*.12));
     const chosen=Array.from({length:size},(_,j)=>talkers[(n*2+j)%talkers.length]);
     round={channel,start:performance.now(),receivers:new Set()};
     for(const c of chosen){c.send(settings(channel));c.send({t:'sfuTalk',held:true})}
     await sleep(1200);
     assert.ok(round.first>0&&live>0,channel+' no subscriptions');
     rounds.push({channel,firstControlAckMs:round.first,listeners:round.receivers.size,streams:live});
     for(const c of chosen)c.send({t:'sfuTalk',held:false});
     await sleep(800);
     assert.equal(live,0,'subscriptions left open between pushes');
   }
   integrate();
   const elapsed=last-start,used=process.cpuUsage(cpu);
   assert.equal(errors,0);assert.ok(clients.every(c=>c.ws.readyState===1));
   return {count,published,errors,requests,subscriptions,peak,avgStreams:+(area/elapsed).toFixed(2),
     estimatedGBPerHourAt96kbps:+(area/elapsed*96000*3600/8e9).toFixed(3),
     combinedNodeCpuPctOneCore:+((used.user+used.system)/elapsed/10).toFixed(2),rounds};
 }finally{
   clearInterval(timer);
   for(const c of clients)if(c)c.ws.terminate();
   await voice.dispose();http.close();
 }
}
for(const count of [8,16,32,64,100])console.log(JSON.stringify(await run(count)));
