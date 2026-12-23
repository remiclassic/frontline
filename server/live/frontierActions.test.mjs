import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {setTimeout as sleep} from 'node:timers/promises';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {WebSocket} from 'ws';
import {checkpoint,serve} from './regionLab.mjs';
import {height} from './regionSurvey.mjs';
import {remount,trailAct} from './frontierActions.mjs';
const point=(x,z)=>({x,z,y:height(x,z)});
test('kingfisher practice accepts one timed catch, ignores supplied species and rejects moved lines',()=>{
 const seat={id:'hawk',seq:0},peer={id:'finch',seq:0};
 const snap={seats:[seat,peer],epoch:3,stable:remount(),trailRevision:0};
 const pos=point(108,-48);
 const act=(verb,now,at=pos,p=seat,rev=snap.trailRevision)=>trailAct(p,at,snap,
   {verb,epoch:3,revision:rev,seq:p.seq+1,cm:500,species:'Crown sturgeon'},now,()=>0);
 assert.ok(!act('cast',0,point(0,27)));
 assert.ok(act('cast',0));assert.ok(act('cast',0,pos,peer));
 assert.ok(!act('reel',50));assert.ok(!act('reel',1900,point(109,-48)));
 assert.ok(act('reel',1900));assert.equal(snap.lastFish.cm,18);
 assert.ok(!act('reel',1910,pos,peer));assert.ok(!act('cast',1910,pos,peer));
 assert.ok(!act('cast',94000,pos,seat,1));
 assert.ok(act('cast',94000));assert.ok(!act('reel',100000));
});
test('three real sockets contend for the saddle, release on owner loss and recover a catch',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'tinstride-')),file=join(dir,'room'),path=file+'.frontier';
 const store=checkpoint(path),q=store.read();
 q.seats=['stag','doe','angler'].map((id,i)=>({id,ticket:'seat'+i,seq:0,next:0,last:i===2?point(108,-48):point(0,42)}));
 q.version++;assert.ok(store.commit(q.version-1,q.epoch,q));
 const host=serve(file,{port:0,frontier:true,vertical:false});
 t.after(async()=>{for(const ws of host.clients)ws.terminate();await new Promise(r=>host.close(r));rmSync(dir,{recursive:true,force:true});});
 await once(host,'listening');
 async function wait(f){for(let i=0;i<230;i++){if(f())return;await sleep(30);}assert.fail('Timed out');}
 async function connect(i){
   const ws=new WebSocket('ws://127.0.0.1:'+host.address().port,{origin:'http://127.0.0.1:35183'});
   const p={ws,act:(verb,seq,epoch=p.epoch)=>ws.send(JSON.stringify({t:'trail',epoch,verb,seq,revision:p.t.revision}))};
   ws.on('message',raw=>{const m=JSON.parse(raw);if(m.view)p.epoch=m.view.epoch;if(m.trail)p.t=m.trail;});
   await once(ws,'open');ws.send(JSON.stringify({t:'join',ticket:'seat'+i,hunt:true,frontier:true}));
   await wait(()=>p.t&&p.epoch);return p;
 }
 const a=await connect(0),b=await connect(1),f=await connect(2),epoch=a.epoch;
 f.act('repair',1);await sleep(160);assert.equal(a.t.stable.phase,'broken');
 a.act('repair',1);await wait(()=>a.t.revision===1&&b.t.revision===1);
 a.act('ride',2);b.act('ride',2);await wait(()=>a.t.revision===2&&b.t.revision===2);
 const owner=a.t.stable.owner,rider=owner==='stag'?a:b,other=rider===a?b:a;
 other.act('park',3);await sleep(160);assert.equal(f.t.stable.owner,owner);
 rider.ws.close();await wait(()=>other.t.stable.phase==='ready');
 if(owner==='stag'){
   await wait(()=>other.epoch>epoch);
   other.act('ride',4,epoch);await sleep(160);assert.equal(other.t.stable.phase,'ready');
 }
 const again=await connect(owner==='stag'?0:1);
 assert.equal(again.t.stable.phase,'ready');
 f.act('cast',2);await wait(()=>f.t.line==='bite');f.act('reel',3);
 await wait(()=>other.t.lastFish);assert.equal(other.t.lastFish.angler,'angler');
 f.act('reel',4);await sleep(150);assert.equal(f.t.revision,5);
 for(const p of [again,f,other])p.ws.close();
 await wait(()=>!host.clients.size);
 const resumed=checkpoint(path).read();
 assert.deepEqual(resumed.grants,[]);assert.deepEqual(resumed.lastFish,other.t.lastFish);
 assert.equal(resumed.stable.phase,'ready');assert.ok(resumed.restUntil>Date.now());
});

test('shared discoveries require the correct support, depth and three distinct timed strikes',()=>{
 const seat={id:'first',seq:0},peer={id:'second',seq:0};
 const snap={seats:[seat,peer],epoch:1,stable:remount(),trailRevision:0};
 const pos={mastery:true,mode:'walk',x:-4,y:15,z:94};
 const use=(verb,ms=1000,who=seat)=>trailAct(who,pos,snap,
   {verb,epoch:1,revision:snap.trailRevision,seq:who.seq+1},ms);
 assert.ok(!use('cairn'));pos.y=22.15;assert.ok(use('cairn'));assert.ok(!use('cairn',1100,peer));
 Object.assign(pos,{x:120.3,z:-164.35,y:1.15});assert.ok(!use('chime'));
 Object.assign(pos,{x:108.25,z:-94,y:-1.14,mode:'swim'});assert.ok(!use('arch'));
 pos.mode='dive';assert.ok(!use('arch'));pos.y=-3.5;assert.ok(use('arch'));
 Object.assign(pos,{x:120.3,z:-164.35,y:1.15,mode:'walk'});
 assert.ok(use('chime',2000));assert.ok(!use('chime',2100,peer));
 assert.ok(use('chime',11000,peer));assert.equal(snap.finds.notes,1);
 assert.ok(use('chime',12000));assert.ok(use('chime',13000,peer));
 assert.ok(snap.finds.chime);assert.ok(!use('chime',14000));
 assert.equal(snap.grants,undefined);
});

test('mastery room persists discoveries across handoff and rejects stale or fabricated movement',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'mastery-')),file=join(dir,'room'),path=file+'.mastery';
 const store=checkpoint(path),state=store.read();
 state.seats=['warden','observer'].map((id,i)=>({id,ticket:'runner'+i,seq:0,next:0,last:{x:-4,z:94,y:22.15}}));
 state.version++;assert.ok(store.commit(state.version-1,state.epoch,state));
 const host=serve(file,{port:0,mastery:true});
 t.after(async()=>{for(const ws of host.clients)ws.terminate();await new Promise(r=>host.close(r));rmSync(dir,{recursive:true,force:true});});
 await once(host,'listening');
 async function until(f){for(let i=0;i<100;i++){if(f())return;await sleep(25);}assert.fail('missing room snapshot');}
 async function connect(i){
   const ws=new WebSocket('ws://127.0.0.1:'+host.address().port,{origin:'http://127.0.0.1:35183'});
   const p={ws,send:m=>ws.send(JSON.stringify(m))};
   ws.on('message',data=>{
     const m=JSON.parse(data);
     if(m.view)p.epoch=m.view.epoch;
     if(m.rows)p.rows=m.rows;
     if(m.trail)p.trail=m.trail;
   });
   await once(ws,'open');p.send({t:'join',hunt:true,frontier:true,mastery:true,ticket:'runner'+i});
   await until(()=>p.trail&&p.epoch);return p;
 }
 const a=await connect(0),b=await connect(1),epoch=a.epoch;
 a.send({t:'appearance',cls:'medic'});
 a.send({t:'move',tx:108,tz:-94,mode:'dive',y:-4});
 a.send({t:'trail',verb:'cairn',seq:1,epoch,revision:0});
 await until(()=>b.trail.finds.cairn&&b.rows.find(r=>r[0]==='warden')?.[3]?.cls==='medic');
 assert.equal(b.rows.find(r=>r[0]==='warden')[3].y,22.15);
 a.ws.close();await until(()=>b.epoch>epoch);
 b.send({t:'trail',verb:'arch',seq:2,epoch,revision:1});
 const c=await connect(0);
 assert.ok(c.trail.finds.cairn);assert.equal(c.trail.revision,1);assert.equal(c.trail.finds.arch,undefined);
 assert.deepEqual(JSON.parse(readFileSync(path,'utf8')).grants,[]);
});
