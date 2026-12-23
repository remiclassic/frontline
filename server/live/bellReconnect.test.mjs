import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as turn} from 'node:timers/promises';
import {trackStory,waitForStory,beginBell,planBell} from './bellVisitors.mjs';
import {freshBell} from './generated/bell.mjs';

const seat=(owner,source='captain')=>({owner,source});
const read=(p,snapshot)=>waitForStory(p.owner,p.source).then(snapshot);

test('replacement seats wait for a Bell checkpoint and the visitor journal before identity reads',async()=>{
  const host=seat('host'),guest=seat('guest');
  guest.bell={...freshBell(),id:'04'};
  const party=[host,guest],room={bellHost:host,players:new Set(party)};
  const run=freshBell();
  beginBell(room,party,run);
  const plan=planBell(room,{...run,stage:'board'},party,0,true,'test');
  assert.deepEqual(plan.writes.map(w=>w.rpc),['finish_coop','store_bell']);
  const gate=Promise.withResolvers(),saved=[];
  const task=gate.promise.then(()=>saved.push(...plan.writes.map(w=>w.rpc)));
  assert.equal(trackStory(plan.people,task),task);
  const observed=[];
  const reads=party.map(p=>read(seat(p.owner),()=>observed.push([...saved])));
  // An unrelated owner or second Captain on this account need never wait.
  await Promise.all([waitForStory('host','other'),waitForStory('other','captain')]);
  await turn();
  assert.deepEqual(observed,[]);
  gate.resolve();
  await Promise.all(reads);
  assert.deepEqual(observed,[['finish_coop','store_bell'],['finish_coop','store_bell']]);
});

test('a reconnect during a study write also waits for a later overlapping Bell result',async()=>{
  const p=seat('shared'),study=Promise.withResolvers(),bell=Promise.withResolvers();
  const saved={};
  trackStory([p],study.promise.then(()=>{saved.answer='printers';}));
  let observed;
  const identity=read({...p},()=>{observed={...saved};});
  trackStory([{...p}],bell.promise.then(()=>{saved.chapter='09';}));
  study.resolve();
  await turn();
  assert.equal(observed,undefined);
  bell.resolve();
  await identity;
  assert.deepEqual(observed,{answer:'printers',chapter:'09'});
});

test('failed writes release readers, while retries still guard the same Captain after a seat leaves',async()=>{
  const p=seat('retry'),party=[p],first=Promise.withResolvers();
  const saved={id:'07'};
  const result=trackStory(party,first.promise);
  const identity=read({...p},()=>saved.id);
  party.length=0;
  first.reject(Error('service unavailable'));
  await assert.rejects(result,/service unavailable/);
  assert.equal(await identity,'07');
  const retry=Promise.withResolvers();
  trackStory([p],retry.promise.then(()=>{saved.id='08';}));
  let observed;
  const reconnect=read({...p},()=>{observed=saved.id;});
  await turn();
  assert.equal(observed,undefined);
  retry.resolve();
  await reconnect;
  assert.equal(observed,'08');
  saved.id='09';
  assert.equal(await read({...p},()=>saved.id),'09');
});
