import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const {PGlite}=createRequire(resolve(process.env.PGLITE_DIR??'.','package.json'))('@electric-sql/pglite');
const migration=name=>readFileSync(new URL('../../supabase/migrations/'+name+'.sql',import.meta.url),'utf8');

export async function warcampFixture(t,path,testConnection){
  const db=testConnection??new PGlite(path);t.after(()=>db.closed?undefined:db.close());
  const run=(sql,...params)=>db.query(sql,params);
  const one=async(sql,...params)=>(await run(sql,...params)).rows[0]?.result;
  const a=randomUUID(),b=randomUUID(),cid='1'.repeat(32),other='2'.repeat(32);
  const login=async owner=>{
    await db.exec('reset role;set role authenticated');
    await run("select set_config('request.jwt.claim.sub',$1,false)",owner);
  };
  const load=(id=cid)=>one('select public.official_load($1) result',id);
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

  await db.exec('reset role');
  await db.exec(migration('20261217125519_official_economy'));
  await db.exec(migration('20261220220000_warcamp_settlement'));
  return {db,run,one,a,b,cid,other,login,load,PGlite,migration};
}

// The isolated live transport fixture has two named identities with sources
// 111... and 222.... Keep these data out of the normal account tests.
export async function accountFixture(t,path){
  const {db,a,b,other,run,login,migration}=await warcampFixture(t,path);
  await login(b);
  await run('insert into public.captain_saves(captain,revision,name,snapshot) values($1,1,$2,$3)',other,
    'Fir',JSON.stringify({id:other,version:1,data:{}}));
  await db.exec('reset role');
  await db.exec(migration('20261220233000_warcamp_account_binding'));
  await db.close();
  return {a,b};
}

export function fixtureEnv(a,b,path,run,epoch,port){
  return {
    SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,TEMP:process.env.TEMP,TMP:process.env.TMP,
    TEST_PORT:String(port),TEST_WARCAMP_OWNERS:[a,b].join(','),NODE_ENV:'development',
    WARCAMP_ONLY:'1',WARCAMP_ACCOUNT_DEV:'1',PGLITE_DIR:process.env.PGLITE_DIR,
    WARCAMP_ACCOUNT_RUN:run,WARCAMP_ACCOUNT_DB:path,WARCAMP_ACCOUNT_EPOCH:String(epoch)
  };
}
