import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createSandbox,sandboxServer} from './shop-sandbox.mjs';

test('checkout retries, pending recovery and repeated webhook deliveries produce one entitlement',()=>{
  const s=createSandbox();
  const receipt=s.checkout('a','dawn','key');
  assert.equal(receipt,s.checkout('a','dawn','key'));
  assert.equal(receipt,s.checkout('a','dawn','second-device'));
  assert.throws(()=>s.checkout('a','wildwood','key'),/Conflicting/);
  assert.deepEqual(s.history('a').owned,[]);
  const paid=s.issue('a',receipt,'paid');
  assert.equal(s.fulfill(paid),'owned');
  s.fulfill(paid);s.fulfill(s.issue('a',receipt,'paid'));
  assert.equal(s.checkout('a','dawn','already-owned'),receipt);
  assert.deepEqual(s.history('a').owned,['dawn']);
  assert.equal(s.history('a').history.length,1);
  assert.deepEqual(s.history('b').history,[]);
  assert.throws(()=>s.issue('b',receipt,'paid'));
  assert.throws(()=>s.action('b',{action:'refund',sku:'dawn',receipt}));
  assert.throws(()=>s.action('a',{action:'confirm',sku:'wildwood',receipt}));
});
test('refunds win even when paid events arrive later, and repurchases get a fresh receipt',()=>{
  const s=createSandbox(),receipt=s.checkout('a','eclipse','one');
  const refund=s.issue('a',receipt,'refunded');
  s.fulfill(refund);s.fulfill(refund);
  assert.equal(s.fulfill(s.issue('a',receipt,'paid')),'refunded');
  assert.deepEqual(s.history('a').owned,[]);
  const next=s.checkout('a','eclipse','two');
  assert.notEqual(next,receipt);
  s.fulfill(s.issue('a',next,'paid'));
  s.fulfill(refund);
  assert.deepEqual(s.history('a').owned,['eclipse']);
  s.fulfill(s.issue('a',next,'refunded'));
  assert.deepEqual(s.history('a').owned,[]);
});
test('rejects malformed catalog entries, forged events, stale signatures and conflicting event IDs',()=>{
  let at=1000;
  const s=createSandbox({now:()=>at});
  for(const bad of ['__proto__','credits','',null])assert.throws(()=>s.checkout('a',bad,'x'));
  const one=s.checkout('a','dawn','one'),two=s.checkout('a','wildwood','two');
  const paid=s.issue('a',one,'paid','event');
  assert.throws(()=>s.fulfill({...paid,raw:paid.raw.replace('dawn','wildwood')}));
  assert.throws(()=>s.fulfill({...paid,signature:'bad'}));
  assert.throws(()=>createSandbox({now:()=>at}).fulfill(paid));
  at+=61000;
  assert.throws(()=>s.fulfill(paid));
  s.fulfill(s.issue('a',one,'paid','event'));
  assert.throws(()=>s.fulfill(s.issue('a',two,'paid','event')),/Conflicting/);
  assert.throws(()=>s.fulfill(s.issue('a',one,'refunded','event')),/Conflicting/);
  assert.deepEqual(s.history('a').owned,['dawn']);
});
test('loopback API declines unknown accounts, foreign origins and arbitrary event injection',async t=>{
  const server=sandboxServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const origin='http://127.0.0.1:'+server.address().port;
  const post=(data,source=origin)=>fetch(origin+'/sandbox',{method:'POST',headers:{origin:source,'content-type':'application/json'},body:JSON.stringify(data)});
  assert.equal((await post({action:'create'},'https://invalid.example')).status,403);
  assert.equal((await post({action:'restore',key:'bad'})).status,400);
  const {key}=await (await post({action:'create'})).json();
  assert.equal((await post({key,action:'issue',kind:'paid'})).status,400);
  assert.equal((await post({key,action:'restore'})).status,200);
});

import {openFixture} from './shop-sandbox.mjs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {readFileSync,writeFileSync,realpathSync,rmdirSync,unlinkSync} from 'node:fs';
function temporary(t){
  const original=openFixture();
  const dir=join(realpathSync(tmpdir()),original.name),file=join(dir,'fixture.sqlite');
  const handles=new Set([original]);
  const close=db=>{db.close();handles.delete(db);};
  const reopen=()=>{const db=openFixture(original.name);handles.add(db);return db;};
  t.after(()=>{
    for(const db of handles)db.close();
    unlinkSync(file);rmdirSync(dir);
  });
  return {original,file,reopen,close};
}
test('temporary fixture restores pending orders, duplicate fulfillment and terminal refunds across restarts',t=>{
  const {original,file,reopen,close}=temporary(t);
  const {key}=original.execute({action:'create'});
  const checkout={action:'checkout',sku:'dawn',request:'request-one',key};
  const {receipt}=original.execute(checkout).history[0];
  close(original);
  const second=reopen();
  assert.equal(second.execute(checkout).history[0].receipt,receipt);
  const pay={key,sku:'dawn',action:'confirm',receipt};
  assert.deepEqual(second.execute(pay).owned,['dawn']);
  close(second);
  const third=reopen();
  assert.equal(third.execute(pay).history.length,1);
  assert.deepEqual(third.execute({...pay,action:'refund'}).owned,[]);
  close(third);
  const fourth=reopen();
  assert.equal(fourth.execute(pay).history[0].status,'refunded');
  const next=fourth.execute({...checkout,request:'request-two'}).history;
  assert.notEqual(next[1].receipt,receipt);
  assert.equal(next[1].status,'pending');
  assert.equal(readFileSync(file).includes(Buffer.from(key)),false);
});
test('independent connections serialize checkout and roll back rejected transactions',t=>{
  const {original:a,reopen}=temporary(t),b=reopen();
  const {key}=a.execute({action:'create'});
  const checkout={action:'checkout',sku:'wildwood',key,request:'one'};
  const {receipt}=a.execute(checkout).history[0];
  const order=b.execute({...checkout,request:'two'});
  assert.equal(order.history.length,1);assert.equal(order.history[0].receipt,receipt);
  assert.throws(()=>a.execute({...checkout,sku:'eclipse'}),/Conflicting/);
  assert.throws(()=>b.execute({...checkout,action:'refund',receipt}),/not paid/);
  const {key:other}=b.execute({action:'create'});
  assert.throws(()=>b.execute({...checkout,action:'confirm',receipt,key:other}),/Invalid order/);
  a.execute({...checkout,action:'confirm',receipt});
  assert.deepEqual(b.execute({key,action:'restore'}).owned,['wildwood']);
  assert.deepEqual(b.execute({key:other,action:'restore'}).history,[]);
});
test('corrupted temporary journals fail closed and cannot be silently reset',t=>{
  const {original,file,reopen,close}=temporary(t);
  original.execute({action:'create'});close(original);
  const {DatabaseSync}=process.getBuiltinModule('node:sqlite');
  const db=new DatabaseSync(file);
  db.exec('DELETE FROM fixture_log');db.close();
  const damaged=readFileSync(file);
  assert.throws(()=>reopen(),/failed validation/);
  assert.deepEqual(readFileSync(file),damaged);
  assert.throws(()=>openFixture('../fixture.sqlite'),/Invalid fixture name/);
});

test('receipt collisions cannot overwrite another owner or transfer their entitlement',()=>{
  const ledger=createSandbox({receiptId:()=>'duplicate'});
  const receipt=ledger.checkout('one','dawn','order');
  ledger.fulfill(ledger.issue('one',receipt,'paid'));
  assert.throws(()=>ledger.checkout('two','dawn','order'),/duplicate receipt/);
  assert.deepEqual(ledger.history('one').owned,['dawn']);
  assert.deepEqual(ledger.history('two').history,[]);
});

test('an account checkpoint advances only for new accepted events and request aliases',t=>{
  const {original:a,reopen,file}=temporary(t),b=reopen();
  const {key}=a.execute({action:'create'});
  const checkout={key,action:'checkout',sku:'dawn',request:'first'};
  const first=a.execute(checkout),receipt=first.history[0].receipt;
  assert.equal(first.version,2);
  assert.deepEqual(b.execute(checkout),first);
  const alias={...checkout,request:'second'};
  assert.equal(b.execute(alias).version,3);
  const pay={key,action:'confirm',sku:'dawn',receipt},refund={...pay,action:'refund'};
  assert.equal(a.execute(pay).version,4);
  assert.equal(b.execute(pay).version,4);
  assert.equal(b.execute(refund).version,5);
  for(let i=0;i<10;i++){
    assert.equal(a.execute(pay).version,5);
    assert.equal(b.execute(refund).version,5);
  }
  assert.equal(reopen().execute(alias).version,5);
  const {DatabaseSync}=process.getBuiltinModule('node:sqlite');
  const db=new DatabaseSync(file,{readOnly:true});
  try{assert.equal(db.prepare('SELECT count(*) AS n FROM fixture_log').get().n,5);}
  finally{db.close();}
  const other=b.execute({action:'create'});
  assert.equal(b.execute({action:'restore',key:other.key}).version,1);
  assert.throws(()=>a.execute({...checkout,request:'third',minimum:6}),/failed validation/);
  assert.deepEqual(a.execute({key,action:'restore',minimum:5}).owned,[]);
});

test('changing a paid item and recomputing the public checksum cannot grant an entitlement',t=>{
  const {original:a,reopen,close,file}=temporary(t);
  const {key}=a.execute({action:'create'});
  const {receipt}=a.execute({key,action:'checkout',sku:'dawn',request:'first'}).history[0];
  a.execute({key,action:'confirm',sku:'dawn',receipt});
  close(a);
  const {DatabaseSync}=process.getBuiltinModule('node:sqlite');
  const db=new DatabaseSync(file);
  try{
    let hash='local-shop-v1';
    for(const row of db.prepare('SELECT n,body FROM fixture_log ORDER BY n').all()){
      const body=row.body.replace('"dawn"','"eclipse"');
      hash=createHash('sha256').update(hash+body).digest('hex');
      db.prepare('UPDATE fixture_log SET body=? WHERE n=?').run(body,row.n);
    }
    db.prepare('UPDATE fixture_head SET hash=?').run(hash);
  }finally{db.close();}
  const restored=reopen();
  assert.throws(()=>restored.execute({key,action:'restore'}),/failed validation/);
  assert.throws(()=>restored.execute({key,action:'refund',sku:'eclipse',receipt}),/failed validation/);
});

test('a retained checkpoint detects restoring an old but internally consistent pre-refund database',t=>{
  const {original:a,reopen,close,file}=temporary(t);
  const {key}=a.execute({action:'create'});
  const {receipt}=a.execute({key,action:'checkout',sku:'wildwood',request:'order'}).history[0];
  a.execute({key,action:'confirm',sku:'wildwood',receipt});
  close(a);
  const backup=readFileSync(file),b=reopen();
  const {version}=b.execute({key,action:'refund',sku:'wildwood',receipt});
  close(b);
  writeFileSync(file,backup);
  const restored=reopen();
  assert.throws(()=>restored.execute({key,action:'restore',minimum:version}),/failed validation/);
  assert.throws(()=>restored.execute({key,action:'confirm',sku:'wildwood',receipt,minimum:version}),/failed validation/);
});

test('legacy fixtures retain checksum-only recovery without claiming a verified version',t=>{
  const {original:a,reopen,close,file}=temporary(t);
  const {key}=a.execute({action:'create'});
  a.execute({key,action:'checkout',sku:'eclipse',request:'legacy'});
  close(a);
  const {DatabaseSync}=process.getBuiltinModule('node:sqlite');
  const db=new DatabaseSync(file);
  try{db.exec('DROP TABLE fixture_accounts; PRAGMA user_version=0;');}finally{db.close();}
  const b=reopen();
  const data=b.execute({key,action:'restore'});
  assert.equal(data.version,undefined);
  assert.equal(data.history[0].sku,'eclipse');
  assert.throws(()=>b.execute({key,action:'restore',minimum:1}),/failed validation/);
});
