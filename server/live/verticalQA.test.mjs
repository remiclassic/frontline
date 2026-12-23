import test from 'node:test';
import assert from 'node:assert/strict';
import {runner,stepRunner,steer,pose,checkpointRunner} from './verticalQA.mjs';
const command=(p,tx,tz,action='stride',yaw=Math.PI)=>({t:'move',tx,tz,action,yaw,pitch:0,ready:true,seq:p.sequence+1});
function move(p,tx,tz,n,action,yaw){
 for(let i=0;i<n;i++){
   if(i%3===0)assert.ok(steer(p,command(p,tx,tz,action,yaw)));
   stepRunner(p);
 }
}
function base(){
 const p=runner();
 move(p,0,85,420);
 move(p,-4,85,30);
 move(p,-4,89.46,32);
 assert.ok(Math.abs(p.z-89.46)<.01);
 return p;
}
function climb(){
 const p=base();
 move(p,-4,90.26,26,'pull');
 assert.equal(p.y,16.39);
 move(p,-4,91.66,16);
 move(p,-4,91.64,66,'rise');
 assert.equal(p.mode,'hang');
 assert.equal(p.handY,22.15);
 return p;
}
test('only bounded steering is accepted, and command floods cannot advance time',()=>{
 const p=runner(),m=command(p,0,103,'pull');
 for(const patch of [{y:72},{stamina:1},{handY:8},{mode:'glide'},{pitch:NaN},{yaw:4},{tx:Infinity},{action:'fly'},{ready:1},{seq:0}])
   assert.equal(steer(p,{...m,...patch}),false);
 for(let i=0;i<30;i++)assert.ok(steer(p,command(p,0,103,'pull')));
 assert.equal(steer(p,m),false);
 assert.equal(p.z,27);
 stepRunner(p);assert.ok(p.z-27<=4.6/30+.0001);
 assert.equal(p.mode,'walk');
 move(p,0,50,3,'wing');assert.equal(p.mode,'walk');
});
test('course rejects back-facing grabs, collision bypass and depleted climbers',()=>{
 const p=base();
 move(p,-4,98,20,'rise',0);
 assert.equal(p.mode,'walk');assert.ok(p.z<89.47);
 p.stamina=.01;p.delay=33;
 move(p,-4,98,10,'pull');
 assert.equal(p.mode,'walk');
});
test('two continuous ascents, supported launch, descending deployment and safe landing',()=>{
 const p=climb();
 move(p,-4,92.46,26,'pull');
 assert.equal(p.mode,'walk');assert.equal(p.y,22.15);
 assert.ok(p.stamina<.65);
 move(p,-4,88,12,'jump',0);
 move(p,-4,69,15,'wing',0);
 assert.equal(p.mode,'glide');assert.ok(p.y>20&&p.y<24);
 assert.ok(pose(p).progress>0);
 // Steering back towards the wall with northward yaw cannot reverse the wing.
 const before=p.z;
 move(p,-4,95,6,'wing',0);
 assert.ok(p.z<before);
 move(p,-4,69,40,'wing',0);
 move(p,-4,69,90,'stride',0);
 assert.equal(p.mode,'walk');assert.ok(Math.abs(p.z-69)<1e-6);
});
test('grip times out, and reconnect uses last safe support with retained fatigue',()=>{
 const p=climb(),s=runner(checkpointRunner(p));
 assert.equal(s.mode,'walk');assert.equal(s.y,16.39);
 assert.equal(s.stamina,p.stamina);assert.equal(s.sequence,0);
 for(let i=0;i<50;i++)stepRunner(p);
 assert.equal(p.mode,'walk');assert.equal(p.y,16.39);
});

import {serve} from './regionLab.mjs';
import {WebSocket} from 'ws';
import {once} from 'node:events';
import {mkdtempSync,readFileSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('isolated dedicated course fences room modes, late join, migration and reconnect', {timeout:8000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'vertical-')),path=join(dir,'course');
 const wss=serve(path,{vertical:true,port:0}),clients=[];
 await once(wss,'listening');
 async function joinSeat(vertical,ticket){
   const ws=new WebSocket('ws://127.0.0.1:'+wss.address().port,{origin:'http://127.0.0.1:35183'});
   clients.push(ws);
   const seat={ws,rows:[],epoch:0};
   ws.on('message',buf=>{
     const msg=JSON.parse(buf);
     if(msg.ticket){seat.id=msg.id;seat.ticket=msg.ticket;}
     if(msg.rows)seat.rows=msg.rows;
     if(msg.view)seat.epoch=msg.view.epoch;
   });
   await once(ws,'open');
   ws.send(JSON.stringify({t:'join',ticket,vertical}));
   if(!vertical){await once(ws,'close');assert.equal(seat.id,undefined);return;}
   await until(()=>seat.ticket&&seat.rows.length);
   return seat;
 }
 async function until(check){
   for(let i=0;i<100;i++){
     if(check())return;
     await new Promise(resolve=>setTimeout(resolve,20));
   }
   assert.fail('expected a fresh host row');
 }
 try{
   await joinSeat(false);
   const a=await joinSeat(true);
   a.ws.send(JSON.stringify({t:'input',environment:{id:'gate',verb:'ring',epoch:a.epoch,seq:1,revision:0}}));
   a.ws.send(JSON.stringify({...command(runner(),0,60),y:60,mode:'glide'}));
   a.ws.send(JSON.stringify(command(runner(),0,28)));
   await until(()=>a.rows[0][2]===28);
   const b=await joinSeat(true),epoch=b.epoch;
   const remote=b.rows.find(([id])=>id===a.id);
   assert.equal(remote[2],28);assert.equal(remote[3].mode,'walk');
   assert.equal(remote[3].y,4);
   a.ws.close();
   await until(()=>b.epoch>epoch&&b.rows.length===1);
   const c=await joinSeat(true,a.ticket);
   assert.equal(c.id,a.id);
   assert.equal(c.rows.find(([id])=>id===a.id)[2],28);
   const db=JSON.parse(readFileSync(path+'.vertical','utf8'));
   assert.equal(db.objects.find(q=>q.id==='gate').revision,0);
   assert.equal(db.grants.length,0);
 }finally{
   for(const ws of clients)ws.terminate();
   await new Promise(resolve=>wss.close(resolve));
   unlinkSync(path+'.vertical');rmdirSync(dir);
 }
});

test('mastery host controls breath, recovery, movement budget and thermal lift',()=>{
 const p=runner({x:108,z:-94},true);
 // A swimmer enters from dry ground. Never create a dry checkpoint in deep water.
 p.safe={x:0,z:27};p.mode='swim';p.y=-1.14;
 const intent=()=>({...command(p,108,-94,'dive',0),sprint:false});
 assert.equal(steer(p,{...intent(),y:-200}),false);
 assert.equal(steer(p,{...intent(),breath:1}),false);
 for(let i=0;i<90;i++){if(i%3===0)assert.ok(steer(p,intent()));stepRunner(p);}
 assert.equal(pose(p).mode,'dive');assert.ok(p.y< -3.1&&p.y>=-3.81);
 assert.equal(checkpointRunner(p).z,27);
 for(let i=0;i<800;i++){if(i%3===0)assert.ok(steer(p,intent()));stepRunner(p);}
 assert.equal(p.mode,'swim');assert.equal(p.y,-1.14);
 const g=runner({x:-4,z:82},true);
 g.mode='fall';g.y=22;g.vy=-1;
 for(let i=0;i<8;i++){
   assert.ok(steer(g,{...command(g,-4,76,'wing',0),sprint:false}));stepRunner(g);
 }
 assert.equal(g.mode,'glide');assert.ok(g.y>22&&pose(g).lift>3);
 const w=runner(undefined,true);
 for(let i=0;i<30;i++)assert.ok(steer(w,{...command(w,0,100,'slide'),sprint:true}));
 stepRunner(w);assert.equal(w.mode,'walk');assert.ok(w.z-27<=7.7/30+.001);
});
