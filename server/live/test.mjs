import test from 'node:test';
import assert from 'node:assert/strict';
import {Room,HZ,CAP} from './rules.mjs';
import {allowed,battlefield} from './generated/field.mjs';

test('two Captains share construction and rally state but have independent skill clocks',()=>{
  const seats=['a','b'].map(id=>({id,ws:true,last:0,setup:{cls:'engineer',kit:'technician',abilities:['veil','echo']}}));
  const sim=battlefield(seats,true,{map:'valley',mode:'conquest',seed:35});
  try{
    const m=sim.match,[a,b]=m.teams[0];
    const step=(tick,edges=0,buttons=0)=>{
      seats[1].controls=[0,edges,buttons,0,0,0,0,0];seats[1].last=tick;
      sim.step(tick);
      return JSON.parse(JSON.stringify(sim.world()));
    };
    const camp=m.installFob(0,b.pos.x+10,b.pos.z,0,400,20);
    const wall=m.installStructure(0,'wall',camp.x+5,camp.z,0);
    const w=step(1,1<<29);
    assert.equal(w.panels[1].open,true);
    assert.equal(w.panels[0].open,false);
    assert.ok(w.field.structures.some(s=>s.id===wall.id));
    assert.ok(w.field.camps.some(s=>s.id===camp.id));
    assert.equal(step(2,0,4096).panels[1].open,false);
    m.removeStructure(wall);m.removeFob(camp);
    const after=step(3,0,8192<<6);
    assert.ok(!after.field.structures.some(s=>s.id===wall.id));
    assert.ok(!after.field.camps.some(s=>s.id===camp.id));
    assert.ok(m.liveSkills.get(b).powers.veil);
    assert.equal(m.liveSkills.get(a).powers.veil,undefined);
    const order=step(4,0,(1<<23)+4*32);
    assert.match(order.calls[0],/A · Hold/);
    const rally=step(5,0,8192<<3);
    assert.ok(rally.field.rally||rally.panels[1].notice);
  }finally{sim.dispose();}
});

test('a second player can establish a camp, place a wall once and hold dismantle',()=>{
  const seats=['a','b'].map(id=>({id,ws:true,last:0,setup:{cls:'engineer'}}));
  const sim=battlefield(seats,true,{map:'valley',mode:'conquest',seed:35});
  try{
    const m=sim.match,b=m.teams[0][1],truck=m.supplyTruck(0,b.pos.x,b.pos.z,1,2000);
    assert.ok(truck);
    let tick=0;
    const step=(edges=0,buttons=0)=>{
      seats[1].controls=[0,edges,buttons,0,0,0,0,0];seats[1].last=++tick;sim.step(tick);
      return sim.world().panels[1];
    };
    search:for(let x=-120;x<120;x+=12)for(let z=-120;z<120;z+=12){
      b.pos.set(x,m.terrain.heightAt(x,z),z);b.yaw=0;
      truck.pos.set(x+12,m.terrain.heightAt(x+12,z),z);truck.speed=0;
      if(!m.campPlan(b).err)break search;
    }
    const initial=truck.cargo;
    assert.equal(step(1<<29).kind,'camp');
    step(0,4);
    const camp=m.fobs[0];
    assert.ok(camp&&truck.cargo<initial);
    b.pos.set(camp.x,m.terrain.heightAt(camp.x,camp.z+15),camp.z+15);
    const preview=step(1<<20);
    assert.equal(preview.kind,'wall');assert.equal(preview.err,'');
    const budget=camp.supplies;
    step(0,4);step(0,1);
    assert.equal(camp.supplies,budget-15);
    const wall=m.built.find(st=>st.kind==='wall');assert.ok(wall);
    step(1<<29);
    b.pos.set(wall.x,m.terrain.heightAt(wall.x,wall.z+2),wall.z+2);
    for(let i=0;i<40;i++)step(0,1<<25);
    assert.ok(!m.built.includes(wall));
  }finally{sim.dispose();}
});

test('either human can lead an expedition and receives their own distance',()=>{
  const seats=['a','b'].map(id=>({id,ws:true,last:0}));
  const f=battlefield(seats,true,{map:'glacier',mode:'survival',seed:35});
  try{
    const m=f.match,pt=m.objectives[0].def;
    const second=m.teams[0][1];
    second.pos.set(pt.x,m.terrain.heightAt(pt.x,pt.z),pt.z);
    f.step(1);
    assert.equal(m.player,second);
    for(let i=2;i<=100;i++)f.step(i);
    assert.equal(f.world().expedition.glacier.leg,1);
    assert.notEqual(f.world().briefs[0],f.world().briefs[1]);
  }finally{f.dispose();}
});

test('solo roster covers every map and special mode with a separate human count',()=>{
  const modes=new Set(Object.values(allowed).flat());
  assert.equal(modes.size,20);
  assert.ok(Object.values(allowed).every(v=>v.length>0));
  for(const [map,mode] of [['titans-reach','breakthrough'],['sunspire','skyfall'],['brassworks','mechcontrol'],['jungle','survival']]){
    const seats=['a','b'].map(id=>({id,ws:true,last:0}));
    const f=battlefield(seats,true,{map,mode,seed:42});
    try{
      f.step(1);
      const w=f.world();
      assert.equal(w.size,2);
      assert.ok(f.match.teams[0].length>=w.size);
      if(mode==='breakthrough'){
        assert.equal(f.match.teams[0].length,12);
        assert.ok(w.giants.length);
      }
      if(mode==='survival')assert.ok(f.match.teams[1].every(s=>!s.spawnCount));
      if(mode==='mechcontrol')assert.ok(f.match.teams[0].slice(0,2).every(s=>s.vehicle?.mech));
      if(mode==='skyfall'){
        assert.equal(w.flight.phase,'aboard');
        seats[1].controls=[8,32,0,0,0,0,0,0];
        for(let i=2;i<300;i++){seats[1].last=i;f.step(i);}
        assert.equal(f.world().flight,undefined);
        assert.ok(f.match.drop.riders.every(r=>r.landed));
      }
    }finally{f.dispose();}
  }
});

test('full battle snapshots recover objectives, shared vehicle seats and cumulative destruction',()=>{
  const seats=['a','b'].map(id=>({id,ws:true,last:0}));
  const f=battlefield(seats,true,{map:'dust',mode:'conquest',seed:99});
  try{
    const m=f.match,d=m.dyn;
    assert.ok(allowed.dust.includes('conquest')&&!allowed.dust.includes('siege'));
    assert.equal(f.world().flags.length,5);
    const rover=m.vehicles.find(v=>v.type==='rover'&&v.team===0);
    for(const s of m.teams[0].slice(0,2))assert.ok(m.enterVehicle(s,rover));
    const v=f.world().vehicles.find(q=>q.slice(20).includes(0));
    assert.ok(v&&v.slice(20).includes(1));
    const passenger=m.teams[0][1],seat=passenger.seat;
    seats[1].ws=null;seats[1].reserved=true;
    f.step(1);
    assert.equal(passenger.vehicle===rover,true);
    seats[1].ws=true;f.step(2);
    assert.equal(passenger.seat,seat);
    assert.equal(rover.seats[seat]===passenger,true);
    m.breakProp(d.breakables[0]);
    m.breakPane(d.panes[0]);
    d.setStage(m.col,d.sections[0],3);
    d.setShellStage(m.col,d.shells[0],2);
    m.objectives[0].owner=1;
    for(let i=0;i<2;i++){
      const w=f.world();
      assert.ok(w.props.includes(0)&&w.panes.includes(0));
      assert.ok(w.sections.length&&w.shells.length);
      assert.equal(w.flags[0][0],1);
    }
  }finally{f.dispose();}
});

test('first-person controls are bounded and ignore client position, damage and scores',()=>{
  const room=new Room(),p={id:'a',ws:true};
  room.add(p);room.mode='front';room.phase='play';
  room.input(p,{controls:[1,0,0,NaN,0,1,0,0]});
  assert.equal(p.controls,undefined);
  room.input(p,{controls:[1,32,4,0,92,10,10,22],x:123,hp:888,score:100});
  assert.equal(p.x,0);
  assert.equal(p.hp,undefined);
  assert.deepEqual(room.score,[0,0]);
  assert.equal(p.controls[4],1.5);
  assert.ok(Math.hypot(...p.controls.slice(5,7))<=1);
  room.input(p,{controls:[0,0,0,0,0,0,0,0]});
  assert.equal(p.controls[1],32);
  assert.equal(p.controls[2],4);
});

test('native infantry controller runs independently for each human, with server-issued kits',()=>{
  const seats=['a','b'].map((id,i)=>({id,ws:true,dx:0,dz:0,last:0,action:false,
    setup:i?{cls:'medic',kit:'evac',squad:1}:{cls:'unknown',kit:'cheat',squad:5}}));
  const sim=battlefield(seats,true);
  try{
    const [a,b]=sim.view();
    assert.deepEqual([a[13],a[15],a[16]],['rifleman','standard',0]);
    assert.deepEqual([b[13],b[15],b[16]],['medic','evac',1]);
    for(let tick=1;tick<=16;tick++){
      seats[0].controls=[1,0,1,-1.57,0,0,0,0];seats[0].last=tick;
      sim.step(tick);
    }
    const [moved,idle]=sim.view();
    assert.ok(moved[1]>a[1]);
    assert.ok(moved[12]<a[12]);
    assert.equal(idle[12],b[12]);
    assert.equal(idle[1],b[1]);
  }finally{sim.dispose();}
});

test('Green Valley uses two independent kits and shares target and combat state',()=>{
  const seats=['a','b'].map(id=>({id,ws:true,dx:0,dz:0,last:0,action:false,mark:false}));
  const sim=battlefield(seats);
  try{
    const original=sim.view();
    assert.equal(original.length,4);
    assert.deepEqual(original.slice(0,2).map(row=>row[13]),['rifleman','medic']);
    seats[0].mark=true;
    sim.step(1);
    assert.equal(sim.view().filter(row=>row[7]).length,1);
    seats[0].action=true;
    seats[0].last=2;
    sim.step(2);
    const fired=sim.view();
    assert.equal(fired[0][12],original[0][12]-1);
    assert.equal(fired[1][12],original[1][12]);
    seats[1].ws=false;
    sim.step(3);
    assert.equal(sim.view()[1][10],'dead');
    seats[1].ws=true;
    sim.step(4);
    assert.equal(sim.view()[1][10],'alive');
    for(let tick=5;tick<900;tick++){
      for(const s of seats){s.last=tick;s.action=true;}
      if(sim.step(tick)[0]>0)return;
    }
    assert.fail('No server-confirmed squad down');
  }finally{sim.dispose();}
});

function fixture(mode,n=2){
  const room=new Room();
  const players=Array.from({length:n},(_,id)=>({id,ws:true}));
  players.forEach(p=>room.add(p));
  const run=count=>{for(let i=0;i<count;i++)room.step();};
  room.queue(mode);
  run(5*HZ);
  return {room,players,run};
}

test('public full battle leaves time for slower clients and clears prior results',()=>{
  const room=new Room();
  room.reason='Position overrun';
  room.queue('front',{map:'dust',mode:'survival'});
  for(const id of ['a','b'])room.add({id,ws:true});
  for(let i=0;i<7*HZ;i++)room.step();
  assert.equal(room.phase,'queue');
  room.add({id:'c',ws:true});
  assert.equal(room.state().queueTicks,12*HZ);
  assert.equal(room.state().reason,undefined);
  assert.equal(room.online.length,3);
  const party=new Room('group');
  party.queue('front',room.op);
  assert.equal(party.queueTicks,5*HZ);
});

test('competitive queues require two connected players and split eight evenly',()=>{
  assert.equal(fixture('rift',1).room.phase,'queue');
  const {players}=fixture('bellwatch',CAP);
  assert.deepEqual(players.map(p=>p.team),[0,1,0,1,0,1,0,1]);
});
test('movement is bounded, expires and never accepts reported scores',()=>{
  const {room,players:[p],run}=fixture('bellwatch');
  const start=p.x;
  room.input(p,{x:9999,z:0,yaw:0,score:99});
  run(30);
  assert.ok(p.x>start&&p.x-start<2.3);
  const last=p.x;
  room.input(p,{x:NaN,z:5,yaw:0});
  run(30);
  assert.equal(p.x,last);
  assert.deepEqual(room.score,[0,0]);
});
test('contested objectives, pulse cooldown and disconnects',()=>{
  const {room,players:[a,b],run}=fixture('bellwatch');
  a.x=b.x=0;a.z=b.z=17;
  run(HZ);
  assert.deepEqual(room.score,[0,0]);
  for(let i=0;i<HZ;i++){room.input(a,{x:0,z:0,yaw:0,action:true});room.step();}
  assert.equal(a.pulse,1);
  assert.deepEqual(room.score,[1,0]);
  b.ws=null;run(HZ);
  assert.equal(room.state().players.length,1);
  assert.equal(room.score[0],1);
});
test('co-op shades score and end the round, rematch clears scores',()=>{
  const {room,players,run}=fixture('vigil');
  assert.ok(players.every(p=>!p.team));
  run(90*HZ);
  assert.equal(room.phase,'end');
  assert.equal(room.score[1],30);
  room.queue('rift');run(5*HZ+1);
  assert.deepEqual(room.score,[0,0]);
  assert.equal(room.shades.length,1);
});
