import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {checkpoint,advance} from './regionLab.mjs';
test('gate movement integrates at server speed within surveyed region',()=>{
 const p={x:0,y:4,z:27};
 advance(p,NaN,1);assert.equal(p.z,27);
 advance(p,1000,-1000);assert.ok(Math.hypot(p.x,p.z-27)<=4.6/30+1e-9);
 for(let i=0;i<200;i++)advance(p,8,-8);
 assert.ok(Math.abs(p.x)<=145&&Math.abs(p.z)<=145);
});
test('checkpoint survives restart and fences stale versions',()=>{
 const dir=mkdtempSync(join(tmpdir(),'crown-')),file=join(dir,'room.json');
 try{
   const store=checkpoint(file),s=store.read();
   s.objects[0].revision++;s.version++;
   assert.ok(store.commit(s.version-1,s.epoch,s));
   assert.equal(store.commit(s.version-1,s.epoch,s),false);
   const next=checkpoint(file);
   assert.equal(next.read().objects[0].revision,1);
   assert.equal(next.read().epoch,s.epoch+1);
   assert.equal(next.commit(s.version,s.epoch,s),false);
 }finally{unlinkSync(file);rmdirSync(dir);}
});
import {environmentHost} from './environment.mjs';
import {catalog} from './regionSurvey.mjs';

test('the server follows the surveyed south road, rejecting unbounded and invalid commands',()=>{
 const p={x:0,y:4,z:27};
 for(let n=0;n<330;n++)advance(p,0,5000);
 assert.ok(p.z>77&&p.z<78&&p.y>14);
 assert.equal(catalog.size,22);
 const before={...p};advance(p,0,Infinity);assert.deepEqual(p,before);
});
test('regional milestones survive handoff without granting loot or duplicating steps',()=>{
 const dir=mkdtempSync(join(tmpdir(),'trail-')),file=join(dir,'room.json');
 try{
   const store=checkpoint(file),s=store.read();
   s.seats.push({id:'a',seq:0,next:0},{id:'b',seq:0,next:0});s.version++;
   assert.ok(store.commit(s.version-1,s.epoch,s));
   let at=catalog.get('gate'),tick=0;
   const bind=()=>environmentHost({registry:catalog,policy:'exploration',store,epoch:store.read().epoch,position:()=>at,tick:()=>tick+=30});
   const a=bind();
   const act=(who,id,verb,revision=0,h=a)=>h.change(who,{id,verb,revision,epoch:store.read().epoch,seq:tick+1});
   assert.equal(act('a','site0','harvest'),false);
   at=catalog.get('site1');assert.equal(act('a','site1','cook'),false);
   at=catalog.get('site0');assert.ok(act('a','site0','harvest'));assert.equal(act('b','site0','harvest'),false);
   assert.equal(act('b','site0','harvest',1),false);
   at=catalog.get('site1');assert.ok(act('b','site1','cook'));
   at=catalog.get('site3');assert.equal(act('a','site3','repair'),false);
   at=catalog.get('site2');assert.ok(act('a','site2','salvage'));
   at=catalog.get('site3');assert.ok(act('b','site3','repair'));
   store.migrate();assert.equal(act('a','site3','repair',1),false);
   const b=bind();assert.ok(act('a','site3','repair',1,b));assert.ok(act('b','site3','repair',2,b));
   assert.equal(act('a','site3','repair',3,b),false);
   const restored=checkpoint(file).read();
   assert.equal(restored.objects.find(o=>o.id==='site3').stage,3);
   assert.deepEqual(restored.grants,[]);
 }finally{unlinkSync(file);rmdirSync(dir);}
});
test('browser-hosted practice exposes no Warcamp economy or parallel regional room',async()=>{
 const {practiceLimit}=await import('./peers.mjs');
 for(const action of ['environment','exploration','camp','duel','wild','front:conquest','story']){
   assert.equal(practiceLimit('warcamp',action),0);
 }
});
test('Academy stone is exclusive, resolves from server samples and survives restart',()=>{
 const dir=mkdtempSync(join(tmpdir(),'throw-')),file=join(dir,'room.json');
 try{
   const store=checkpoint(file),s=store.read();
   s.seats.push({id:'a',seq:0,next:0},{id:'b',seq:0,next:0});s.version++;
   assert.ok(store.commit(s.version-1,s.epoch,s));
   let at=catalog.get('stone'),time=0;
   const host=environmentHost({registry:catalog,policy:'exploration',store,epoch:s.epoch,position:()=>at,tick:()=>time});
   const act=(id,verb,r,pitch=0)=>host.change(id,{id:'stone',verb,revision:r,epoch:s.epoch,seq:time+1,pitch,yaw:0,x:0,z:0});
   assert.equal(act('a','take',0),true);
   time+=7;
   assert.equal(act('b','take',1),false);
   assert.equal(act('b','throw',1),false);
   assert.equal(act('a','throw',1,Infinity),false);
   at=catalog.get('gate');assert.equal(act('a','throw',1),false);
   at=catalog.get('stone');assert.equal(act('a','throw',1),true);
   const stone=host.view().objects.find(o=>o.id==='stone');
   assert.ok(stone.path.length>3&&stone.z< -51&&stone.x===at.x);
   at=stone;
   assert.equal(act('b','take',2),false);
   time=stone.landAt+1;
   assert.equal(act('b','take',2),true);
   const reload=checkpoint(file).read().objects.find(o=>o.id==='stone');
   assert.equal(reload.z,stone.z);assert.equal(reload.owner,'b');
 }finally{unlinkSync(file);rmdirSync(dir);}
});

import {accessible} from './regionSurvey.mjs';
test('south road interactions are reachable from the walk and close through terrain is denied',()=>{
 const p={x:0,y:4,z:27};
 for(const i of [0,1,2,3,4]){
   const site=catalog.get('site'+i);
   for(let step=0;step<200&&Math.abs(p.z-site.z)>.05;step++)advance(p,0,site.z-p.z);
   assert.ok(Math.abs(p.z-site.z)<=.05);
   assert.equal(accessible(p,site),true);
   assert.equal(accessible({...p,y:p.y-4},site),false);
 }
});
test('concurrent checkpoint writers fence stale epochs and never publish failed commits',()=>{
 const dir=mkdtempSync(join(tmpdir(),'warcamp-')),file=join(dir,'room.json');
 try{
   const first=checkpoint(file),old=first.read();
   const second=checkpoint(file),latest=second.read();
   old.version++;old.objects[0].revision=8;
   assert.equal(first.commit(old.version-1,old.epoch,old),false);
   assert.throws(()=>first.migrate(),/Superseded/);
   latest.version++;latest.objects[0].revision=1;
   assert.equal(second.commit(latest.version-1,latest.epoch,latest),true);
   latest.objects[0].revision=99;
   assert.equal(second.read().objects[0].revision,1);
   assert.equal(checkpoint(file).read().objects[0].revision,1);
 }finally{unlinkSync(file);rmdirSync(dir);}
});
test('one harvested patch cannot fund several meals and replay attempts leave state unchanged',()=>{
 const dir=mkdtempSync(join(tmpdir(),'warcamp-')),file=join(dir,'room.json');
 try{
   const store=checkpoint(file),initial=store.read();
   initial.version++;
   initial.seats.push({id:'a',seq:0,next:0});
   assert.ok(store.commit(initial.version-1,initial.epoch,initial));
   let pose=catalog.get('site0'),time=0;
   const host=environmentHost({policy:'exploration',registry:catalog,store,epoch:initial.epoch,tick:()=>time+=10,position:()=>pose});
   const act=(id,verb,seq)=>{
     pose=catalog.get(id);
     return host.change('a',{id,verb,seq,epoch:initial.epoch,revision:0});
   };
   assert.ok(act('site0','harvest',1));
   assert.ok(act('site1','cook',2));
   const before=store.read();
   assert.equal(act('site7','cook',3),false);
   assert.equal(act('site1','cook',2),false);
   assert.deepEqual(before,store.read());
   assert.ok(act('site6','harvest',3));
   assert.ok(act('site7','cook',4));
   assert.deepEqual(store.read().grants,[]);
 }finally{unlinkSync(file);rmdirSync(dir);}
});
