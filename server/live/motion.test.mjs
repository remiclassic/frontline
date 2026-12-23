import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {createDecoder,arenaPose,patchRows,compactRows} from './delta.mjs';
import {broadcast} from './broadcast.mjs';
import {squadFrame} from './rules.mjs';

test('compact motion preserves unrounded numbers, nested removals and new empty lists',()=>{
  const row=Array(31).fill(0);
  row[0]='captain';row[1]=1.01;row[2]=-1.54;
  row[30]={ready:{aid:4},gait:{mode:'run',roll:true},notice:'before',extra:[1]};
  const next=row.slice();
  next[1]=Math.PI;next[2]=.04;
  next[30]={ready:{},gait:{mode:'walk'},extra:[]};
  const changes=patchRows([row],[next],true),decode=createDecoder();
  decode({t:'state',serial:1,players:[row]});
  const frame=decode({t:'state',serial:2,base:1,...compactRows([row],changes)});
  assert.deepEqual(frame.players,[next]);
  assert.equal(row[30].notice,'before');
});

test('a failed socket cannot interrupt another player or advance the broken baseline',()=>{
  const received=[];
  let terminated=false;
  const broken={readyState:1,bufferedAmount:0,send(){throw Error('closed')},terminate(){terminated=true}};
  const ok={readyState:1,bufferedAmount:0,send(data){received.push(JSON.parse(data))}};
  const room={online:[{ws:broken,delta:true},{ws:ok,delta:true}],
    state:()=>({t:'state',phase:'play',players:[['p',1]]})};
  assert.equal(broadcast(room).sent,1);
  assert.ok(terminated);
  broken.send=ok.send;
  assert.equal(broadcast(room).sent,2);
  assert.ok(received[1].players);
  assert.ok(received[2].changes);
});

test('large movement, combat and effect history round trip on both teams across gaps and keyframes',()=>{
  function client(id,motion=true){
    const decode=createDecoder(),p={id,motion,delta:true,nested:true,gzip:true};
    p.ws={readyState:1,bufferedAmount:0,send(data,{binary}){
      const wire=JSON.parse(binary?gunzipSync(data):data);
      p.full=!!wire.players;p.shifts=!!wire.shifts;p.keep=wire.keep;
      p.latest=decode(wire);
    }};
    return p;
  }
  const a=client('0'),b=client('99'),old=client('1',false);
  let tick=0,source;
  const room={online:[a,b,old],op:{large:true},state:()=>({...source})};
  const frames=[];
  for(;tick<70;tick++){
    const players=Array.from({length:100},(_,i)=>{
      const r=Array(31).fill(0);
      r[0]=String(i);r[1]=(tick-80+i)/100;r[2]=i===1?tick:0;
      r[3]=i===0?Math.PI:0;r[4]=i>=50?1:0;r[11]=40;r[12]=tick;
      r[30]={notice:'team only',suppress:.123456,gait:tick%2?{mode:'walk',slide:1}:{mode:'run'}};
      return r;
    });
    const shots=tick===15?[]:[[tick,0],[tick+1,0]];
    source={t:'state',phase:'play',mode:'duel',players,tick,fx:{shots}};
    b.ws.bufferedAmount=tick===5?40000:0;
    broadcast(room);
    for(const p of room.online){
      if(p.ws.bufferedAmount)continue;
      const expected=squadFrame({...source,players:players.map(arenaPose)},+p.id>=50?1:0);
      assert.deepEqual(p.latest.players,expected.players);
      assert.deepEqual(p.latest.fx,expected.fx);
      assert.equal(p.shifts,p.motion&&tick>0&&!(p===b&&tick===6));
    }
    if(tick===6)assert.ok(b.full);
    if(tick===29)assert.ok(old.full&&!a.full);
    if(tick===16)assert.equal(a.keep,undefined);
    if(tick===45)assert.equal(a.keep,1);
    assert.equal(players[0][30].suppress,.123456);
    frames.push(a.latest);
  }
  assert.equal(frames[0].players[0][1],-.8);
  assert.deepEqual(frames[0].players[1][30].gait,{mode:'run'});
  assert.deepEqual(frames[0].fx.shots,[[0,0],[1,0]]);
});
