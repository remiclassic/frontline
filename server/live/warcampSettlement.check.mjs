// Explicit opt-in SQL integration test. Uses only disposable in-memory PostgreSQL.
// Point PGLITE_DIR at an external npm prefix containing @electric-sql/pglite.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {warcampFixture} from './warcampFixture.mjs';

test('regional event and participation ledger commit atomically behind the private test gate',async t=>{
  const {db,run,one,a,b,cid,login,load,migration}=await warcampFixture(t);
  await db.exec(migration('20261220233000_warcamp_account_binding'));
  const room=async(enabled=false)=>{
    const id=randomUUID();
    await run('insert into frontline_private.warcamp_runs(room,epoch,credit_enabled) values($1,1,$2)',id,enabled);
    return id;
  };
  const post=(id,rev,site,stage=1,key=randomUUID(),uid=a,epoch=1)=>
    one('select frontline_private.warcamp_site($1,$2,$3,$4,$5,$6,$7,$8) result',id,epoch,rev,key,uid,cid,site,stage);
  const complete=async id=>{
    const steps=[[0],[1],[2],[3,1],[3,2],[3,3]];
    for(const [rev,step] of steps.entries())assert.equal(await post(id,rev,...step),rev+1);
  };
  const disabled=await room();
  await login(a);
  await assert.rejects(post(disabled,0,0),/permission denied/);
  await db.exec('reset role;set role anon');
  await assert.rejects(post(disabled,0,0),/permission denied/);
  await db.exec('reset role');
  await complete(disabled);
  await post(disabled,6,4);
  await login(a);
  assert.equal((await load()).revision,0);
  await db.exec('reset role');

  // Synthetic test accounts only. No production permission or public RPC.
  const id=await room(true),request=randomUUID();
  await assert.rejects(post(id,0,4),/Incomplete/);
  await assert.rejects(post(id,0,3,2),/Incomplete/);
  await assert.rejects(post(id,0,0,1,randomUUID(),randomUUID()));
  await complete(id);
  await db.exec(`create function public.abort_credit() returns trigger language plpgsql as $$
    begin raise exception 'Injected credit failure'; end $$;
    create trigger test_abort before insert on frontline_private.official_ledger
      for each row execute function public.abort_credit();`);
  await assert.rejects(post(id,6,4,1,request),/Injected/);
  assert.equal(await one('select revision result from frontline_private.warcamp_runs where room=$1',id),6);
  await db.exec('drop trigger test_abort on frontline_private.official_ledger');
  // Exercise atomicity through the account wrapper. An invalid checkpoint
  // after settlement must unwind the ledger entry and room revision together.
  const claim=(owner,z,key)=>one('select frontline_private.warcamp_account_event($1,1,6,$2,$3,$4,4,1,7,$5) result',
    id,key,owner,cid,JSON.stringify({x:0,y:4,z}));
  await assert.rejects(claim(a,999,request),/warcamp_valid_pose/);
  assert.equal(await one('select count(*) result from frontline_private.official_ledger'),0);
  assert.equal(await one('select revision result from frontline_private.warcamp_runs where room=$1',id),6);
  const claims=await Promise.allSettled([claim(a,78,request),claim(b,78,randomUUID())]);
  assert.deepEqual(claims[0],{status:'fulfilled',value:7});
  assert.equal(claims[1].status,'rejected');
  assert.match(claims[1].reason.message,/Stale/);
  assert.equal(await claim(a,78,request),7);
  await assert.rejects(post(id,6,4,1,randomUUID(),b),/Stale/);
  await assert.rejects(post(id,6,4,1,request,b),/Request reused/);
  await run('update frontline_private.warcamp_runs set epoch=2 where room=$1',id);
  await assert.rejects(post(id,6,4,1,request),/Inactive/);
  assert.equal(await post(id,6,4,1,request,a,2),7);
  const second=await room(true);
  await complete(second);
  await post(second,6,4);
  await login(a);
  const state=await load();
  assert.deepEqual([state.revision,state.xp,state.scrap],[1,25,2]);
  await login(b);assert.equal((await load()).revision,0);
});
