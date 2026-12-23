import {test} from 'node:test';
import assert from 'node:assert/strict';
import {battlefield} from './generated/field.mjs';
import {Room,HZ} from './rules.mjs';

// Exercise the production input decoder and the actual fixed-step battlefield.
// The test clock, rather than the number of received messages, advances the sim.
function exercise(run,full=false){
  const room=new Room();
  const seats=Array.from({length:full?4:2},(_,i)=>({id:'player'+i,ws:true,last:0,setup:{cls:'rifleman'}}));
  seats.forEach(s=>room.add(s));
  room.phase='play';room.mode=full?'versus':'duel';
  const sim=battlefield(seats,true,full?{map:'valley',mode:'conquest',seed:35,versus:true}:undefined,!full);
  const m=sim.match;
  const tick=(controls=[0,0,0,0,0,0,0,0],repeat=1,extra={})=>{
    room.tick++;
    for(let i=0;i<repeat;i++)room.input(seats[0],{controls,...extra});
    return sim.step(room.tick);
  };
  try{run({room,seats,m,sim,tick,people:m.soldiers.slice(0,seats.length)});}
  finally{sim.dispose();}
}

test('movement accepts only finite bounded intent, never client coordinates or combat state',()=>exercise(({room,seats,m,people:[a,b],tick})=>{
  const p=seats[0],start=a.pos.clone(),hp=b.hp;
  const claim={x:9999,y:9999,z:9999,yaw:42,hp:999,team:1,damage:1000,ammo:999,score:[99,0],state:'dead',target:b.id};
  const old=p.controls;
  for(const controls of [null,{},[],[1,2],Array(10).fill(1),[0,0,0,Infinity,0,0,0,0],[0,0,0,'2',0,0,0,0]]){
    room.input(p,{controls,...claim});
    assert.equal(p.controls,old);
  }
  room.input(p,{controls:[0,0,0,500,100,300,400,-100,999]});
  assert.ok(Math.abs(p.controls[3])<=Math.PI*2);
  assert.deepEqual(p.controls.slice(4),[1.5,.6,.8,-1]);
  const ammo=a.slot.ammo;
  for(let i=0;i<HZ;i++)tick([0,0,0,0,0,0,0,0],10,claim);
  assert.ok(a.pos.distanceTo(start)<.1);
  assert.equal(a.team,0);
  assert.equal(b.hp,hp);
  assert.equal(a.hp,100);
  assert.equal(a.slot.ammo,ammo);
  assert.deepEqual(room.score,[0,0]);
  assert.ok(Math.abs(m.time-1)<.001);
  for(let i=0;i<HZ;i++)tick([1,0,0,0,0,0,1e9,0],10,claim);
  const distance=a.pos.distanceTo(start);
  assert.ok(distance>.5&&distance<10,'one second displacement '+distance);
}));

test('repeated fire messages cannot bypass gun cooldown or accelerate reload',()=>exercise(({room,people:[a],tick})=>{
  const gun=a.slot.def,capacity=a.slot.ammo,reserve=a.slot.reserve;
  const shots=[];
  for(let i=0;i<HZ;i++){
    const ammo=a.slot.ammo;
    tick([0,0,5,0,.4,0,0,0],12,{ammo:999,fireRate:5000,reloadT:0});
    if(a.slot.ammo!==ammo){
      assert.equal(ammo-a.slot.ammo,1);
      shots.push(room.tick);
    }
  }
  assert.ok(shots.length>=2);
  for(let i=1;i<shots.length;i++)assert.ok((shots[i]-shots[i-1])/HZ+1e-6>=60/gun.rpm);
  const spent=capacity-a.slot.ammo;
  assert.equal(spent,shots.length);
  tick([0,1<<12,0,0,0,0,0,0],8);
  assert.ok(a.reloadT>0);
  const began=room.tick;
  while(a.reloadT>0&&room.tick-began<Math.ceil(gun.reload*HZ)+3){
    assert.equal(a.slot.ammo,capacity-spent);
    tick([0,0,5,0,0,0,0,0],10,{ammo:999,reserve:999,reloadT:0});
  }
  assert.ok(room.tick-began>=Math.floor(gun.reload*HZ)-1);
  assert.ok(a.reloadT<=0);
  assert.equal(a.slot.ammo,gun.mag);
  assert.equal(a.slot.reserve,reserve-spent);
}));

test('stale and disconnected input cannot keep firing',()=>exercise(({people:[a],seats,tick})=>{
  tick([0,0,5,0,.4,0,0,0]);
  for(let i=0;i<15;i++)tick(undefined,0);
  const remain=a.slot.ammo;
  for(let i=0;i<HZ;i++)tick(undefined,0);
  assert.equal(a.slot.ammo,remain);
  seats[0].ws=null;seats[0].reserved=true;
  for(let i=0;i<HZ;i++)tick([0,0,5,0,.4,0,0,0]);
  assert.equal(a.slot.ammo,remain);
  assert.equal(a.state,'alive');
}));

test('construction spends supplies once, rejects overlap and forbids enemy refunds',()=>exercise(({people:[a,,enemy],m,tick})=>{
  const f=m.installFob(a.team,-110,-39,0,0,0);
  let spot;
  f.supplies=500;
  for(let x=-125;x<=-95&&!spot;x++)for(let z=-54;z<=-24;z++){
    if(!m.canBuild(a.team,'wall',x,z,0)){spot=[x,z,0];break;}
  }
  assert.ok(spot);
  const before=m.built.length;
  f.supplies=0;
  assert.ok(m.placeStructure(a,'wall',...spot));
  tick([0,0,0,0,0,0,0,0],1,{kind:'wall',supplies:500,x:spot[0],z:spot[1],build:true});
  assert.equal(m.built.length,before);
  assert.equal(f.supplies,0);
  f.supplies=500;
  assert.equal(m.placeStructure(a,'wall',...spot),'');
  const remaining=f.supplies,wall=m.built.at(-1);
  assert.ok(remaining<500);
  assert.ok(m.placeStructure(a,'wall',...spot));
  assert.ok(m.dismantle(enemy,wall));
  assert.equal(f.supplies,remaining);
  assert.equal(m.dismantle(a,wall),'');
  const refunded=f.supplies;
  assert.ok(refunded>=remaining&&refunded<500);
  assert.ok(m.dismantle(a,wall));
  assert.equal(f.supplies,refunded);
},true));

test('vehicle seats reject opposing occupants, duplicate boarding and unauthorized mount fire',()=>exercise(({people:[driver,passenger,enemy],m})=>{
  const v=m.vehicles.find(v=>v.team===0&&v.type==='heli');
  assert.ok(v);
  assert.equal(m.enterVehicle(driver,v),true);
  assert.equal(m.enterVehicle(driver,v),false);
  assert.equal(m.enterVehicle(passenger,v),true);
  assert.equal(m.enterVehicle(enemy,v),false);
  const gun=v.mountAt(driver.seat),ammo=gun.ammo;
  assert.equal(m.fireMount(v,enemy),false);
  assert.equal(gun.ammo,ammo);
  assert.equal(m.fireMount(v,driver),true);
  assert.equal(m.fireMount(v,driver),false);
  assert.equal(gun.ammo,ammo-1);
  for(let i=0;i<10;i++){
    m.switchSeat(passenger);
    assert.equal(v.driver===driver,true);
    assert.equal(v.seats[passenger.seat]===passenger,true);
    assert.equal(v.seats.filter(s=>s===passenger).length,1);
  }
  v.alive=false;
  assert.equal(m.enterVehicle(enemy,v),false);
},true));

test('empty reserve and downed state block fire even under repeated input',()=>exercise(({people:[a],tick})=>{
  a.slot.ammo=a.slot.reserve=0;
  for(let i=0;i<90;i++)tick([0,1<<12,5,0,.4,0,0,0],3);
  assert.equal(a.slot.ammo,0);
  assert.equal(a.slot.reserve,0);
  assert.ok(a.reloadT<=0);
  a.slot.ammo=5;a.state='down';a.downT=10;a.lastHurtT=3;
  for(let i=0;i<HZ;i++)tick([0,0,5,0,.4,0,0,0],3);
  assert.equal(a.state,'down');
  assert.equal(a.slot.ammo,5);
}));

test('seat requests cannot target a distant vehicle or change current loadout',()=>exercise(({people:[a],tick,m})=>{
  const heli=m.vehicles.find(v=>v.type==='heli'&&v.team!==a.team);
  assert.ok(a.pos.distanceTo(heli.pos)>50);
  const weapon=a.slot.def.id,kit=a.kit;
  tick([0,1<<11,0,0,0,0,0,0],3,{vehicle:heli.id,seat:0,cls:'crewman',kit:'custom',weapon:'free'});
  assert.notEqual(a.vehicle===heli,true);
  assert.equal(heli.seats.includes(a),false);
  assert.equal(a.cls,'rifleman');
  assert.equal(a.slot.def.id,weapon);
  assert.equal(a.kit,kit);
},true));

test('server hit trace excludes friendly targets and checks the actual enemy body',()=>exercise(({people:[a,b,enemy],m})=>{
  assert.equal(m.battle.friendlyFire,false);
  a.pos.set(-100,100,-25);
  b.pos.copy(a.pos);b.pos.z-=2;
  enemy.pos.copy(a.pos);enemy.pos.z-=4;
  const trace=()=>m.trace(a.team,a.pos.x,a.pos.y+1,a.pos.z,0,0,-1,6,null,a);
  assert.equal(trace().soldier===enemy,true);
  enemy.pos.x+=10;
  assert.equal(trace().soldier,null);
},true));

import {squadFrame} from './rules.mjs';
import {filterEquipment} from './authority.mjs';
import {broadcast} from './broadcast.mjs';
import {createDecoder} from './delta.mjs';
import {gunzipSync} from 'node:zlib';

test('team snapshots and deltas mask equipment and sonar contacts without losing visible effects',()=>exercise(({sim,tick})=>{
  tick();
  const state={t:'state',phase:'play',mode:'versus',players:sim.view(),world:sim.world()};
  const w=state.world;
  const i=w.vehicles.findIndex((q,i)=>q[13]===1&&w.machinery.vehicles[i].length>14);
  assert.ok(i>=0);
  const vehicle=w.vehicles[i],mount=w.machinery.vehicles[i];
  vehicle[6]=413;vehicle[11]=81;vehicle[14]=39;vehicle[15]=21;vehicle[16]=4;vehicle[17]=83;
  mount[13]=1;
  mount.splice(14,6,1.5,-.2,92,1,9,-1);
  w.field.trucks[i]=[120,60];
  w.field.camps.push({team:1,id:501,supplies:350,ammo:72,manualUntil:121});
  w.field.structures.push({team:1,id:502,ammo:100,scanT:299});
  const targets=[{index:0,spawn:1}];
  w.field.casts=[{index:2,powers:[
    {key:'echo',targets,readyAt:299,until:10,shield:0},
    {key:'roots',targets,readyAt:92,until:5,shield:0},
    {key:'bramble',readyAt:35,until:8,shield:21}
  ],signature:{id:'medic',readyAt:55,targets:[[10,20,30]]}}];
  const copy=structuredClone(state);
  const check=world=>{
    const v=world.vehicles[i],a=world.machinery.vehicles[i];
    assert.deepEqual([v[11],v[14],v[16],v[17]],[0,0,0,0]);
    assert.equal(v[6],425);
    assert.equal(v[15],21);
    assert.deepEqual(v.slice(20),vehicle.slice(20));
    assert.deepEqual(a.slice(13,20),[0,1.5,-.2,0,0,0,-1]);
    assert.deepEqual(world.field.trucks[i],[0,0]);
    assert.equal(world.field.camps.at(-1).supplies,0);
    assert.equal(world.field.structures.at(-1).ammo,0);
    const {powers,signature}=world.field.casts[0];
    assert.deepEqual(powers[0].targets,[]);
    assert.deepEqual(powers[1].targets,targets);
    assert.equal(powers[2].shield,1);
    assert.ok(powers.every(p=>p.readyAt===0));
    assert.equal(signature.readyAt,0);
    assert.deepEqual(signature.targets,[[10,20,30]]);
  };
  check(squadFrame(state,0).world);
  const allies=squadFrame(state,1).world;
  assert.deepEqual(allies.field.casts,w.field.casts);
  assert.deepEqual(allies.vehicles[i],vehicle);
  assert.deepEqual(allies.machinery.vehicles[i],mount);
  assert.deepEqual(state,copy);
  const cooperative={...state,world:{...w,op:{...w.op,versus:false}}};
  assert.equal(filterEquipment(cooperative,0),cooperative);
  const decode=createDecoder(),frames=[];
  const ws={readyState:1,bufferedAmount:0,send(data,{binary}){
    const frame=JSON.parse(binary?gunzipSync(data):data);
    frames.push(decode(frame));
  }};
  const room={state:()=>state,online:[{id:'player0',ws,gzip:true,delta:true}]};
  broadcast(room);
  vehicle[11]=36;mount[16]=11;
  state.players=sim.view();state.players[2][11]=72;
  broadcast(room);
  assert.equal(frames.length,2);
  assert.ok(frames[1].changes);
  frames.forEach(f=>check(f.world));
},true));
