// Disposable Windows loopback integration check. No external server URL accepted.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync,realpathSync} from 'node:fs';
import {resolve,dirname,basename,join} from 'node:path';
import {createServer} from 'node:net';
import {warcampFixture} from './warcampFixture.mjs';
import {accountAuthority} from './warcampAccounts.mjs';

test('two PostgreSQL backends contend for one settlement and race a takeover',async t=>{
 const root=realpathSync(resolve('tmp/pg41'));
 const {Client}=createRequire(join(root,'package.json'))('pg');
 const bin=join(root,'node_modules/@embedded-postgres/windows-x64/native/bin');
 const dir=mkdtempSync(join(root,'disposable-')),cluster=join(dir,'data');
 const run=(exe,...args)=>execFileSync(join(bin,exe+'.exe'),args,{windowsHide:true,timeout:45000,stdio:exe==='pg_ctl'?'ignore':['ignore','pipe','pipe']});
 const password=randomUUID(),pwfile=join(dir,'pw');
 const reserve=createServer();
 await new Promise((ok,fail)=>reserve.once('error',fail).listen(0,'127.0.0.1',ok));
 const port=reserve.address().port;
 await new Promise(ok=>reserve.close(ok));
 const ctl=(...args)=>run('pg_ctl','-D',cluster,'-w',...args);
 const connections=[];
 let running=false;
 const connect=async()=>{
   const c=new Client({host:'127.0.0.1',port,user:'lab',password,database:'postgres',ssl:false,statement_timeout:5000});
   await c.connect();connections.push(c);
   return {query:c.query.bind(c),exec:c.query.bind(c),close:async()=>{},
     async transaction(fn){
       await c.query('begin');
       try{const value=await fn(c);await c.query('commit');return value;}
       catch(e){await c.query('rollback');throw e;}
     }};
 };
 try{
  writeFileSync(pwfile,password+'\n');
  run('initdb','-D',cluster,'-U','lab','--encoding=UTF8','--locale=C','--auth=scram-sha-256','--pwfile='+pwfile);
  rmSync(pwfile);
  ctl('start','-l',join(dir,'postgres.log'),'-o','-h 127.0.0.1 -p '+port);running=true;
  const db=await connect(),peer=await connect(),guard=await connect();
  const {run:sql,one,a,b,cid,login,load,migration}=await warcampFixture(t,undefined,db);
  await db.exec(migration('20261220233000_warcamp_account_binding'));
  const room=randomUUID(),req=[randomUUID(),randomUUID()];
  await sql('insert into frontline_private.warcamp_runs(room,epoch,credit_enabled) values($1,1,true)',room);
  for(const [rev,site] of [0,1,2,3,3,3].entries())
   await sql('select frontline_private.warcamp_site($1,1,$2,$3,$4,$5,$6,$7)',room,rev,randomUUID(),a,cid,site,Math.max(1,rev-2));
  const claim=(conn,i)=>conn.query('select frontline_private.warcamp_account_event($1,1,6,$2,$3,$4,4,1,7,$5) result',
    [room,req[i],[a,b][i],cid,JSON.stringify({x:0,y:4,z:78})]);
  await guard.query('begin');
  await guard.query('select 1 from frontline_private.warcamp_runs where room=$1 for update',[room]);
  const race=Promise.allSettled([claim(db,0),claim(peer,1)]);
  let waits=0;
  for(let i=0;i<100&&waits<2;i++){
   await guard.query('select pg_stat_clear_snapshot()');
   waits=(await guard.query("select count(*)::int n from pg_stat_activity where wait_event_type='Lock' and query like 'select frontline_private.warcamp_account_event%'")).rows[0].n;
   if(waits<2)await new Promise(ok=>setTimeout(ok,10));
  }
  await guard.query('commit');
  const results=await race,winner=results.findIndex(r=>r.status==='fulfilled');
  assert.equal(waits,2);assert.ok(winner>=0);assert.match(results[1-winner].reason.message,/Stale/);
  assert.equal(Number((await claim(peer,winner)).rows[0].result),7);
  assert.equal(await one('select count(*)::int result from frontline_private.official_ledger'),1);
  for(const [i,owner] of [a,b].entries()){
   await login(owner);const state=await load();
   assert.equal(state.revision,i===winner?1:0);
   if(i===winner)assert.deepEqual([state.xp,state.scrap],[25,2]);
  }
  await db.exec('reset role');
  const options={run:randomUUID(),sessions:new Map(),send:()=>{}};
  await accountAuthority({...options,db,expected:0});
  await sql('select frontline_private.warcamp_account_event($1,1,0,$2,$3,$4,0,1,1,$5)',options.run,randomUUID(),a,cid,JSON.stringify({x:0,y:4,z:48}));
  const handoff=await Promise.allSettled([peer,db].map(db=>accountAuthority({...options,db,expected:1})));
  assert.equal(handoff.filter(x=>x.status==='fulfilled').length,1);
  assert.match(handoff.find(x=>x.status==='rejected').reason.message,/Inactive/);
  console.log('Two confirmed blocked writers, one settlement, idempotent retry, one host successor');
 }finally{
   await Promise.allSettled(connections.map(c=>c.end()));
   if(running)ctl('stop','-m','fast');
   const path=realpathSync(dir);
   if(dirname(path)===root&&basename(path).startsWith('disposable-'))rmSync(path,{recursive:true,maxRetries:5});
 }
});
