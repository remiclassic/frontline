// A disposable loopback instance of the real Warcamp transport. No cloud session.
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {accountFixture,fixtureEnv} from './warcampFixture.mjs';

const folder=mkdtempSync(join(tmpdir(),'warcamp-account-'));
const path=join(folder,'postgres');
let cleanup;
try{
  const {a,b}=await accountFixture({after:fn=>{cleanup=fn;}},path);
  const server=fork(new URL('./fixture.mjs',import.meta.url),[],{
    env:fixtureEnv(a,b,path,randomUUID(),0,35185)
  });
  const drain=()=>{if(server.connected)server.send('drain');};
  process.once('SIGINT',drain);
  process.once('SIGTERM',drain);
  const [code]=await once(server,'exit');
  process.exitCode=code??1;
}finally{
  await cleanup?.();
  rmSync(folder,{recursive:true,force:true,maxRetries:5});
}
