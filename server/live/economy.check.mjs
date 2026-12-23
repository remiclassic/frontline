// Explicit opt-in SQL integration test. Uses only disposable in-memory PostgreSQL.
// Point PGLITE_DIR at an external npm prefix containing @electric-sql/pglite.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const {PGlite}=createRequire(resolve(process.env.PGLITE_DIR??'.','package.json'))('@electric-sql/pglite');
const migration=name=>readFileSync(new URL('../../supabase/migrations/'+name+'.sql',import.meta.url),'utf8');

test('official locker permissions, journal settlement, device conflicts, history and recovery',async t=>{
  const db=new PGlite();t.after(()=>db.close());
  const run=(sql,...params)=>db.query(sql,params);
  const one=async(sql,...params)=>(await run(sql,...params)).rows[0]?.result;
  const a=randomUUID(),b=randomUUID(),cid='a'.repeat(32),other='b'.repeat(32);
  const login=async owner=>{
    await db.exec('reset role;set role authenticated');
    await run("select set_config('request.jwt.claim.sub',$1,false)",owner);
  };
  const load=(id=cid)=>one('select public.official_load($1) result',id);
  const signature=()=>one('select public.official_signature($1) result',cid);
  const change=(op,value,expected,request=randomUUID(),id=cid)=>
    one('select public.official_change($1,$2,$3,$4,$5) result',id,request,expected,op,value);
  const party=JSON.stringify([{owner:a,captain:cid}]);
  const finish=(won,chapter=4,proof='fixture',route='ninth-bell')=>
    run('select public.finish_coop($1,$2,$3,$4,$5,null,clock_timestamp())',proof,party,route,chapter,won);
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to anon, authenticated;
  `);
  await run('insert into auth.users values($1),($2)',a,b);
  await db.exec(migration('20261216183000_captain_saves'));
  await db.exec(migration('20261217012000_coop_journal'));
  await db.exec(migration('20261217030000_bell_runs'));
  await db.exec("insert into frontline_private.coop_writer values(true,sha256(convert_to('fixture','UTF8')))");
  for(const [owner,id] of [[a,cid],[a,other],[b,cid]]){
    await login(owner);
    await run('insert into public.captain_saves(captain,revision,name,snapshot) values($1,1,$2,$3)',id,
      'Fixture',JSON.stringify({id,version:1,data:{xp:999999,scrap:999999,items:['forged']}}));
  }
  await db.exec('reset role;set role anon');
  await finish(false);
  await db.exec('reset role');
  await db.exec(migration('20261217125519_official_economy'));
  await db.exec(migration('20261217130049_voice_preferences'));
  await login(a);
  assert.deepEqual(await load(),{revision:1,xp:25,scrap:2,items:[],equipped:{},materials:{hide:0,horn:0,crystal:0}});
  await assert.rejects(change('craft','head',1),/insufficient scrap/);
  await assert.rejects(change('win','ninth-bell/4',1),/permission denied|insufficient_privilege/);
  await assert.rejects(change('restore','0',1),/permission denied|insufficient_privilege/);
  await assert.rejects(run('select * from frontline_private.official_ledger'),/permission denied/);
  await assert.rejects(run('insert into public.coop_journal(owner,captain,route,chapter,won) values($1,$2,$3,4,true)',a,cid,'ninth-bell'),/permission denied/);
  await db.exec('reset role;set role anon');
  await assert.rejects(load(),/permission denied/);
  await assert.rejects(finish(true,4,'wrong'),/permission denied|insufficient_privilege/);
  await finish(true);await finish(true);await finish(false);
  await finish(true,99);await finish(true,0,'fixture','community');
  await login(a);
  const win=await load(),item=win.items[0];
  assert.equal(await signature(),null);
  assert.equal(win.revision,2);assert.equal(win.xp,125);assert.equal(win.scrap,6);
  assert.equal(item.slot,'chest');assert.equal(win.items.length,1);
  assert.deepEqual(win.materials,{hide:1,horn:1,crystal:0});
  await assert.rejects(change('equip',item.id,0,randomUUID(),other),/not owned/);
  const key=randomUUID(),equip=await change('equip',item.id,2,key);
  assert.equal(await signature(),'thornback');
  assert.equal(equip.equipped.chest,item.id);
  assert.deepEqual(await change('equip',item.id,2,key),equip);
  await assert.rejects(change('unequip',item.id,3,key),/Request reused/);
  await assert.rejects(change('salvage',item.id,3),/Unequip/);
  const writes=await Promise.allSettled([change('craft','head',3),change('craft','boots',3)]);
  assert.equal(writes.filter(r=>r.status==='fulfilled').length,1);
  assert.match(writes.find(r=>r.status==='rejected').reason.message,/Stale locker/);
  const crafted=await load();
  assert.equal(crafted.scrap,0);assert.equal(crafted.items.length,2);
  assert.notEqual(crafted.items[1].id,item.id);
  await change('unequip',item.id,4);
  assert.equal(await signature(),null);
  const recycled=await change('salvage',item.id,5);
  assert.equal(recycled.items.length,1);assert.equal(recycled.scrap,2);
  await assert.rejects(change('salvage',item.id,6),/not owned/);
  await login(b);
  assert.equal(await signature(),null);
  assert.equal((await load()).revision,0);
  assert.deepEqual((await run('select * from public.official_history($1)',cid)).rows,[]);
  await assert.rejects(load(other),/permission denied|insufficient_privilege/);
  await assert.rejects(change('equip',item.id,0),/not owned/);
  await db.exec('reset role');
  await run("select frontline_private.official_apply($1,$2,'support/fixture',6,'restore','3')",a,cid);
  await db.exec('set role anon');
  await finish(true);
  await login(a);
  assert.deepEqual(await load(),{...equip,revision:7});
  assert.equal(await signature(),'thornback');
  assert.deepEqual((await run('select action from public.official_history($1)',cid)).rows.map(r=>r.action),
    ['restore','salvage','unequip','craft','equip','win','play']);
  await db.exec('reset role;set role anon');
  // A failed campaign checkpoint must not partially mint XP or loot.
  const mixed=JSON.stringify([{owner:a,captain:cid},{owner:b,captain:other}]);
  const store=members=>run("select public.store_bell('fixture',$1,'{}',clock_timestamp(),21,true)",members);
  await assert.rejects(store(mixed),/Checkpoint changed/);
  await login(a);assert.equal((await load()).revision,7);
  await db.exec('reset role;set role anon');
  await store(party);await store(party);
  await login(a);
  const frost=await load();
  assert.equal(frost.revision,9);assert.equal(frost.xp,250);assert.equal(frost.materials.crystal,1);
  const head=frost.items.find(i=>i.origin==='ninth-bell/21');
  const switched=await change('equip',head.id,9);
  assert.deepEqual(switched.equipped,{head:head.id});
  assert.equal(await signature(),'frostfang');
  const plain=await change('craft','head',10);
  await change('equip',plain.items.find(i=>i.origin==='crafted').id,11);
  assert.equal(await signature(),null);
  const mix=(owner,patch={})=>one('select public.voice_preferences($1,$2) result',owner,JSON.stringify(patch));
  const muteA='A'.repeat(22),muteB='b'.repeat(22);
  assert.deepEqual(await mix(a),{nearby:80,radio:80,muted:[]});
  await mix(a,{mute:[muteA],nearby:33});
  await mix(a,{mute:[muteB,muteA],radio:99});
  assert.deepEqual(await mix(a),{nearby:33,radio:99,muted:[muteA,muteB]});
  await assert.rejects(mix(a,{deviceId:'raw input'}),/Invalid preferences/);
  await assert.rejects(mix(a,{mute:['malformed']}),/Invalid aliases/);
  await assert.rejects(mix(a,{radio:101}),/check constraint/);
  await login(b);
  await assert.rejects(mix(a,{unmute:muteA}),/permission denied|insufficient_privilege/);
  assert.deepEqual(await mix(b),{nearby:80,radio:80,muted:[]});
  await db.exec('reset role;set role anon');
  await assert.rejects(mix(a),/permission denied/);
  await login(a);
  assert.deepEqual(await mix(a,{unmute:muteA}),{nearby:33,radio:99,muted:[muteB]});
});
