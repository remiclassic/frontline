import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {Room} from './rules.mjs';
import {workerCount,workerLimit,launch,largeOccupied} from './squad.mjs';
function battle(prefix,mode,count){
  const room=new Room(prefix);
  for(let i=0;i<count;i++)room.add({id:prefix+i,ws:true,setup:{cls:'rifleman',squad:i%2}});
  room.queue(mode);
  for(let i=0;i<room.queueTicks;i++)room.step();
  return room;
}
async function until(ready,rooms=[]){
  const deadline=Date.now()+30000;
  while(!ready()){
    assert.ok(Date.now()<deadline,'Worker stalled');
    for(const r of rooms)r.step();
    await wait(33);
  }
}
test('independent battle clocks, reconnect, saturated admission, exit and replacement',{skip:workerLimit!==2},async()=>{
  const a=battle('Lake','duel',8),b=battle('Hill','wild',8),c=battle('Port','duel',2);
  try{
    assert.equal(workerCount(),2);assert.equal(c.field,undefined);
    assert.notEqual(a.id,b.id);
    await until(()=>a.tick>30&&b.tick>30&&a.phase==='play'&&b.phase==='play',[a,b,c]);
    for(const [room,key,other] of [[a,'Lake','Hill'],[b,'Hill','Lake']]){
      const rows=room.state().players;
      assert.equal(rows.filter(q=>q[0].startsWith(key)).length,8);
      assert.ok(!JSON.stringify(room.state()).includes('"'+other+'0"'));
    }
    assert.ok(b.state().pack);assert.ok(!a.state().pack);
    for(const p of a.players){p.ws=null;p.expires=Date.now()+120000;}
    await wait(150);a.step();await wait(300);
    const freeze=a.tick,initial=b.tick;
    await until(()=>b.tick>initial+20,[a,b,c]);
    assert.equal(a.tick,freeze);
    for(const p of a.players)p.ws=true;
    await until(()=>a.tick>freeze+12,[a,b,c]);
    const former=[...a.players][0];
    a.players.delete(former);new Room().add(former);
    former.mark=true;former.controls=[1,0,0,0,0,0,0,0];
    a.step();
    assert.equal(former.mark,true);assert.equal(former.controls[0],1);
    const next=b.tick;
    a.field.end();
    await until(()=>c.phase==='play'&&c.tick>12,[b,c]);
    assert.ok(b.tick>next);
    assert.equal(c.state().players[0][0],'Port0');
    console.log('Two matches RSS MiB',Math.round(process.memoryUsage().rss/1048576));
  }finally{
    for(const r of [a,b,c])r.field?.end();
    await until(()=>workerCount()===0);
  }
});

function queued(mode,op){
  const room=new Room();
  room.queue(mode,op);
  for(let i=0;i<2;i++)room.add({id:room.id+i,ws:true});
  return room;
}
function advance(room,n=room.queueTicks){
  for(let i=0;i<n;i++)room.step();
}

test('one large arena, one ordinary match and FIFO replacement through worker exit',{skip:workerLimit<2},async()=>{
  const configured=process.env.LARGE_MATCH_CAP;
  let Enabled;
  try{
    process.env.LARGE_MATCH_CAP='100';
    Enabled=(await import('./rules.mjs?pool-large')).Room;
  }finally{
    if(configured===undefined)delete process.env.LARGE_MATCH_CAP;
    else process.env.LARGE_MATCH_CAP=configured;
  }
  function arena(size){
    const room=new Enabled();
    for(let i=0;i<size;i++)room.add({id:room.id+i,ws:true,large:true});
    room.queue('duel',{large:size>8,arena:true,mode:'tdm',map:'dust'});
    return room;
  }
  const a=arena(100),b=arena(100),small=arena(8),late=arena(2);
  const arrivals=[];
  a.onArenaFrame=()=>arrivals.push([a.tick,a.field.players.length,a.phase]);
  let ordinaryFrames=0;
  small.onArenaFrame=()=>ordinaryFrames++;
  try{
    advance(a);advance(b);
    assert.ok(a.field&&largeOccupied());
    assert.equal(b.field,undefined);
    assert.throws(()=>launch(b),/Field occupied/);
    advance(small);advance(late);
    assert.ok(small.field);
    assert.equal(late.field,undefined);
    assert.equal(workerCount(),2);
    await until(()=>a.phase==='play'&&small.phase==='play'&&a.tick>=9,[a,small,b,late]);
    assert.deepEqual(arrivals.slice(0,3),[[3,100,'play'],[6,100,'play'],[9,100,'play']]);
    assert.equal(ordinaryFrames,0);
    assert.equal(a.state().players.length,100);
    a.field.end();
    assert.ok(largeOccupied());
    b.step();assert.equal(b.field,undefined);
    await until(()=>!largeOccupied());
    late.step();assert.equal(late.field,undefined);
    b.step();assert.ok(b.field);
    assert.equal(workerCount(),2);
  }finally{
    for(const room of [a,b,small,late])room.field?.end();
    await until(()=>workerCount()===0);
    assert.equal(largeOccupied(),false);
  }
});

test('a ready public operation keeps its turn ahead of later quick queues, even when stepped last',{skip:workerLimit>2},async()=>{
  const a=battle('a','duel',2),b=workerLimit===2?battle('b','duel',2):new Room();
  const first=queued('front',{mode:'conquest',map:'valley',seed:42}),second=queued('duel');
  try{
    advance(first);advance(second);
    assert.equal(first.field,undefined);
    assert.equal(first.state().tick,0);
    a.field.end();
    await until(()=>workerCount()===workerLimit-1);
    // A later fast queue is polled first. It must not steal the released slot.
    advance(second);
    assert.equal(!!second.field,false);
    first.step();
    assert.ok(first.field);
    assert.equal(first.state().tick,first.queueTicks);
    assert.equal(workerCount(),workerLimit);
  }finally{
    for(const r of [a,b,first,second]){r.field?.end();r.phase='camp';}
    await until(()=>workerCount()===0);
  }
});

test('stale, cancelled and disconnected ready queues cannot block the next eligible match',{skip:workerLimit>2},async()=>{
  const a=battle('a','duel',2),b=workerLimit===2?battle('b','duel',2):new Room();
  const empty=queued('duel'),cancel=queued('duel'),offline=queued('wild'),next=queued('duel');
  try{
    for(const r of [empty,cancel,offline,next])advance(r);
    empty.players.clear();
    cancel.phase='camp';
    for(const p of offline.players){p.ws=null;p.expires=Date.now()+120000;}
    a.field.end();
    await until(()=>workerCount()===workerLimit-1);
    next.step();
    assert.ok(next.field);
    assert.equal(workerCount(),workerLimit);
  }finally{
    for(const r of [a,b,empty,cancel,offline,next]){r.field?.end();r.phase='camp';}
    await until(()=>workerCount()===0);
  }
});

test('disconnect during map construction cannot start a one-sided battle',async()=>{
  const room=queued('duel');
  try{
    advance(room);
    assert.ok(room.field);
    const p=room.online[1];p.ws=null;p.expires=Date.now()+120000;
    room.step();
    assert.equal(!!room.field,false);
    assert.equal(room.phase,'queue');
    assert.equal(room.tick,0);
    await until(()=>workerCount()===0);
    p.ws=true;
    advance(room);
    await until(()=>room.phase==='play',[room]);
    assert.deepEqual(room.state().players.map(q=>q[4]),[0,1]);
  }finally{
    room.field?.end();
    await until(()=>workerCount()===0);
  }
});

test('first worker frame revalidates the frozen roster even before another host tick',async()=>{
  const room=queued('duel');
  try{
    room.add({id:'third',ws:true});
    advance(room);
    assert.ok(room.field);
    const departed=room.online[1];
    room.players.delete(departed);
    new Room().add(departed);
    await until(()=>room.phase==='play'||!room.field);
    assert.equal(room.phase,'queue');
    assert.equal(room.tick,0);
    assert.equal(room.field,undefined);
    await until(()=>workerCount()===0);
  }finally{
    room.field?.end();
    await until(()=>workerCount()===0);
  }
});
