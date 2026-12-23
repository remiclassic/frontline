import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {broadcast} from './broadcast.mjs';
import {createDecoder} from './delta.mjs';
import {squadFrame} from './rules.mjs';

// Virtual time keeps this repeatable. TCP preserves packet order, so variable
// delay changes delivery cadence but cannot move a later frame ahead of a stall.
function pose(id,team,t){
  const row=Array(31).fill(0);
  row[0]=id;row[1]=t/4;row[2]=Math.sin(t);row[4]=team;
  row[10]='alive';row[11]=60+t%30;row[12]=t%30;row[16]=team;row[17]=t%4;
  row[30]={gait:{slide:t%4===0,travelForward:t/8},notice:t%5===0?'ready':undefined,
    ready:{echo:t+15},duty:t%7<4?{key:'repair',progress:(t%7)/4}:undefined,
    padded:'x'.repeat(1100)};
  return row;
}

function peer(id,delta,nested){
  const queue=[],frames=[],packets=[];
  const decode=createDecoder();
  let due=0;
  const ws={readyState:1,bufferedAmount:0,send(data,{binary}){
    const wire=JSON.parse(binary?gunzipSync(data):data);
    const t=wire.serial;
    const delay=[0,80,120,10,270,2,30,350][t%8];
    due=Math.max(due,t*67+delay);
    queue.push({wire,due});packets.push({wire,binary,base:wire.base,changes:wire.changes});
  }};
  return {id,ws,delta,nested,gzip:true,frames,packets,flush(now){
    while(queue.length&&queue[0].due<=now)frames.push(decode(queue.shift().wire));
  }};
}

test('ordered jitter, consecutive skipped sends and reconnect restore exact legacy, v1 and v2 poses',()=>{
  const peers=[peer('a',false,false),peer('b',true,false),peer('c',true,true),peer('d',true,true)];
  const ids=peers.map(p=>p.id);
  const expected=new Map(),retired=[];
  let serial=0;
  const room={online:peers,state:()=>({t:'state',phase:'play',mode:'duel',tick:serial*2,
    players:ids.map((id,i)=>pose(id,i===3?1:0,serial))})};
  let pooled=false;
  for(serial=1;serial<=120;serial++){
    if(serial===73){
      retired.push(peers[2]);
      peers[2]=peer('c',true,true);
    }
    const skip=(serial>=8&&serial<=14)||serial===28||serial===29||serial===30||serial===64||serial===103;
    for(const p of peers)p.ws.bufferedAmount=skip&&p.id!=='d'?32768:0;
    const {sent}=broadcast(room);
    assert.equal(sent,skip?1:4);
    expected.set(serial,[0,1].map(team=>JSON.stringify(squadFrame(room.state(),team).players)));
    for(const p of peers){
      const n=p.frames.length;
      p.flush(serial*67);
      if(p.frames.length-n>=3)pooled=true;
    }
  }
  assert.ok(pooled,'virtual jitter must release batched frames');
  for(const p of [...retired,...peers]){
    p.flush(Infinity);
    assert.ok(p.packets.some(q=>q.binary));
    let prior=0,hasNested=false,hasDelta=false;
    for(const [i,f] of p.frames.entries()){
      const packet=p.packets[i];
      assert.ok(f.serial>prior);
      const baseline=!p.delta||!prior||prior+1!==f.serial||f.serial%30===0;
      assert.equal(packet.base,baseline?undefined:prior);
      hasDelta ||= !!packet.changes;
      hasNested ||= !!packet.changes?.some(row=>row.some((n,j)=>j%2===1&&n<0));
      // Compare even the oldest frame after recovery to detect history mutation.
      assert.deepEqual(f.players,JSON.parse(expected.get(f.serial)[p.id==='d'?1:0]));
      prior=f.serial;
    }
    assert.equal(hasNested,p.nested);
    assert.equal(hasDelta,p.delta);
    assert.equal(prior,retired.includes(p)?72:120);
  }
});

test('a client missing its delta baseline rejects partial poses and recovers on a full snapshot',()=>{
  for(const nested of [false,true]){
    const p=peer('a',true,nested);
    let serial=0;
    const room={online:[p],state:()=>({t:'state',phase:'play',players:[pose('a',0,serial)]})};
    const decode=createDecoder();
    for(serial=1;serial<=31;serial++){
      broadcast(room);
      const {wire:packet}=p.packets.at(-1);
      if(serial===11)continue;
      if(serial>11&&serial<30)assert.throws(()=>decode(packet),/Missing player snapshot/);
      else assert.deepEqual(decode(packet).players,JSON.parse(JSON.stringify(room.state().players)));
    }
  }
});
