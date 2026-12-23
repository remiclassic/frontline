import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createModeration} from './moderation.mjs';
import {createSocial} from './social.mjs';
import {route} from './voice.mjs';

function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),'frontline-reports-'));
  const file=join(dir,'cases.sqlite'),key=randomBytes(32).toString('hex');
  const sessions=new Map(),room={id:'camp',phase:'camp',players:new Set()};
  const seat=id=>{
    const p={id,owner:'private-'+id,room,captain:{name:'Captain '+id},signals:true,socialClient:true,team:0,
      x:0,z:0,yaw:0,ws:{readyState:1,close(code){this.code=code;this.readyState=3}}};
    room.players.add(p);sessions.set(p.owner,p);return p;
  };
  const a=seat('a'),b=seat('b');
  let time=1e6;
  const send=(p,m)=>p[m.t]=m,now=()=>time;
  const mods=[];
  const make=()=>{const m=createModeration({file,key,now});mods.push(m);return m};
  const moderation=createModeration({file,key,sessions,send,now});mods.push(moderation);
  const social=createSocial({sessions,send,moderation,capacity:8,now});
  t.after(()=>{social.dispose();mods.forEach(m=>m.dispose());rmSync(dir,{recursive:true,force:true})});
  return {a,b,file,social,moderation,make,advance:ms=>time+=ms};
}
test('report author and subject derive from live seats, never names, supplied IDs or private content',async t=>{
  const {a,b,file,social,moderation,make}=fixture(t);
  const m={action:'report',reason:'spam',subject:'fake-subject',author:'fake-author',target:b.id,audio:'secret audio'};
  await social.command(a,{...m,target:'unknown'});assert.equal(moderation.list().length,0);
  await social.command(a,m);
  const admin=make(),cases=admin.list();
  assert.equal(cases.length,1);assert.equal(cases[0].reason,'spam');
  assert.notEqual(cases[0].subject,cases[0].reporter);
  assert.doesNotMatch(readFileSync(file).toString(),/private-|Captain|secret audio|fake-/);
  assert.throws(()=>admin.report(a.owner,b.owner,'spam'),/cooldown/);
  assert.throws(()=>createModeration({file,key:'z'.repeat(32)}),/key mismatch/);
  admin.resolve(cases[0].id,'dismiss');assert.equal(admin.list().length,0);
  assert.throws(()=>admin.resolve(cases[0].id,'suspend',10));
});
test('active silence stops voice and calls, preserves safety controls and expires',async t=>{
  const {a,b,social,moderation,make,advance}=fixture(t);
  const prefs={room:'camp',channel:'local',scope:'team',muted:[]};
  assert.ok(route(b,a,prefs,prefs,social));
  const admin=make(),id=moderation.report(a.owner,b.owner,'harassment');
  assert.throws(()=>admin.resolve(id,'silence',0));assert.throws(()=>admin.resolve(id,'silence',43201));
  admin.resolve(id,'silence',1);
  moderation.refresh();assert.equal(route(b,a,prefs,prefs,social),undefined);
  social.signal(b,{room:'camp',kind:'medic',scope:'team'});
  assert.ok(!a.social?.call);
  await social.command(b,{action:'request',target:a.id});
  assert.match(b.error.message,/restricted/);
  assert.equal(make().silenced(b.owner),true);
  advance(60001);
  assert.ok(route(b,a,prefs,prefs,social));
  await social.command(b,{action:'block',target:a.id});assert.ok(!social.communicate(b,a));
});
test('suspension closes active socket, survives new review sessions and can be restored once',t=>{
  const {a,b,moderation,make}=fixture(t);
  const admin=make(),id=moderation.report(a.owner,b.owner,'cheating');
  admin.resolve(id,'suspend',30);moderation.refresh();
  assert.equal(a.ws.readyState,1);assert.equal(b.ws.code,4004);
  assert.ok(make().suspended(b.owner));
  admin.resolve(id,'restore');moderation.refresh();
  assert.ok(!moderation.suspended(b.owner));assert.throws(()=>admin.resolve(id,'restore'));
  assert.equal(admin.list(true)[0].decision,'suspend');
  assert.ok(admin.list(true)[0].restored);
});
