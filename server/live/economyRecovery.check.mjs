import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,rmdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {localVault} from './economyRecovery.mjs';

test('recover a Captain across independent disposable PostgreSQL databases',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'frontline-recovery-')),file=join(dir,'fixture.farec');
  t.after(()=>{rmSync(file,{force:true});rmdirSync(dir);});
  const owner=randomUUID(),other=randomUUID(),captain='c'.repeat(32),key=randomBytes(32);
  const source=await localVault();
  const snapshot=rev=>JSON.stringify({id:captain,version:1,data:{name:'Synthetic Fir',xp:9999999,rev}});
  const create=async(db,user)=>{
    await db.query('insert into auth.users values($1)',[user]);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user]);
    await db.query('insert into public.captain_saves(captain,revision,name,snapshot) values($1,1,$2,$3)',
      [captain,'Synthetic Fir',snapshot(1)]);
  };
  const load=async db=>(await db.query('select public.official_load($1) as state',[captain])).rows[0].state;
  let expected;
  try{
    const db=source.db;
    await create(db,other);await create(db,owner);
    await db.exec("insert into frontline_private.coop_writer values(true,sha256(convert_to('offline','UTF8')))");
    // Exercise a retained history with a gap and the original link intact.
    for(let rev=2;rev<=33;rev++){
      await db.query("update public.captain_saves set saved_at=now()-interval '20 seconds' where owner=$1 and revision=$2",[owner,rev-1]);
      await db.query('insert into public.captain_saves(captain,revision,name,snapshot) values($1,$2,$3,$4)',
        [captain,rev,'Synthetic Fir',snapshot(rev)]);
    }
    const book={id:'08',field:1,solved:true,stage:'battle',book:{'04':'mast'}};
    await db.query("select public.store_bell('offline',$1,$2,now(),4,true)",[JSON.stringify([{owner,captain}]),JSON.stringify(book)]);
    await db.query("select public.complete_study('offline',$1,'04','mast',now())",[JSON.stringify([{owner,captain},{owner:other,captain}])]);
    const item=(await load(db)).items[0];
    await db.query("select public.official_change($1,$2,2,'equip',$3)",[captain,randomUUID(),item.id]);
    expected=await load(db);
    assert.equal(expected.xp,125);
    const encrypted=await source.backup(owner,captain,key);
    assert.equal(encrypted.includes('Synthetic Fir'),false);
    writeFileSync(file,encrypted,{flush:true,flag:'wx',mode:0o600});
  }finally{await source.db.close();}

  const restore=await localVault(),db=restore.db;
  t.after(()=>db.close());
  const archive=readFileSync(file);
  await create(db,other);
  const tampered=Buffer.from(archive);tampered[tampered.length-1]^=1;
  await assert.rejects(restore.restore(owner,captain,key,tampered));
  await assert.rejects(restore.restore(owner,captain,randomBytes(32),archive));
  await assert.rejects(restore.restore(other,captain,key,archive));
  await assert.rejects(restore.restore(owner,captain,key,archive),/foreign key/);
  const trigger=async()=>(await db.query("select tgenabled from pg_trigger where tgname='validate_checkpoint'")).rows[0].tgenabled;
  assert.equal(await trigger(),'O');
  await db.query('insert into auth.users values($1)',[owner]);
  assert.equal(await restore.restore(owner,captain,key,archive),'restored');
  assert.equal(await restore.restore(owner,captain,key,archive),'already restored');
  assert.equal(await trigger(),'O');
  await db.exec('set role authenticated');
  assert.equal((await load(db)).xp,0);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
  assert.deepEqual(await load(db),expected);
  const rows=(await db.query('select revision,snapshot from public.captain_saves order by revision')).rows;
  assert.equal(rows.length,31);
  assert.deepEqual(rows.slice(0,2).map(r=>r.revision),[1,4]);
  assert.equal(rows.at(-1).snapshot,snapshot(33));
  assert.equal((await db.query('select checkpoint from public.bell_runs')).rows[0].checkpoint.book['04'],'mast');
  assert.equal((await db.query('select answer from public.party_studies')).rows[0].answer,'mast');
  await db.query("select public.official_change($1,$2,3,'craft','head')",[captain,randomUUID()]);
  await db.exec('reset role');
  await assert.rejects(restore.restore(owner,captain,key,archive),/Refusing to overwrite/);
  assert.equal((await load(db)).revision,4);
});
