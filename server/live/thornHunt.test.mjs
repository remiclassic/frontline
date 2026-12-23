import test from 'node:test';
import assert from 'node:assert/strict';
import {WebSocket} from 'ws';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {setTimeout as sleep} from 'node:timers/promises';
import {newHunt,actHunt,stepHunt,den,bivouac,report,trailhead} from '../../src/living/ThornHunt.ts';
import {validBook,blankBook} from '../../src/living/FieldBook.ts';
import {serve,checkpoint,advance} from './regionLab.mjs';
import {height} from './regionSurvey.mjs';

test('western expedition is reachable from Crown Gate and never follows into the social hub',()=>{
 const s=newHunt(),p={...report,id:'solo',y:4};
 assert.equal(actHunt(s,p,'tracks',0),false);
 const walk=(x,z)=>{
   for(let i=0;i<900;i++)advance(p,x-p.x,z-p.z);
   assert.ok(Math.hypot(x-p.x,z-p.z)<.2);
 };
 walk(0,75.6);walk(-81,75.6);walk(trailhead.x,trailhead.z);
 assert.ok(actHunt(s,p,'tracks',0));
 walk(bivouac.x,bivouac.z);assert.ok(actHunt(s,p,'pitch',0));
 walk(-115,79);
 assert.equal(actHunt(s,p,'blade',Math.PI/2),false);
 assert.equal(actHunt(s,p,'rifle',0),false);
 const modes=new Set();
 for(let i=0;i<300;i++){
   stepHunt(s,[p],.1);
   modes.add(s.mode);assert.ok(s.x<=-120&&s.x>=-131);
 }
 for(const mode of ['pursue','windup','attack','recover','retreat','rest'])assert.ok(modes.has(mode),mode);
 assert.equal(s.seats.solo.hurt,3);
 assert.equal(actHunt(s,p,'rifle',Math.PI/2),false);
 assert.ok(actHunt(s,{...bivouac,id:'solo'},'rest',0));
 for(let i=0;i<100;i++)stepHunt(s,[{...report,id:'solo'}],.1);
 assert.equal(s.mode,'rest');
 assert.equal(s.x,den.x);
});

test('a shared takedown permits one report, no invalid solo receipt',()=>{
 const s=newHunt(2);
 const members=['a','b'].map((id,i)=>({id,x:-115,z:79+i}));
 for(let i=0;i<180&&s.stage===2;i++){
   stepHunt(s,members,.1);
   for(const p of members)if(actHunt(s,p,'rifle',Math.PI/2))assert.equal(actHunt(s,p,'rifle',Math.PI/2),false);
 }
 assert.equal(s.stage,3);assert.equal(s.hp,0);
 assert.equal(actHunt(s,members[0],'report',0),false);
 assert.ok(actHunt(s,{id:'a',...report},'report',0));
 assert.equal(actHunt(s,{id:'b',...report},'report',0),false);
 assert.ok(validBook(blankBook()));
 assert.equal(validBook({...blankBook(),frontierHunt:4}),false);
 assert.ok(validBook({...blankBook(),frontierHunt:4,found:[26]}));
 assert.equal(validBook({...blankBook(),frontierHunt:8,found:[26]}),false);
});

test('two room sockets share camp, fence migration and recover on restart without grants',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'ridge-')),file=join(dir,'room'),path=file+'.hunt';
 const store=checkpoint(path),state=store.read();
 // Seed test-only stationary seats, then use the public websocket protocol.
 state.seats=['a','b'].map((id,i)=>({id,ticket:'fixture'+i,seq:0,next:0,
   last:{...(i?bivouac:trailhead),y:height(...(i?[-103,79]:[-90,78]))}}));
 state.version++;assert.ok(store.commit(state.version-1,state.epoch,state));
 const wss=serve(file,{port:0,vertical:false,hunt:true});
 t.after(async()=>{
   for(const ws of wss.clients)ws.terminate();
   await new Promise(r=>wss.close(r));
   rmSync(dir,{recursive:true,force:true});
 });
 await once(wss,'listening');
 const until=async f=>{for(let i=0;i<90;i++){if(f())return;await sleep(30);}assert.fail('No update');};
 async function seat(i){
   const ws=new WebSocket('ws://127.0.0.1:'+wss.address().port,{origin:'http://127.0.0.1:35183'});
   const p={ws,send:m=>ws.send(JSON.stringify(m))};
   ws.on('message',raw=>{
     const m=JSON.parse(raw);
     if(m.rows)p.rows=m.rows;
     if(m.view)p.epoch=m.view.epoch;
     if(m.expedition)p.s=m.expedition;
   });
   await once(ws,'open');p.send({t:'join',ticket:'fixture'+i,hunt:true});
   await until(()=>p.epoch&&p.s);return p;
 }
 const a=await seat(0),b=await seat(1),epoch=a.epoch;
 b.send({t:'move',tx:bivouac.x,tz:bivouac.z,yaw:1.5,pitch:-.25,verb:'rifle',seq:500});
 await until(()=>a.rows?.find(r=>r[0]==='b')?.[3]?.yaw===1.5);
 assert.deepEqual(a.rows.find(r=>r[0]==='b')[3],{yaw:1.5,pitch:-.25});
 b.send({t:'hunt',seq:1,stage:0,verb:'tracks',epoch,x:-90,z:78});
 await sleep(130);assert.equal(b.s.stage,0);
 a.send({t:'hunt',seq:1,stage:0,verb:'tracks',epoch});
 await until(()=>b.s.stage===1);
 a.ws.close();await until(()=>b.epoch>epoch);
 b.send({t:'hunt',seq:2,stage:1,verb:'pitch',epoch});
 await sleep(130);assert.equal(b.s.stage,1);
 b.send({t:'hunt',seq:2,stage:1,verb:'pitch',epoch:b.epoch});
 await until(()=>b.s.stage===2);
 const rejoin=await seat(0);assert.equal(rejoin.s.stage,2);
 b.send({t:'hunt',seq:3,stage:2,verb:'rifle',epoch:b.epoch,yaw:Math.PI/2});
 await sleep(160);assert.equal(b.s.hp,180);
 assert.equal(rejoin.rows.find(r=>r[0]==='b')[3].verb,undefined);
 b.ws.close();rejoin.ws.close();
 await until(()=>!wss.clients.size);
 const disk=JSON.parse(readFileSync(path,'utf8'));assert.deepEqual(disk.grants,[]);
 assert.equal(checkpoint(path).read().expedition.stage,2);
});

test('melee is directional and rate limited, an exposed flank outdamages the crown',()=>{
 const s=newHunt(2),p={x:-122.25,z:79,id:'east'},back={x:-128,z:79,id:'west'};
 stepHunt(s,[p,back],.1);
 assert.equal(s.mode,'pursue');
 assert.equal(actHunt(s,p,'blade',-Math.PI/2),false);
 assert.equal(actHunt(s,p,'blade',Infinity),false);
 assert.equal(actHunt(s,p,'rifle',Math.PI/2),false);
 assert.ok(actHunt(s,p,'blade',Math.PI/2));
 const after=s.hp;
 assert.equal(s.plate,1);
 assert.equal(actHunt(s,p,'blade',Math.PI/2),false);
 assert.ok(actHunt(s,back,'blade',-Math.PI/2));
 assert.ok(after-s.hp>180-after);
 assert.equal(s.plate,1);
 for(let n=0;n<8;n++)stepHunt(s,[p],.1);
 assert.ok(actHunt(s,p,'blade',Math.PI/2));
 assert.equal(s.mode,'stagger');
 assert.equal(s.plate,0);
});
