import {accountAuthority,configured} from './warcampAccounts.mjs';
import {Room} from './rules.mjs';
// Explicit opt-in SQL integration test. Uses only disposable in-memory PostgreSQL.
// Point PGLITE_DIR at an external npm prefix containing @electric-sql/pglite.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {warcampFixture} from './warcampFixture.mjs';

test('authenticated south-route binding, contention, takeover and durable reconstruction',async t=>{
  const {db,run,one,a,b,cid,other,login,load,PGlite,migration}=await warcampFixture(t);
  await db.exec(migration('20261220233000_warcamp_account_binding'));
  const env={NODE_ENV:'development',WARCAMP_ONLY:'1',BIND_HOST:'127.0.0.1',WARCAMP_ACCOUNT_DEV:'1'};
  assert.equal(configured(env),true);
  for(const k of Object.keys(env))assert.equal(configured({...env,[k]:''}),false);
  const trial=randomUUID(),request=randomUUID();
  await run('insert into frontline_private.warcamp_runs(room,epoch) values($1,1)',trial);
  const event=pose=>one('select frontline_private.warcamp_account_event($1,1,0,$2,$3,$4,0,1,1,$5) result',
    trial,request,a,cid,JSON.stringify(pose));
  await assert.rejects(event({x:0,y:4,z:200}),/warcamp_valid_pose/);
  assert.equal(await one('select revision result from frontline_private.warcamp_runs where room=$1',trial),0);
  assert.equal(await event({x:0,y:4,z:48}),1);
  assert.equal(await event({x:0,y:4,z:48}),1);
  await assert.rejects(event({x:1,y:4,z:48}),/Conflicting replay/);
  const id=randomUUID(),sessions=new Map(),room=new Room();
  const connect=(owner,source)=>{
    const player={owner,source,ws:{readyState:1},id:randomUUID()};
    room.add(player);
    sessions.set(owner,player);
    return player;
  };
  let now=0,p=connect(a,cid);
  const q=connect(b,other);
  const settings={run:id,sessions,send:(p,m)=>{p.last=structuredClone(m);},clock:()=>now};
  const first=await accountAuthority({...settings,db,expected:0});
  const join=(p,host=first)=>host.input(p,{op:'join'});
  assert.equal(await join({...p}),false);
  assert.equal(await join(q),false);
  q.source=cid;
  assert.ok(await join(q)&&await join(p));
  const act=(player,i,verb,changes={},host=first)=>host.input(player,{
    op:'act',epoch:player.last.epoch,version:player.last.version,seq:player.last.seq+1,
    id:'site'+i,revision:player.last.objects[i].revision,verb,owner:b,source:other,x:1.25,y:4,z:48,...changes
  });
  assert.equal(await act(p,0,'harvest'),false);
  const march=async(host,players,n)=>{
    for(let k=0;k<n;k++){
      for(const u of players)assert.ok(await host.input(u,{op:'move',dx:0,dz:1,epoch:u.last.epoch}));
      now+=1000/30;host.step();
    }
    for(const u of players)await host.input(u,{op:'move',dx:0,dz:0,epoch:u.last.epoch});
    now+=300;host.step();
  };
  await march(first,[p,q],137);
  assert.equal(await act(p,0,'dig'),false);
  assert.deepEqual(await Promise.all([act(p,0,'harvest'),act(q,0,'harvest')]),[true,false]);
  assert.equal(p.last.seq,1);
  assert.equal(q.last.seq,0);
  assert.equal(q.last.version,1);
  const checkpoint=p.last.position;
  p.ws=null;first.step();
  p=connect(a,cid);assert.ok(await join(p));
  assert.deepEqual(p.last.position,checkpoint);
  await march(first,[p],39);
  assert.equal(await act(p,1,'cook',{seq:1}),false);
  const next=await accountAuthority({...settings,db,expected:1});
  await assert.rejects(act(p,1,'cook'),/Inactive/);
  await assert.rejects(accountAuthority({...settings,db,expected:1}),/Inactive/);
  assert.ok(await join(p,next));
  assert.equal(p.last.epoch,2);
  await march(next,[p],39);
  assert.equal(await act(p,1,'cook',{epoch:1},next),false);
  for(const [steps,site,verb] of [[0,1,'cook'],[46,2,'salvage'],[46,3,'repair'],[0,3,'repair'],[0,3,'repair'],[65,4,'dig']]){
    await march(next,[p],steps);
    assert.ok(await act(p,site,verb,{},next),verb+' at '+JSON.stringify(p.last.position));
  }
  assert.equal(p.last.version,7);
  assert.equal(await one('select count(*) result from frontline_private.warcamp_events where owner=$1 and captain=$2 and room=$3',a,cid,id),7);
  assert.equal(await one('select count(*) result from frontline_private.official_ledger'),0);
  const image=await db.dumpDataDir();
  const restored=new PGlite({loadDataDir:image});t.after(()=>restored.close());
  const saved=p.last;
  const recovered=await accountAuthority({...settings,db:restored,expected:2});
  assert.ok(await join(p,recovered));
  assert.deepEqual(p.last,{...saved,epoch:3});
  await run('update frontline_private.warcamp_runs set credit_enabled=true where room=$1',id);
  await assert.rejects(accountAuthority({...settings,db,expected:2}),/Inactive/);
  await login(a);
  assert.equal((await load()).revision,0);
  await assert.rejects(run('select * from frontline_private.warcamp_events'),/permission denied/);
});
