import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createGuilds} from './guilds.mjs';

const green={name:'Bell Guard',tag:'bg',banner:'Pine',emblem:'Bell',open:true,description:'Evening expeditions'};
const storage=t=>{
  const folder=mkdtempSync(join(tmpdir(),'frontline-guilds-'));
  t.after(()=>rmSync(folder,{recursive:true,force:true}));
  return join(folder,'guilds.json');
};
async function fixture(file){
  const sessions=new Map(),blocked=new Set(),servers=[];
  const room=code=>({code,phase:'camp',players:new Set(),get online(){return [...this.players].filter(p=>p.ws)}});
  const home=room('');
  const move=(p,r)=>{p.room?.players.delete(p);r.players.add(p);p.room=r};
  const social={
    communicate:(a,b)=>!blocked.has(a.owner+b.owner)&&!blocked.has(b.owner+a.owner),
    allowed:(p,r)=>[...r.players].every(q=>social.communicate(p,q))
  };
  const [a,b,c,d]=['a','b','c','d'].map(id=>{
    const p={id,owner:'private-'+id,ws:{},captain:{name:'Captain '+id},guildClient:true};
    sessions.set(p.owner,p);move(p,home);return p;
  });
  let now=200000;
  const guilds=createGuilds({sessions,social,file,capacity:2,move,newParty:()=>room('private-room'),
    now:()=>now,directory:()=>servers,send:(p,m)=>{if(m.t==='guild')p.view=m;else p.error=m.message}});
  const refresh=async()=>{guilds.refresh();await Promise.resolve()};
  await refresh();
  const act=async(p,action,extra={})=>{
    p.error=null;now+=1000;
    guilds.command(p,{action,guild:p.view.guild?.id??a.view.guild?.id,...extra});await Promise.resolve();
    return p.error;
  };
  const ok=async(...args)=>assert.equal(await act(...args),null);
  const recruit=async q=>{await ok(a,'invite',{target:q.id});await ok(q,'accept')};
  const create=()=>ok(a,'create',green);
  const key=q=>q.view.guild.members.find(x=>x.self).key;
  return {a,b,c,d,home,act,ok,create,recruit,key,refresh,guilds,blocked,servers,sessions,move,tick:n=>now+=n};
}

test('directory, recruitment, applications and consent never expose account IDs',async()=>{
  const {a,b,c,d,create,act,ok,recruit,guilds}=await fixture();
  await create();
  assert.equal(b.view.listings[0].tag,'BG');
  assert.ok(await act(b,'accept'));
  await ok(b,'apply');assert.ok(b.view.listings[0].pending);
  assert.equal(a.view.guild.applications[0].name,b.captain.name);
  const target=a.view.guild.applications[0].key;
  assert.ok(await act(c,'approve',{target,owner:a.owner}));
  await ok(a,'approve',{target});
  assert.ok(guilds.together(a,b));assert.equal(b.view.guild.rank,'member');
  await recruit(c);
  assert.ok(await act(d,'create',{...green,name:'Another squad'}));
  assert.ok(await act(d,'create',{...green,name:'<b>Not allowed</b>',tag:'QA'}));
  assert.doesNotMatch(JSON.stringify([a.view,b.view,c.view,d.view]),/private-|owner/);
});
test('stale invites, blocks, forged seats and non-camp commands are rejected',async()=>{
  const {a,b,c,create,act,ok,tick,blocked,refresh,guilds}=await fixture();
  await create();await ok(a,'invite',{target:b.id});tick(86400001);
  assert.ok(await act(b,'accept'));
  await ok(a,'invite',{target:c.id});
  blocked.add(c.owner+a.owner);await refresh();assert.equal(c.view.listings.length,0);
  assert.ok(await act(c,'accept'));
  guilds.command({...a},{action:'leave',guild:a.view.guild.id});await refresh();assert.ok(a.view.guild);
  a.room.phase='play';await act(a,'leave');a.room.phase='camp';await refresh();assert.ok(a.view.guild);
});
test('leadership, custom permissions and event participation survive a process restart',async t=>{
  const file=storage(t);
  const {a,b,c,create,act,ok,recruit,key}=await fixture(file);
  await create();await recruit(b);await recruit(c);
  assert.ok(await act(b,'announce',{text:'no'}));
  assert.ok(await act(a,'leave'));
  await ok(a,'permissions',{rank:'officer',rights:['events','announce','chat','remove']});
  await ok(a,'rank',{target:key(b),rank:'officer'});
  await ok(b,'announce',{text:'Meeting tonight'});
  await ok(b,'schedule',{title:'Meet at the gate',at:500000});
  await ok(c,'rsvp',{target:b.view.guild.events[0].id,going:true});
  assert.ok(await act(b,'kick',{target:key(a)}));
  await ok(b,'chat',{text:'transient-message'});
  await ok(a,'transfer',{target:key(b)});
  const next=await fixture(file);
  assert.equal(next.b.view.guild.rank,'leader');assert.equal(next.a.view.guild.rank,'officer');
  assert.equal(next.c.view.guild.announcement,'Meeting tonight');assert.equal(next.c.view.guild.events[0].count,2);
  assert.equal(next.b.view.guild.chat.length,0);
  assert.doesNotMatch(readFileSync(file,'utf8'),/transient-message/);
  await next.ok(next.a,'kick',{target:next.key(next.c)});
  assert.ok(!next.c.view.guild);assert.equal(next.b.view.guild.events[0].count,1);
});
test('announcement publishing and clearing require leadership or an authorized officer and persist across restarts',async t=>{
  const file=storage(t);
  const {a,b,c,d,key,act,ok,create,recruit,blocked,refresh}=await fixture(file);
  await create();await recruit(b);await recruit(c);
  assert.ok(await act(a,'permissions',{rank:'member',rights:['announce']}));
  assert.ok(await act(c,'announce',{text:'forged',rank:'leader'}));
  assert.ok(await act(a,'announce',{text:'  '}));
  assert.ok(await act(a,'announce',{text:'a'.repeat(121)}));
  await ok(a,'announce',{text:'   First    watch   '});
  assert.equal(c.view.guild.announcement,'First watch');
  await ok(a,'rank',{target:key(b),rank:'officer'});
  await ok(b,'announce',{text:'Gather at dusk',name:'Impersonated',at:123});
  assert.equal(c.view.guild.announcedBy,b.captain.name);
  assert.notEqual(c.view.guild.announcedAt,123);
  assert.equal(c.view.guild.canClear,false);
  assert.ok(await act(c,'clearAnnouncement'));
  assert.doesNotMatch(JSON.stringify(d.view),/Gather at dusk/);
  blocked.add(c.owner+b.owner);await refresh();
  assert.equal(c.view.guild.announcement,'');assert.equal(c.view.guild.announcedBy,undefined);
  const next=await fixture(file);
  assert.equal(next.c.view.guild.announcement,'Gather at dusk');
  await next.ok(next.a,'permissions',{rank:'officer',rights:['events']});
  assert.ok(await next.act(next.b,'clearAnnouncement'));
  assert.ok(await next.act(next.b,'announce',{text:'revoked'}));
  await next.ok(next.a,'clearAnnouncement');
  assert.equal(next.c.view.guild.announcement,'');
  assert.doesNotMatch(readFileSync(file,'utf8'),/Gather at dusk/);
  const final=await fixture(file);
  assert.equal(final.a.view.guild.announcement,'');
  assert.match(final.a.view.guild.history.at(-1).text,/cleared the announcement/);
  await final.ok(final.a,'permissions',{rank:'officer',rights:['announce']});
  await final.ok(final.a,'announce',{text:'Second watch'});
  await final.ok(final.b,'clearAnnouncement');
  assert.equal(final.a.view.guild.canClear,false);
});
test('guild party respects game capacity and members cannot forge a directory association',async()=>{
  const {a,b,c,d,create,act,ok,recruit,servers,refresh}=await fixture();
  await create();await recruit(b);await recruit(c);
  servers.push({id:'trusted',guild:a.view.guild.id,name:'West Post',locked:true},{id:'other',guild:'unknown'});
  await refresh();
  assert.ok(await act(a,'server',{server:'other'}));assert.ok(await act(b,'server',{server:'trusted'}));
  await ok(a,'server',{server:'trusted'});
  assert.equal(b.view.guild.server.locked,true);
  servers.length=0;await refresh();assert.equal(a.view.guild.server,undefined);
  assert.ok(await act(b,'party'));await ok(a,'party');
  assert.ok(await act(d,'joinParty'));await ok(b,'joinParty');assert.equal(a.room,b.room);
  assert.ok(await act(c,'joinParty'));assert.notEqual(c.room,a.room);
  assert.doesNotMatch(JSON.stringify(c.view),/private-room/);
});
test('chat is member-only, rate limited and filtered immediately on block',async()=>{
  const {a,b,c,create,ok,act,recruit,blocked,refresh}=await fixture();
  await create();await recruit(b);
  await ok(b,'chat',{text:'Friday at noon'});assert.equal(a.view.guild.chat.length,1);
  assert.ok(await act(b,'chat',{text:'Too soon'}));
  assert.doesNotMatch(JSON.stringify(c.view),/Friday/);
  blocked.add(a.owner+b.owner);await refresh();
  assert.equal(a.view.guild.chat.length,0);
  assert.ok(await act(a,'chat',{text:'Invisible\u202econtrol'}));
});
test('invalid stores fail closed and a failed commit never changes membership',async t=>{
  const file=storage(t);writeFileSync(file,'{"version":0}');
  await assert.rejects(fixture(file));
  const {a,act}=await fixture(join(file,'no-directory'));
  assert.match(await act(a,'create',green),/save failed/);assert.ok(!a.view.guild);
  assert.equal(readFileSync(file,'utf8'),'{"version":0}');
});
