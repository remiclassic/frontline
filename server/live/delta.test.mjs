import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDecoder} from './delta.mjs';
import {broadcast} from './broadcast.mjs';
import {gunzipSync} from 'node:zlib';

test('slow, returning and legacy clients reconstruct identical frames without mutating history',()=>{
  let tick=0;
  const packets=[];
  function peer(delta){
    const decode=createDecoder();
    const frames=[];
    const ws={readyState:1,bufferedAmount:0,send(data,{binary}){
      const value=JSON.parse(binary?gunzipSync(data):data);
      packets.push(!!value.changes);
      frames.push(decode(value));
    }};
    return {delta,gzip:true,ws,frames};
  }
  const a=peer(true),b=peer(true),old=peer(false);
  const room={online:[a,b,old],state:()=>({t:'state',phase:'play',players:[['a',tick,{action:[tick]},'x'.repeat(1500)]]})};
  for(;tick<65;tick++){
    b.ws.bufferedAmount=tick===7?50000:0;
    broadcast(room);
    for(const p of room.online)if(!p.ws.bufferedAmount)assert.deepEqual(p.frames.at(-1).players,room.state().players);
    if(tick===8)assert.deepEqual(packets.slice(-3),[true,false,false]);
    if(tick===29)assert.deepEqual(packets.slice(-3),[false,false,false]);
  }
  assert.equal(a.frames[0].players[0][1],0);
  assert.throws(()=>createDecoder()({t:'state',base:10,changes:[]}));
});

test('opposing clients receive private full and delta poses, retaining movement and weapon effects',()=>{
  function peer(id,delta){
    const decode=createDecoder(),frames=[],patches=[];
    const ws={readyState:1,bufferedAmount:0,send(data,{binary}){
      const value=JSON.parse(binary?gunzipSync(data):data);
      patches.push(!!value.changes);
      frames.push(decode(value));
    }};
    return {id,ws,delta,gzip:true,frames,patches};
  }
  const a=peer('a',true),b=peer('b',true),legacy=peer('c',false);
  a.nested=true;
  const other=peer('d',true);
  let tick=0;
  function pose(id,team){
    const row=Array(31).fill(0);
    row[0]=id;row[4]=team;row[6]=tick;row[10]='alive';row[11]=84-tick;
    row[12]=20-tick;row[16]=team;row[17]=2;row[18]=77;
    row[30]={ready:{bandage:3},notice:'private'+id,wounds:1+tick,hpLost:16+tick,aimWeight:.9,gait:{slide:tick},padding:'x'.repeat(1024)};
    if(tick===4)delete row[30].notice;
    return row;
  }
  const room={online:[a,b,legacy,other],state:()=>({t:'state',phase:'play',mode:'wild',
    players:[pose('a',0),pose('b',1),pose('c',0),pose('d',0)]})};
  for(;tick<10;tick++){
    a.ws.bufferedAmount=tick===5?45000:0;
    broadcast(room);
    for(const p of room.online){
      if(p.ws.bufferedAmount)continue;
      const frame=p.frames.at(-1);
      const mine=frame.players.find(q=>q[0]===p.id);
      assert.equal(mine[11],84-tick);
      assert.deepEqual([mine[30].wounds,mine[30].hpLost],[1+tick,16+tick]);
      assert.equal(mine[30].notice,tick===4?undefined:'private'+p.id);
      const enemy=frame.players.find(q=>q[4]!==mine[4]);
      assert.deepEqual([enemy[11],enemy[12],enemy[18]],[100,0,0]);
      assert.equal('wounds' in enemy[30] || 'hpLost' in enemy[30],false);
      assert.equal(enemy[30].ready,undefined);
      assert.equal(enemy[30].notice,undefined);
      assert.deepEqual([enemy[6],enemy[17],enemy[30].gait.slide,enemy[30].aimWeight],[tick,2,tick,.9]);
      assert.equal(p.patches.at(-1),p.delta&&tick>0&&!(tick===6&&p===a));
    }
    if(!a.ws.bufferedAmount)assert.deepEqual(a.frames.at(-1).players,legacy.frames.at(-1).players,'same-team pose mismatch');
  }
});
