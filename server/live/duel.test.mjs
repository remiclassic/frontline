import test from 'node:test';
import assert from 'node:assert/strict';
import {battlefield} from './generated/field.mjs';
import {Room} from './rules.mjs';

function duel(count,run){
  const seats=Array.from({length:count},(_,i)=>({id:'player'+i,ws:true,last:0,setup:{cls:i===1?'medic':'rifleman',squad:1}}));
  const sim=battlefield(seats,true,undefined,true);
  try{run(sim,seats,sim.match.soldiers);}
  finally{sim.dispose();}
}

test('duel seats face opposing Captains with the same controller and respawn rules',()=>duel(2,(sim,seats,[a,b])=>{
  assert.deepEqual(sim.view().map(row=>[row[0],row[4],row[13],row[16]]),[
    ['player0',0,'rifleman',0],['player1',1,'medic',1]
  ]);
  for(const p of seats)p.controls=[0,0,0,.4,0,0,0,0];
  sim.step(1);
  for(const s of [a,b])assert.ok(Math.abs(s.yaw-.4)<.01);
  // Fire through both real input paths, including the second team's controller.
  let tick=1;
  function shoot(i,shooter,target){
    for(let j=0;j<100;j++)sim.step(++tick);
    target.pos.copy(shooter.pos);target.pos.z-=2;
    for(let j=0;j<100&&target.state==='alive';j++){
      seats[i].controls=[0,0,5,0,0,0,0,0];
      seats[i].last=++tick;sim.step(tick);
    }
    seats[i].controls=undefined;
    assert.ok(sim.fx().shots.some(shot=>shot[2]===i));
    assert.notEqual(target.state,'alive');
    for(let j=0;j<600;j++)sim.step(++tick);
    return sim.step(++tick);
  }
  assert.deepEqual(shoot(1,b,a),[0,1]);
  assert.deepEqual(shoot(0,a,b),[1,1]);
  for(const s of [a,b])assert.equal(s.state,'alive');
  seats[1].ws=null;
  assert.deepEqual(sim.step(++tick),[1,1]);
}));

test('odd duel uses one AI and isolates opposing squads',()=>duel(3,(sim,seats,soldiers)=>{
  assert.deepEqual(sim.view().map(row=>[row[0],row[4],row[16]]),[
    ['player0',0,0],['player1',0,0],['player2',1,1],['bot3',1,1]
  ]);
  assert.ok(soldiers[3].ai);
  sim.step(1);
  assert.deepEqual(sim.match.squad.map(s=>s.team),[0,0]);
}));

test('duel queue requires both sides present, validates controls and launches balanced worker',async()=>{
  const room=new Room();
  for(let i=0;i<8;i++)room.add({id:'p'+i,ws:true});
  room.queue('duel',{arena:true,map:'frost',mode:'tdm',seed:0});
  assert.equal(room.state().arena,'frost');
  assert.equal(room.queueTicks,150);
  const last=room.online.at(-1);
  last.ws=null;
  for(let i=0;i<room.queueTicks;i++)room.step();
  assert.equal(room.tick,0);
  last.ws=true;
  for(let i=0;i<room.queueTicks;i++)room.step();
  try{
    assert.deepEqual(room.online.map(p=>p.team),[0,0,0,0,1,1,1,1]);
    const until=Date.now()+15000;
    while(room.phase==='queue'&&Date.now()<until)await new Promise(resolve=>setTimeout(resolve,30));
    assert.equal(room.phase,'play');
    assert.equal(room.state().arena,'frost');
    assert.equal(room.state().world,undefined);
    assert.deepEqual(room.field.players.map(row=>[row[0],row[4]]),room.online.map(p=>[p.id,p.team]));
    room.input(last,{controls:[0,0,0,Infinity,0,0,0,0]});
    assert.equal(last.controls,null);
    room.input(last,{controls:[0,0,0,1,20,30,0,0]});
    assert.deepEqual(last.controls,[0,0,0,1,1.5,1,0,0]);
    for(const p of room.players){p.ws=null;p.expires=Date.now()+60000;}
    room.step();
    await new Promise(resolve=>setTimeout(resolve,250));
    const paused=room.tick;
    await new Promise(resolve=>setTimeout(resolve,250));
    assert.equal(room.tick,paused);
    last.ws=true;room.step();
    const resume=Date.now()+3000;
    while(room.tick===paused&&Date.now()<resume)await new Promise(resolve=>setTimeout(resolve,50));
    assert.ok(room.tick>paused);
  }finally{room.field?.end();}
});

test('wild pack targets either side, awards one point per kill and replenishes',()=>{
  const seats=['a','b'].map(id=>({id,ws:true,last:0}));
  const sim=battlefield(seats,true,undefined,true,true);
  try{
    sim.step(1);
    const d=sim.match.arenaWild;
    const before=sim.pack();
    assert.equal(before.length,3);
    const beast=d.beasts[0];
    for(const s of sim.match.soldiers){
      beast.pos.copy(s.pos);beast.pos.x+=2;
      d.sense(beast);
      assert.equal(beast.prey,s);
    }
    const [a,b]=sim.match.soldiers;
    d.blast(b,beast.pos.x,beast.pos.y+beast.spec.height,beast.pos.z,1,999);
    assert.equal(beast.hp,0);
    d.hit(a,999,beast.uid*4);
    assert.deepEqual(sim.step(2),[0,1]);
    d.hit(a,999,d.beasts[1].uid*4+3);
    assert.deepEqual(sim.step(3),[1,1]);
    for(let tick=4;tick<=150;tick++)sim.step(tick);
    assert.ok(sim.pack().some(row=>row.uid>3));
    assert.ok(!sim.pack().some(row=>row.uid===before[0].uid));
  }finally{sim.dispose();}
});

test('two pilots independently guard, chain and execute using only network input',()=>duel(2,(sim,seats,[a,b])=>{
  let tick=0;
  const frame=(x=0,y=0)=>{
    for(const [i,button] of [x,y].entries()){
      seats[i].controls=[0,0,button,i?Math.PI:0,0,0,0,0];
      seats[i].last=tick+1;
    }
    sim.step(++tick);
    return sim.view();
  };
  for(let n=0;n<105;n++)frame();
  b.pos.copy(a.pos);b.pos.z-=1.35;
  const rifles=[a.slot,b.slot],ammo=rifles.map(slot=>slot.ammo);
  frame(8,8);
  for(let n=0;n<20;n++)frame(2,2);
  const guards=frame(2,2);
  for(const row of guards)assert.equal(row[31]?.phase,'guard');
  for(let n=0;n<18;n++)frame(1,2);
  assert.equal(b.hp,100);
  assert.ok(sim.match.bladeOf(b).fighter.stamina<guards[1][31].stamina);
  frame(0,8);
  assert.equal(b.slot,rifles[1]);
  let finish,combo=0;
  for(let n=0;n<200;n++){
    const row=frame(1)[0][31];
    combo=Math.max(combo,row.combo);
    if(row.victim!==undefined){finish=row;break;}
  }
  assert.ok(combo>=2);
  assert.equal(finish?.victim,1);
  assert.equal(b.state,'dead');
  assert.equal(a.kills,1);
  for(let n=0;n<96;n++)frame();
  frame(8);
  assert.equal(a.slot,rifles[0]);
  assert.equal(a.slot.ammo,ammo[0]);
}));
