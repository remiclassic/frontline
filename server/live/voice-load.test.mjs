// A loopback transport test. These are synthetic WebSocket peers and fixture
// poses, not a benchmark of battlefield simulation or 100 rendering browsers.
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {setTimeout as wait} from 'node:timers/promises';
import {WebSocket} from 'ws';
import {createVoice} from './voice.mjs';

test('100 opt-in local sockets shouting receive bounded rotating mixes', {timeout:30000},async t=>{
  const room={id:'room',players:new Set(),phase:'play',mode:'rift'};
  const seat=i=>String(i).padStart(10,'0');
  const sessions=new Map();
  for(let i=0;i<100;i++){
    const p={id:seat(i),i,owner:'fixture-'+i,ws:{readyState:1},room,
      x:i<80?0:101,y:0,z:0,yaw:0,team:0,seen:new Set(),current:new Set(),frames:0};
    room.players.add(p);sessions.set(p.owner,p);
  }
  let checks=0,sent=0,peak=0,received=0;
  let packed=0,legacy=0,packedBytes=0,legacyBytes=0;
  const errors=[];
  const social={communicate(a,b){checks++;return Math.abs(a.i-b.i)!==2;}};
  const relay=createVoice({sessions,social,send:(p,m)=>p.ticket=m.key});
  const http=createServer();
  http.on('upgrade',relay.upgrade);
  http.listen(0,'127.0.0.1');await once(http,'listening');
  const clients=[];
  let timer;
  t.after(()=>{clearInterval(timer);for(const socket of clients)socket.terminate();relay.dispose();http.close();});
  await Promise.all([...sessions.values()].map(async p=>{
    relay.ticket(p);
    const socket=new WebSocket('ws://127.0.0.1:'+http.address().port+'/voice');
    clients.push(socket);
    socket.on('error',e=>errors.push(e.message));
    await once(socket,'open');
    const ready=once(socket,'message');
    socket.send(p.ticket);assert.equal(String((await ready)[0]),'ready');
    if(p.i%2===0){
      const reply=once(socket,'message');
      socket.send(JSON.stringify({identify:true,room:room.id,rev:0,seats:[...room.players].filter(q=>q!==p).map(q=>q.id)}));
      const packet=String((await reply)[0]);
      assert.doesNotMatch(packet,/fixture-/);
      const {aliases}=JSON.parse(packet);
      assert.equal(aliases.length,p.i<2||p.i>=98?98:97);
      assert.ok(aliases.every(([id])=>id!==p.id&&Math.abs(Number(id)-p.i)!==2));
    }
    socket.on('message',(bytes,binary)=>{
      let m;
      if(binary){
        const [id,roomId,rev,seq,channel,volume]=JSON.parse(bytes.subarray(320).toString());
        if(roomId!==room.id||rev!==1||seq<=0||volume!==1000||!bytes.subarray(0,320).equals(tone))errors.push('Invalid packed voice');
        m={id,channel,audio:true};
        packed++;packedBytes+=bytes.length;
      }else m=JSON.parse(String(bytes));
      if(m.reset!==undefined){p.current.delete(m.reset);return;}
      if(!binary){legacy++;legacyBytes+=bytes.length;}
      if(binary!==(p.i%2===0))errors.push('Unexpected encoding');
      const j=Number(m.id);
      if(!m.audio||m.channel!=='shout'||Math.abs(p.i-j)<=2||Math.abs(p.i-j)===99||
        (p.i<80)!==(j<80))errors.push('Unauthorized '+m.id+' > '+p.i);
      p.seen.add(m.id);p.current.add(m.id);p.frames++;received++;
      peak=Math.max(peak,p.current.size);
    });
    socket.send(JSON.stringify({room:room.id,channel:'shout',scope:'team',wire:2,packed:p.i%2===0,rev:1,muted:[seat((p.i+1)%100)]}));
  }));
  const tone=Buffer.from(Array.from({length:320},(_,i)=>128+Math.round(Math.sin(i*.32)*80)));
  const started=performance.now(),slow=process.env.VOICE_LOAD_SLOW==='1';
  let rounds=0,warmAt;
  // Measure fixed traffic after every listener has actually received audio.
  // Do not wait on the fairness outcome. A non-rotating mix must still fail.
  await new Promise((resolve,reject)=>{
    timer=setInterval(()=>{
      if(performance.now()-started>24000)return reject(Error('Voice sample did not complete'));
      if(clients.some(s=>s.readyState!==1))return reject(Error('Voice client disconnected'));
      if(warmAt===undefined&&[...sessions.values()].every(p=>p.frames>=4)){
        warmAt=rounds;
        for(const p of sessions.values())p.seen.clear();
      }
      if(warmAt!==undefined&&rounds-warmAt>=70){clearInterval(timer);resolve();return;}
      for(const socket of clients){socket.send(tone);sent++;}
      rounds++;
    },slow?90:40);
  });
  await wait(250);
  assert.deepEqual(errors.slice(0,5),[]);
  const minimum=Math.min(...[...sessions.values()].map(p=>p.seen.size));
  t.diagnostic(JSON.stringify({clients:clients.length,warmAt,rounds,elapsedMs:Math.round(performance.now()-started),sent,received,peak,minimum,checks}));
  t.diagnostic(JSON.stringify({packed,legacy,packedMean:packedBytes/packed,legacyMean:legacyBytes/legacy}));
  assert.ok(packed>0&&legacy>0&&packedBytes/packed<.75*legacyBytes/legacy);
  assert.ok(minimum>=8,'mix must rotate across speakers');
  assert.equal(peak,4);
  assert.ok(received<=4*sent,'aggregate fanout exceeded the per-listener cap');
  assert.ok(checks<sent*22,'unexpected room-wide permission scans');
});
