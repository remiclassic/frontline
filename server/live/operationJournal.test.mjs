import {test} from 'node:test';
import assert from 'node:assert/strict';
import {settleOperation,waitForJournal} from './operationJournal.mjs';

const route='riverline';
const chapter=index=>({id:route,index,supplies:index*100,reserves:index?10:0});
function setup(){
  const room={op:{chapter:chapter(1)},next:{chapter:chapter(2)},winner:0,players:new Set()};
  const seat=(owner,prior)=>{
    const p={room,owner,source:owner,checkpoints:new Map([[route,prior]])};
    room.players.add(p);
    return p;
  };
  const sent=[],requests=[];
  const service={send:(p,m)=>sent.push([p.owner,m.t]),request:async(_,opts)=>{
    requests.push(JSON.parse(opts.body));
    return {ok:true};
  }};
  return {room,seat,sent,requests,service};
}
test('mixed operation party earns the same battle while preserving separate resumable missions',async()=>{
  const {room,seat,requests,sent,service}=setup();
  const party=[seat('leader',chapter(1)),seat('guest',chapter(1)),seat('fresh',null),
    seat('behind',chapter(0)),seat('ahead',chapter(3)),seat('left',chapter(1))];
  room.players.delete(party[5]);
  await settleOperation(room,party,service);
  assert.equal(requests.length,4);
  assert.equal(sent.length,5);
  assert.ok(requests.every(r=>r.step===1&&r.victory&&r.route_id===route));
  assert.deepEqual(party.map(p=>p.checkpoints.get(route)?.index),[2,2,undefined,0,3,1]);
  assert.deepEqual(requests.find(r=>r.destination?.index===2).party.map(p=>p.owner),['leader','guest']);
});
test('continuation waits for delayed checkpoint writes without consuming the wrong mission',async()=>{
  const {room,seat,requests,service}=setup();
  const player=seat('a',chapter(1));
  let release;
  const wait=new Promise(resolve=>{release=resolve;});
  const request=service.request;
  service.request=async(...args)=>{await wait;return request(...args);};
  const first=settleOperation(room,[player],service);
  room.op=room.next;
  room.next={chapter:chapter(3)};
  const second=settleOperation(room,[player],service);
  room.op=room.next;
  room.next=null;
  release();
  await Promise.all([first,second]);
  assert.deepEqual(requests.map(r=>[r.step,r.destination.index]),[[1,2],[2,3]]);
  assert.deepEqual(player.checkpoints.get(route),chapter(3));
});
test('a matching party can start together, retry losses and finish without phantom checkpoints',async()=>{
  const {room,seat,requests,service}=setup();
  const party=[seat('a',null),seat('b',null)];
  room.op={chapter:chapter(0)};
  room.next={chapter:chapter(0)};
  room.winner=1;
  await settleOperation(room,party,service);
  assert.equal(requests[0].victory,false);
  assert.equal(requests[0].destination.index,0);
  room.winner=0;
  room.next=null;
  await settleOperation(room,party,service);
  assert.equal(requests[1].destination,null);
});
test('same mission preserves distinct reserves, supplies and decisions even on a finale',async()=>{
  const {room,seat,service,sent}=setup();
  const start={...chapter(1),choices:{press:'printers',basin:'orchard'}};
  room.op.chapter=start;
  room.next=null;
  const guests=[{...start,reserves:99},{...start,supplies:0},{...start,choices:{press:'millwrights'}},
    {...start,choices:{press:'printers'}},chapter(1)];
  const players=guests.map((prior,i)=>seat(String(i),prior));
  const matched=seat('matched',{...start,choices:{basin:'orchard',press:'printers'}});
  const task=settleOperation(room,[matched,...players],service);
  room.op.chapter.choices.press='changed while waiting';
  await task;
  assert.equal(matched.checkpoints.get(route),null);
  assert.deepEqual(players.map(p=>p.checkpoints.get(route)),guests);
  assert.equal(sent.length,6);
});
test('a fresh visitor cannot inherit an opening mission retry with carry-over',async()=>{
  const {room,seat,service,requests}=setup();
  room.op.chapter={...chapter(0),reserves:50};
  await settleOperation(room,[seat('visitor',null)],service);
  assert.equal(requests[0].destination,null);
  assert.equal(requests[0].victory,true);
});
test('a fresh private Bell-fields party only carries forward matching personal decisions',async()=>{
  const {room,seat,service,requests}=setup();
  const id='bell-fields',choices={train:'printers',basin:'orchard'};
  room.op.chapter={...chapter(0),id,choices};
  room.next.chapter={...chapter(1),id,choices};
  const party=[seat('host'),seat('matching'),seat('different'),seat('blank')];
  party[0].book=party[1].book={'08':'printers','16':'orchard'};
  party[2].book={'08':'printers','16':'rail'};
  party[3].book={};
  await settleOperation(room,party,service);
  assert.deepEqual(party.map(p=>p.checkpoints.get(id)),[room.next.chapter,room.next.chapter,null,null]);
  assert.equal(requests.flatMap(r=>r.party).length,4);
  assert.ok(requests.every(r=>r.victory));
});
test('reconnected Captain waits for pending save and preserves its branch on a divergent replay',async()=>{
  const {room,seat,service,requests}=setup();
  const original=seat('a',chapter(1));
  let release;
  const wait=new Promise(resolve=>{release=resolve;});
  const request=service.request;
  service.request=async(...args)=>{await wait;return request(...args);};
  const first=settleOperation(room,[original],service);
  room.players.delete(original);
  const returning=seat('a',chapter(1));
  original.checkpoints.set('other',{index:1});
  returning.checkpoints.set('other',{index:4});
  room.next={chapter:chapter(3)};
  const second=settleOperation(room,[returning],service);
  release();
  await Promise.all([first,second]);
  assert.deepEqual(requests.map(r=>r.destination.index),[2,2]);
  assert.deepEqual(returning.checkpoints.get(route),chapter(2));
  assert.deepEqual(returning.checkpoints.get('other'),{index:4});
  assert.ok(requests[0].finished<requests[1].finished);
});
test('identity waits only for this Captain, then a fresh database read wins over any retired seat',async()=>{
  const {room,seat,service}=setup();
  let release;
  const wait=new Promise(resolve=>{release=resolve;});
  const request=service.request;
  service.request=async(...args)=>{await wait;return request(...args);};
  const first=settleOperation(room,[seat('a',chapter(1))],service);
  let read=false;
  const reconnect=waitForJournal('a','a').then(()=>{read=true;});
  await waitForJournal('a','other');
  assert.equal(read,false);
  release();
  await Promise.all([first,reconnect]);
  assert.equal(read,true);
  const fresh=seat('a',chapter(4));
  await settleOperation(room,[fresh],service);
  assert.deepEqual(fresh.checkpoints.get(route),chapter(4));
});
