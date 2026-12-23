// Runs index.mjs via its isolated transport fixture. Only authentication and
// remote services are stubbed. A fresh local PostgreSQL directory backs both hosts.
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {WebSocket} from 'ws';
import {AccountQA} from '../../src/warcamp/AccountQA.ts';
import {accountFixture,fixtureEnv} from './warcampFixture.mjs';

test('Warcamp hello, signed-in seat, authorized motion, process restart and reconnect', {timeout:60000}, async t=>{
  const folder=mkdtempSync(join(tmpdir(),'warcamp-local-'));
  const path=join(folder,'postgres'),run=randomUUID();
  const {a,b}=await accountFixture(t,path);
  const sockets=new Set();
  let server,stderr='';
  t.after(async()=>{
    for(const ws of sockets)ws.terminate();
    if(server&&server.exitCode===null&&server.signalCode===null){
      const done=once(server,'exit');server.kill();await done;
    }
    rmSync(folder,{recursive:true,force:true,maxRetries:3});
  });
  async function start(epoch){
    server=fork(new URL('./fixture.mjs',import.meta.url),[],{silent:true,env:fixtureEnv(a,b,path,run,epoch,0)});
    server.stderr.on('data',buf=>{stderr+=buf.toString();});
    return new Promise((ok,fail)=>{
      server.stdout.on('data',buf=>{
        const m=/"port":(\d+)/.exec(buf);if(m)ok(m[1]);
      });
      server.once('exit',()=>fail(Error(stderr.slice(-2000))));
    });
  }
  const until=async predicate=>{
    for(let n=0;n<250;n++){if(predicate())return;await sleep(25);}
    assert.fail('Warcamp timeout '+stderr.slice(-800));
  };
  async function connect(port,seat=0,wrong=false){
    const ws=new WebSocket('ws://127.0.0.1:'+port+'/live',{origin:'http://127.0.0.1:35183'});
    sockets.add(ws);
    const p={codec:new AccountQA(seat),send:m=>ws.send(JSON.stringify({t:'regional',...m}))};
    ws.on('message',data=>{const m=JSON.parse(data);p[m.t]=m;p.view=p.codec.receive(m,p.send)??p.view;});
    ws.on('close',code=>{p.closed=code;});
    await once(ws,'open');
    const hello=p.codec.hello();
    if(wrong)hello.source='2'.repeat(32);
    p.send(hello);
    await until(()=>p.closed||p.view);
    return p;
  }
  const port=await start(0);
  assert.equal((await connect(port,0,true)).closed,4001);
  const p=await connect(port),peer=await connect(port,1);
  await until(()=>p.view.rows.length===1&&peer.view.rows.length===1);
  const action={...p.codec.action('site0','harvest'),owner:b,x:1.25,y:4,z:48};
  p.send({t:'input',x:1.25,y:4,z:48,yaw:0});
  p.send(action);await until(()=>p.regionalRejected);
  for(let i=0;i<90&&p.regional.position.z<47;i++){
    p.send(p.codec.move(0,48));await sleep(100);
  }
  p.send({op:'move',epoch:1,dx:0,dz:0});
  await sleep(300);
  assert.equal(p.codec.near(0,p.regional.position.z),true);
  assert.equal(p.codec.near(0,27),false);
  p.send(p.codec.action('site0','harvest'));
  assert.equal(p.codec.action('site0','harvest'),undefined);
  await until(()=>p.regional.version===1&&peer.view.view.objects[0].state==='spent');
  assert.equal(peer.codec.action('site0','harvest'),undefined);
  assert.equal(peer.regional.seq,0);
  assert.equal(p.regional.seq,1);
  const done=once(server,'exit');server.send('drain');assert.equal((await done)[0],0);
  const q=await connect(await start(1));
  assert.deepEqual(q.regional,{...p.regional,epoch:2,rows:[]});
  q.send(action);await until(()=>q.regionalRejected);
  const drained=once(server,'exit');server.send('drain');assert.equal((await drained)[0],0);
});
