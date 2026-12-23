import {test} from 'node:test';
import assert from 'node:assert/strict';
import {battlefield,syncMachinery} from './generated/field.mjs';

test('late replica restores secondary weapon, flight, recovery cable, gate deck, damage and ongoing fire',()=>{
  const create=()=>battlefield([{id:'a',ws:true},{id:'b',ws:true}],true,{map:'oakheart',mode:'siege',seed:45,versus:true});
  const source=create(),peer=create();
  try{
    const m=source.match,r=peer.match;
    const helicopter=m.vehicles.find(v=>v.type==='heli');
    const replica=r.vehicles[m.vehicles.indexOf(helicopter)];
    Object.assign(helicopter,{rotor:7.52,alt:42,lift:.75,lights:true});
    Object.assign(helicopter.mounts[1],{yaw:1.2,pitch:-.3,ammo:34,cooldown:.7});
    m.vehicles[0].tow=m.vehicles[1];
    m.missiles.push({aircraft:helicopter,owner:m.soldiers[1],pos:helicopter.pos.clone(),dir:helicopter.pos.clone().set(1,0,0),range:90,speed:140});
    m.dyn.setDeck(m.col,m.dyn.bridges[0],!r.dyn.bridges[0].down);
    m.dyn.doors[0].broken=true;
    const target=m.dyn.shells[0];
    m.destruction.fires.set(target,{x:4,y:5,z:6,life:3,target,owner:m.player});
    const frame=()=>JSON.parse(JSON.stringify(source.world().machinery));
    syncMachinery(r,frame());
    assert.equal(replica.alt,42);
    assert.equal(replica.rotor,7.52);
    assert.equal(replica.lights,true);
    assert.equal(replica.mounts[1].yaw,1.2);
    assert.equal(replica.mounts[1].ammo,34);
    assert.equal(replica.mounts[1].cooldown,.7);
    assert.equal(r.vehicles[0].tow,r.vehicles[1]);
    const flight=r.missiles[0];
    assert.equal(flight.aircraft,replica);
    assert.equal(flight.owner,r.soldiers[1]);
    m.missiles[0].range=74;
    syncMachinery(r,frame());
    assert.equal(r.missiles[0],flight);
    assert.equal(flight.range,74);
    assert.equal(r.dyn.bridges[0].down,m.dyn.bridges[0].down);
    assert.equal(r.dyn.doors[0].broken,true);
    assert.equal(r.destruction.fires.get(r.dyn.shells[0]).life,3);
    m.destruction.fires.clear();m.vehicles[0].tow=null;m.missiles.length=0;
    syncMachinery(r,frame());
    assert.equal(r.destruction.fires.size,0);
    assert.equal(r.vehicles[0].tow,null);
    assert.equal(r.missiles.length,0);
  }finally{source.dispose();peer.dispose();}
});
