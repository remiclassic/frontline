// Run independently of the game's browser suite with node --test server/checkSQLite.mjs.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { existsSync, mkdtempSync, rmdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

const sqlite=await import('node:sqlite').catch(error=>{
  if(error.code!=='ERR_UNKNOWN_BUILTIN_MODULE')throw error;
});
const {SQLiteLootStore}=sqlite?await import('./SQLiteLootStore.mjs'):{};
const options={skip:!sqlite&&'Requires node:sqlite'};
const row=(revision,credits)=>JSON.stringify({owner:'pine',revision,credits,history:['Hunt · Écho']});

function fixture(t) {
  const directory=mkdtempSync(join(tmpdir(),'frontlines-loot-'));
  const file=join(directory,'profiles.db');
  t.after(()=>{
    for(const suffix of ['','-shm','-wal','-journal'])if(existsSync(file+suffix))unlinkSync(file+suffix);
    rmdirSync(directory);
  });
  return file;
}

// Wait until both connections have read the same version before letting
// either writer proceed. Worker threads run their blocking SQL independently.
async function race(file,expected,versions) {
  const workers=versions.map(next=>new Worker(new URL(import.meta.url),{workerData:{file,next}}));
  try {
    const reads=await Promise.all(workers.map(w=>once(w,'message')));
    assert.deepEqual(reads,versions.map(()=>[expected]));
    const commits=workers.map(w=>once(w,'message'));
    workers.forEach(w=>w.postMessage('commit'));
    const results=(await Promise.all(commits)).map(([ok])=>ok);
    assert.equal(results.filter(Boolean).length,1);
    return versions[results.indexOf(true)];
  } finally {
    await Promise.all(workers.map(w=>w.terminate()));
  }
}

if(!isMainThread) {
  const db=new SQLiteLootStore(workerData.file);
  let committed;
  try {
    const expected=await db.read('pine');
    const ready=once(parentPort,'message');
    parentPort.postMessage(expected);
    await ready;
    committed=await db.compareAndSwap('pine',expected,workerData.next);
  } finally {
    db.close();
  }
  parentPort.postMessage(committed);
} else {
  test('records survive close and reopen and require the exact previous row',options,async t=>{
    const file=fixture(t), initial=row(0,200), after=row(1,150);
    const db=new SQLiteLootStore(file);
    try {
      assert.equal(await db.read('pine'),null);
      assert.equal(await db.compareAndSwap('pine',initial,after),false);
      assert.equal(await db.compareAndSwap('pine',null,initial),true);
      assert.equal(await db.compareAndSwap('pine',null,after),false);
      assert.equal(await db.compareAndSwap('pine',row(0,201),after),false);
      assert.equal(await db.compareAndSwap('pine',initial+' ',after),false);
      assert.equal(await db.compareAndSwap('oak',initial,after),false);
      assert.equal(await db.compareAndSwap('pine',initial,after),true);
    } finally { db.close(); }
    const reopened=new SQLiteLootStore(file);
    try {
      assert.equal(await reopened.read('pine'),after);
      assert.equal(await reopened.read('oak'),null);
      assert.equal(await reopened.compareAndSwap('pine',initial,row(1,0)),false);
    } finally { reopened.close(); }
  });

  test('only one writer can create or spend from a shared snapshot',options,async t=>{
    const file=fixture(t);
    const db=new SQLiteLootStore(file);
    try {
      const issued=await race(file,null,[row(0,200),row(0,210)]);
      assert.equal(await db.read('pine'),issued);
      const spent=await race(file,issued,[row(1,100),row(1,130)]);
      assert.equal(await db.read('pine'),spent);
      assert.equal(await db.compareAndSwap('pine',issued,row(1,50)),false);
    } finally { db.close(); }
  });
}
