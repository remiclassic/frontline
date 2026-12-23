import test from 'node:test';
import assert from 'node:assert/strict';
import {battlefield} from './generated/field.mjs';
import {CAP,HZ,LARGE_CAP,largeMaps,Room} from './rules.mjs';

const seats=n=>Array.from({length:n},(_,i)=>({id:'p'+i,ws:true,last:0,large:true,setup:{cls:'rifleman'}}));

test('large queues are an opt-in, public-only exception to the normal eight seats',async()=>{
  assert.equal(CAP,8);
  assert.ok(LARGE_CAP>=8&&LARGE_CAP<=100);
  const room=new Room();
  const all=seats(100);
  all.forEach(p=>room.add(p));
  const op={large:true,map:'dust',mode:'tdm',arena:true};
  room.queue('duel',op);
  assert.equal(room.queueTicks,30*HZ);
  assert.equal(room.readyForField,LARGE_CAP===100);
  const original=process.env.LARGE_MATCH_CAP;
  try{
    process.env.LARGE_MATCH_CAP='100';
    const {Room:Enabled}=await import('./rules.mjs?large=enabled');
    const trial=new Enabled();
    seats(100).forEach(p=>trial.add(p));
    trial.queue('duel',op);
    assert.equal(trial.readyForField,true);
    const p=trial.online[1];
    p.large=false;
    assert.equal(trial.readyForField,false);
    p.large=true;
    trial.code='private';assert.equal(trial.readyForField,false);trial.code='';
    trial.queue('wild',op);assert.equal(trial.readyForField,false);
    trial.queue('duel',{...op,map:'frost'});assert.equal(trial.readyForField,false);
    trial.queue('duel',op);
    trial.add({id:'overflow',large:true,ws:true});
    assert.equal(trial.readyForField,false);
    process.env.LARGE_MATCH_CAP='101';
    assert.equal((await import('./rules.mjs?large=invalid')).LARGE_CAP,8);
  }finally{
    if(original===undefined)delete process.env.LARGE_MATCH_CAP;
    else process.env.LARGE_MATCH_CAP=original;
  }
});

for(const map of largeMaps)test('100 independent human controls on '+map,()=>{
  const players=seats(100);
  const sim=battlefield(players,true,undefined,true,false,map);
  try{
    const m=sim.match;
    assert.equal(m.soldiers.length,100);
    const lead=m.player;
    m.player=m.teams[0][0];m.rallyCd=7;
    m.player=m.teams[1][0];assert.equal(m.rallyCd,0);
    m.player=lead;
    const roster=sim.view();
    assert.equal(new Set(roster.map(q=>q[0])).size,100);
    assert.equal(new Set(roster.map(q=>q[1]+','+q[2])).size,100);
    for(const team of [0,1]){
      assert.equal(m.teams[team].length,50);
      for(const s of m.teams[team]){
        assert.ok(s.isPlayer&&!s.ai);
        assert.ok(!m.nav.isBlocked(s.pos.x,s.pos.z));
        assert.ok(m.squadMembers(team,s.squad).length<=9);
      }
    }
    const moved=new Set();
    for(let t=1;t<=48;t++){
      players.forEach((s,i)=>{
        s.controls=[1,0,5,i/100,.4,0,0,0];
        s.last=t;
      });
      sim.step(t);
      for(const [i,s] of m.soldiers.entries())if(Math.abs(s.pos.z-roster[i][2])>.05)moved.add(i);
    }
    assert.equal(moved.size,100);
    for(const [i,s] of m.soldiers.entries()){
      assert.ok(s.lastShotT>0,'failed to fire '+i);
      assert.ok(s.slot.ammo<s.slot.def.mag);
      assert.equal(s.state,'alive');
      assert.ok(!s.swimming);
    }
    const final=m.soldiers[99];
    players[99].ws=null;players[99].reserved=true;
    final.hp=53;final.lastHurtT=m.time;sim.step(49);
    players[99].ws=true;sim.step(50);
    assert.equal(final.hp,53);
    assert.equal(sim.view()[99][0],'p99');
    assert.equal(final.team,1);
  }finally{sim.dispose();}
});

test('unvalidated large arena layouts fail before terrain creation',()=>{
  assert.throws(()=>battlefield(seats(101),true,undefined,true,false,'dust'),/Unsupported large/);
  assert.throws(()=>battlefield(seats(100),true,undefined,true,true,'dust'),/Unsupported large/);
  assert.throws(()=>battlefield(seats(100),true,undefined,true,false,'iron'),/Unsupported large/);
});

test('large arena contextual inputs still drag, carry, release and revive a teammate',()=>{
  const players=seats(100);
  players[99].setup.cls='medic';
  const sim=battlefield(players,true,undefined,true,false,'valley');
  try{
    const m=sim.match,medic=m.soldiers[99],patient=m.soldiers[98];
    // A fixed downed teammate, close enough for all three interactions.
    patient.pos.copy(medic.pos);patient.pos.x-=.9;
    patient.state='down';patient.downT=25;patient.lastHurtT=m.time;
    let tick=0;
    const input=(held=0,edge=0)=>{
      players[99].last=++tick;
      players[99].controls=[held,edge,0,Math.PI/2,0,0,0,0];
      sim.step(tick);
    };
    input();input(0,1<<13);
    assert.equal(medic.dragging===patient,true);
    input(0,1<<11);assert.equal(medic.carrying,true);
    input(0,1<<13);assert.ok(!medic.dragging);
    input(1<<10);assert.equal(sim.view()[99][30].remoteUsing,true);
    input();assert.equal(sim.view()[99][30].remoteUsing,false);
    for(let i=0;i<50;i++)input(1<<10);
    assert.equal(patient.state,'alive');
  }finally{sim.dispose();}
});
