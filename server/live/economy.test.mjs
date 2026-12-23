import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {officialLocker,reconcile} from './economy.mjs';
const captain='1'.repeat(32);
const current=()=>({revision:2,xp:125,scrap:6,items:[{id:randomUUID(),kind:'armor',slot:'boots',origin:'lantern/1'}],
  materials:{hide:0,horn:0,crystal:0},equipped:{}});
const active=async()=>true;
test('official locker retries lost acknowledgments with the exact original receipt',async()=>{
  const state=current(),id=state.items[0].id,calls=[];
  const locker=officialLocker(captain,async(name,args)=>{
    calls.push({name,args:structuredClone(args)});
    if(calls.length===1)throw Error('lost acknowledgement');
    return {data:{...state,revision:3,equipped:{boots:id}}};
  },active);
  assert.equal((await locker.change(state,'equip',id)).equipped.boots,id);
  assert.equal(calls.length,2);assert.deepEqual(calls[0],calls[1]);
  assert.equal(calls[0].name,'official_change');
  assert.deepEqual(Object.keys(calls[0].args).sort(),['p_action','p_captain','p_expected','p_request','p_value']);
});
test('no borrowed gear, offline claims, stale device writes or account-switch results',async()=>{
  let count=0;
  const state=current(),locker=officialLocker(captain,async()=>{
    count++;return {error:{message:'Stale locker'}};
  },active);
  await assert.rejects(locker.change(state,'equip',randomUUID()),/Invalid locker/);
  await assert.rejects(locker.change(state,'win','ninth-bell/2'),/Invalid locker/);
  await assert.rejects(locker.change(state,'craft','coin'),/Invalid locker/);
  assert.equal(count,0);
  await assert.rejects(locker.change(state,'craft','head'),/another device/);
  assert.equal(count,1);
  let signedIn=true;
  const switching=officialLocker(captain,async()=>{signedIn=false;return {data:state};},async()=>signedIn);
  await assert.rejects(switching.load(),/Captain changed/);
});
test('inconsistent equipment and duplicate identifiers are rejected before display',()=>{
  const s=current();
  assert.throws(()=>reconcile({...s,equipped:{head:s.items[0].id}}),/inconsistent/);
  assert.throws(()=>reconcile({...s,items:[...s.items,...s.items]}),/inconsistent/);
  assert.throws(()=>reconcile({...s,scrap:-1}),/inconsistent/);
  assert.equal(reconcile(s),s);
});
