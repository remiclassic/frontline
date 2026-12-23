import test from 'node:test';
import assert from 'node:assert/strict';
import {createSocial} from './social.mjs';

function fixture(t,store,partyStore){
  let clock=0;
  const sessions=new Map();
  const room=id=>({id,code:id==='camp'?'':id,phase:'camp',players:new Set(),get online(){return [...this.players].filter(q=>q.ws);}});
  const rooms=new Set();
  const move=(p,r)=>{p.room?.players.delete(p);if(!p.room?.players.size)rooms.delete(p.room);rooms.add(r);r.players.add(p);p.room=r;};
  const camp=room('camp');
  function captain(id){
    const p={owner:'account-'+id,id,captain:{name:'Shared name'},ws:{},socialClient:true};
    sessions.set(p.owner,p);move(p,camp);return p;
  }
  const a=captain('a'),b=captain('b'),c=captain('c');
  const reports=[];
  const social=createSocial({sessions,send:(p,m)=>{p[m.t]=m;},move,capacity:2,now:()=>clock,store,report:m=>reports.push(m),
    rooms,partyStore,newParty:()=>room('fresh-code'),roster:r=>{r.advertised=r.online[0];}});
  t.after(social.dispose);
  const act=async(p,action,q)=>{await social.command(p,{action,target:q?.id});await Promise.resolve();};
  const friend=async()=>{await act(a,'request',b);await act(b,'accept',a);};
  const row=(p,q)=>p.social.rows.find(r=>r.id===q.id);
  const connect=async()=>{await Promise.all([a,b,c].map(p=>social.load(p.owner)));await Promise.resolve();};
  return {a,b,c,move,room,social,act,row,friend,connect,reports,tick:n=>clock+=n};
}
test('calls reject spoofed content, stale rooms, spam and blocked recipients',async t=>{
  const {a,b,c,social,act,tick}=fixture(t);
  a.signals=b.signals=true;
  const call={room:'camp',scope:'team',kind:'medic',name:'spoof',text:'untrusted'};
  social.signal(a,{...call,kind:'custom'});social.signal(a,{...call,room:'old'});
  social.signal(a,{...call,scope:'party'});assert.equal(b.social,undefined);
  social.signal(a,call);
  assert.deepEqual(b.social.call,{room:'camp',scope:'team',kind:'medic',id:a.id,name:a.captain.name});
  assert.equal(c.social,undefined);
  social.signal(a,{...call,kind:'retreat'});assert.equal(b.social.call.kind,'medic');
  tick(2000);await act(b,'block',a);social.signal(a,call);
  assert.equal(b.social.call,undefined);
});
test('only living allies in authorized squads can receive tactical calls',t=>{
  const {a,b,c,social,tick}=fixture(t);
  a.signals=b.signals=c.signals=true;
  const row=(p,team,squad)=>[p.id,0,0,0,team,0,0,0,0,'','alive',50,0,'leader',0,'kit',squad];
  const rows=[row(a,0,1),row(b,0,0),row(c,1,1)];
  Object.assign(a.room,{phase:'play',mode:'versus',code:'secret',field:{players:rows}});
  const call={room:'camp',scope:'squad',kind:'ammo'};
  social.signal(a,call);assert.equal(b.social,undefined);assert.equal(c.social,undefined);
  tick(2000);rows[1][16]=1;social.signal(a,call);assert.equal(b.social.call.kind,'ammo');
  tick(2000);social.signal(a,{...call,scope:'party'});assert.equal(c.social,undefined);
  tick(2000);rows[0][10]='dead';social.signal(a,{...call,kind:'medic'});assert.equal(b.social.call.kind,'ammo');
});
test('only current peers may be reported, with fixed reasons, pseudonyms and cooldowns',async t=>{
  const {a,b,c,social,reports,move,room,tick}=fixture(t);
  a.signals=true;
  const send=(q,reason='spam')=>social.command(a,{action:'report',target:q.id,reason,text:'secret'});
  move(c,room('other'));
  await send(c);await send(a);await send(b,'invalid');assert.equal(reports.length,0);
  await send(b);await send(b);assert.equal(reports.length,1);
  assert.doesNotMatch(JSON.stringify(reports),/secret|account-|Shared name/);
  assert.equal(reports[0].reason,'spam');assert.deepEqual(a.social.reports,[b.id]);
  move(c,a.room);await send(c);assert.equal(reports.length,1);
  tick(60000);await send(c);assert.equal(reports.length,2);
});
function savedParties(){
  const byOwner=new Map(),leaders=new Map();
  return async(owner,action,id,leader)=>{
    if(action==='save'){byOwner.set(owner,id);if(!leaders.has(id))leaders.set(id,leader);}
    if(action==='transfer')leaders.set(id,leader);
    if(action==='forget')byOwner.delete(owner);
    const party=byOwner.get(owner);
    return {party,leader:leaders.get(party)};
  };
}
test('only a private leader transfers authority, and saved members regroup with that leader after restart',async t=>{
  const db=savedParties();
  const first=fixture(t,null,db);
  const {a,b,c,move,room,act}=first;
  await first.connect();
  const r=room('old-code');move(a,r);move(b,r);
  await act(a,'saveParty');await act(b,'saveParty');
  assert.equal(a.social.party.here,true);
  assert.doesNotMatch(JSON.stringify(a.social),new RegExp(r.savedParty));
  await act(b,'transfer',a);await act(a,'transfer',c);assert.equal(r.online[0],a);
  await act(a,'transfer',b);
  assert.equal(r.online[0],b);assert.equal(r.advertised,b);
  const second=fixture(t,null,db);
  await second.connect();
  await second.act(second.a,'restoreParty');await second.act(second.b,'restoreParty');
  const restored=second.a.room;
  assert.equal(restored,second.b.room);assert.notEqual(restored.code,r.code);
  assert.equal(restored.online[0],second.b);
  await second.act(second.c,'restoreParty');assert.notEqual(second.c.room,restored);
  await second.act(second.a,'forgetParty');assert.equal(second.a.social.party.saved,false);
  const third=fixture(t,null,db);await third.connect();
  assert.equal(third.a.social.party.saved,false);assert.equal(third.b.social.party.saved,true);
});
test('saved membership cannot bypass blocks, capacity or active battles',async t=>{
  const {a,b,c,move,room,act,connect}=fixture(t,null,savedParties());
  await connect();
  const r=room('private');move(a,r);move(b,r);
  await act(a,'saveParty');await act(b,'saveParty');
  move(b,c.room);r.phase='play';await act(b,'restoreParty');assert.notEqual(b.room,r);
  r.phase='camp';move(c,r);await act(b,'restoreParty');assert.notEqual(b.room,r);
  move(c,b.room);await act(a,'block',b);await act(b,'restoreParty');assert.notEqual(b.room,r);
  await act(a,'unblock',b);await act(b,'restoreParty');assert.equal(b.room,r);
});
test('official retries restore only the exact prior saved party after lost seats',async t=>{
  const db=savedParties(),first=fixture(t,null,db);
  await first.connect();
  first.a.source='captain-a';
  const r=first.room('old-code');r.id='opaque-room';first.move(first.a,r);first.move(first.b,r);
  await first.act(first.a,'saveParty');await first.act(first.b,'saveParty');
  const aHint=first.a.social.party.resume,bHint=first.b.social.party.resume;
  assert.ok(aHint&&bHint&&aHint!==bHint);
  assert.doesNotMatch(JSON.stringify(first.a.social),new RegExp(r.savedParty+'|old-code|account-a'));
  const {a,b,c,social,act,connect}=fixture(t,null,db);await connect();
  const home=a.room;
  assert.equal(a.social.party.resume,undefined);
  await social.restoreAfterLoss(a,undefined);await social.restoreAfterLoss(a,aHint);
  assert.equal(a.room,home,'a different Captain on the same account cannot reuse the hint');
  a.source='captain-a';
  await social.restoreAfterLoss(b,aHint);await social.restoreAfterLoss(c,bHint);
  assert.equal(b.room,home);assert.equal(c.room,home);
  await social.restoreAfterLoss(b,bHint);await social.restoreAfterLoss(a,aHint);
  assert.equal(a.room,b.room);assert.notEqual(a.room,home);
  assert.equal(a.room.online[0],a);assert.equal(a.social.party.here,true);
  assert.notEqual(a.room.code,r.code);
  await act(a,'forgetParty');assert.equal(a.social.party.resume,undefined);
});
test('new store reads prevent a stale reconnect from following changed or revoked membership',async t=>{
  const db=savedParties();
  const {a,b,c,room,move,act,social,connect}=fixture(t,null,db);await connect();
  move(a,room('private'));move(b,a.room);await act(a,'saveParty');await act(b,'saveParty');
  const hint=a.social.party.resume;
  move(a,c.room);await db(a.owner,'save','a-new-party',a.owner);
  await social.restoreAfterLoss(a,hint);
  assert.equal(a.room,c.room);assert.ok(!a.room.code);
  const bHint=b.social.party.resume;
  move(b,c.room);await db(b.owner,'forget');
  await social.restoreAfterLoss(b,bHint);assert.equal(b.room,c.room);
  assert.equal(b.social.party.saved,false);
});
test('retry cannot steal a reserved seat, cross a block, bypass capacity or interrupt a different choice',async t=>{
  const db=savedParties();let wait;
  const {a,b,c,room,move,act,social,connect}=fixture(t,null,async(...args)=>{
    if(wait&&args[1]==='load')await wait.promise;
    return db(...args);
  });await connect();
  const r=room('private');move(a,r);move(b,r);
  await act(a,'saveParty');await act(b,'saveParty');
  const hint=b.social.party.resume,home=c.room;
  move(b,home);r.phase='play';await social.restoreAfterLoss(b,hint);assert.equal(b.room,home);
  r.phase='camp';move(c,r);await social.restoreAfterLoss(b,hint);assert.equal(b.room,home);
  move(c,home);await act(a,'block',b);await social.restoreAfterLoss(b,hint);assert.equal(b.room,home);
  await act(a,'unblock',b);
  wait=Promise.withResolvers();
  const pending=social.restoreAfterLoss(b,hint);
  const other=room('chosen');move(b,other);wait.resolve();await pending;
  assert.equal(b.room,other);await social.restoreAfterLoss(b,hint);assert.equal(b.room,other);
});
test('contacts follow account identity across fresh servers and restore private party exclusions',async t=>{
  const data=new Map();
  const store=async(id,action,peer)=>{
    if(!data.has(id))data.set(id,{friends:[],blocked:[]});
    const me=data.get(id);
    if(action==='accept'){me.friends.push(peer);data.get(peer).friends.push(id);}
    if(action==='block')me.blocked.push(peer);
    return me;
  };
  const first=fixture(t,store);await first.connect();
  await first.friend();await first.act(first.c,'block',first.a);
  const second=fixture(t,store);
  second.b.id='new-seat';second.b.captain.name='Different Captain';
  await second.connect();
  const {a,b,c,row,social}=second;
  assert.ok(row(b,a).friend&&row(a,b).friend&&row(c,a).muted);
  a.id='other-seat';a.captain.name='Other Captain';
  assert.equal(social.communicate(a,c),false);
  assert.equal(social.communicate(c,a),false);
  assert.equal(social.allowed(c,a.room),false);
  assert.doesNotMatch(JSON.stringify(a.social),/account-/);
});
test('failed reads deny private joins and failed writes never grant friendship',async t=>{
  let offline=true;
  const store=async(id,action)=>{
    if(offline||action!=='load')throw Error();
    return {friends:[],blocked:[]};
  };
  const {a,b,connect,social,friend,row}=fixture(t,store);
  await connect();assert.equal(social.allowed(a,b.room),false);assert.ok(a.social.unavailable);
  offline=false;await connect();await friend();
  assert.match(b.error.message,/confirm/);
  assert.equal(row(a,b).friend,false);assert.ok(row(b,a).incoming);
});
test('a timed out block reloads committed exclusions and prevents overlapping writes',async t=>{
  let release,blocked=false;
  const store=async(id,action)=>{
    if(action==='block'){
      await new Promise(resolve=>{release=resolve;});
      blocked=true;throw Error('timeout');
    }
    return {friends:[],blocked:blocked&&id==='account-a'?['account-b']:[]};
  };
  const {a,b,connect,act,social,row}=fixture(t,store);
  await connect();
  const pending=act(a,'block',b);
  assert.equal(social.communicate(a,b),false);
  assert.equal(social.communicate(b,a),false);
  assert.equal(social.allowed(a,b.room),false);
  await act(b,'request',a);assert.match(b.error.message,/updating/);
  release();await pending;
  assert.ok(row(a,b).muted);assert.equal(social.allowed(a,b.room),false);
});
test('older builds receive no social traffic',async t=>{
  const {a,b,social,row,act}=fixture(t);
  b.socialClient=false;
  social.refresh();await Promise.resolve();
  assert.equal(b.social,undefined);assert.equal(row(a,b),undefined);
  await act(a,'request',b);assert.match(a.error.message,/unavailable/);
});
test('friendship requires consent and invites move a single authenticated seat without sharing codes',async t=>{
  const {a,b,c,move,room,act,row,friend}=fixture(t);
  await act(c,'accept',b);assert.match(c.error.message,/expired/);
  await friend();assert.ok(row(a,b).friend&&row(b,a).friend);
  move(a,room('private-secret'));await act(a,'invite',b);
  assert.ok(row(b,a).invited);
  assert.doesNotMatch(JSON.stringify(b.social),/account-|private-secret/);
  await act(c,'join',a);assert.notEqual(c.room,a.room);
  await act(b,'join',a);assert.equal(b.room,a.room);
  await act(b,'remove',a);assert.equal(row(a,b).friend,false);
});
test('blocks cancel invitations and prevent joining by party code in both directions',async t=>{
  const {a,b,move,room,social,act,row,friend}=fixture(t);
  await friend();move(a,room('party'));await act(a,'invite',b);await act(b,'block',a);
  assert.ok(row(b,a).muted);assert.equal(row(a,b),undefined);
  assert.equal(social.allowed(a,b.room),false);assert.equal(social.allowed(b,a.room),false);
  await act(b,'unblock',a);await act(b,'join',a);assert.notEqual(a.room,b.room);
});
test('stale invitations, room switches, full parties and expired requests are rejected',async t=>{
  const {a,b,c,act,move,room,tick,friend}=fixture(t);
  await act(a,'request',c);tick(300001);await act(c,'accept',a);assert.match(c.error.message,/expired/);
  await friend();move(a,room('one'));await act(a,'invite',b);
  move(c,a.room);await act(b,'join',a);assert.notEqual(b.room,a.room);
  move(a,room('two'));await act(b,'join',a);assert.notEqual(b.room,a.room);
  tick(90001);await act(a,'invite',b);tick(90001);await act(b,'join',a);
  assert.notEqual(b.room,a.room);
});
test('a public invitation creates one private room and checks friendship on later access',async t=>{
  const {a,b,c,act,row,friend,social}=fixture(t);
  await friend();
  assert.ok(row(a,b).canInvite);
  await act(a,'invite',b);
  assert.ok(a.room.code);assert.equal(b.room,c.room);assert.ok(row(b,a).invited);
  a.room.visibility='friends';
  assert.equal(social.allowed(c,a.room),false);
  assert.equal(social.allowed(b,a.room),true);
  await act(b,'join',a);
  assert.equal(a.room,b.room);assert.notEqual(c.room,b.room);
});
