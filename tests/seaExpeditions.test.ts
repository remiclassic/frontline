import {expect,it} from 'vitest';
import {cleanup,match,world} from './harness';
import {fieldBattle} from '../src/core/Battlefields';
import {whirlpoolCurrent,whirlpoolHeight} from '../src/world/atlas/Whirlpool';

it('the seabed slopes beneath the vortex and rises continuously into the shelf',()=>{
  expect(whirlpoolHeight(0,0)).toBeLessThan(-100);
  expect(whirlpoolHeight(65,0)).toBeLessThan(-40);
  for(let x=91;x<111;x++){
    expect(Math.abs(whirlpoolHeight(x+1,0)-whirlpoolHeight(x,0))).toBeLessThan(2);
  }
});

it('a calm interval reduces inward drift but retains the whirlpool rotation',()=>{
  const storm=whirlpoolCurrent(123,0,0);
  const calm=whirlpoolCurrent(123,0,Math.PI*12/.34);
  expect(Math.abs(calm.dx)).toBeLessThan(Math.abs(storm.dx));
  expect(calm.dz).toBeCloseTo(storm.dz);
});

it('the gold markers indicate a sheltered return route through the current',()=>{
  for(const time of [0,15,30,45]){
    const inside=whirlpoolCurrent(-94.5,-97.5,time);
    const outside=whirlpoolCurrent(94.5,-97.5,time);
    expect(Math.hypot(inside.dx,inside.dz)).toBeLessThan(.25*Math.hypot(outside.dx,outside.dz));
  }
});

it('Far Lantern passengers stay with the launch when the skipper goes ashore',()=>{
  const w=world('farlantern'),m=match(w,fieldBattle('farlantern'));
  try{
    const p=m.player;
    m.spawn(p,'hq');
    const boat=m.vehicles.find(v=>v.type==='boat'&&v.team===0)!;
    const {x,z}=m.objectives[1].def;
    expect(m.enterVehicle(p,boat)).toBe(true);
    const dawn=m.objectives[2].def;
    boat.pos.set(dawn.x,0,dawn.z+46);
    expect(m.mode.status(m,0)).toContain('Dawn Tender 46 m');
    boat.pos.set(x,0,z+48);
    m.mode.tick(m,116);
    expect(m.mode.status(m,0)).toContain('reserve oil');
    boat.pos.set(x,0,z);
    m.mode.tick(m,2.1);
    m.exitVehicle(p);
    p.pos.set(-35,3,18);
    m.mode.tick(m,.1);
    expect(m.objectives[1].owner).toBe(-1);
    expect(m.enterVehicle(p,boat)).toBe(true);
    boat.pos.set(-35,0,35);
    m.mode.tick(m,.1);
    expect(m.objectives[1].owner).toBe(0);
  }finally{cleanup(w,m);}
},60000);

it('Great Whirlpool throws a launch out of the eye without granting observations',()=>{
  const w=world('whirlpool'),m=match(w,fieldBattle('whirlpool'));
  try{
    const p=m.player;
    m.spawn(p,'hq');
    const boat=m.vehicles.find(v=>v.type==='boat'&&v.team===0)!;
    expect(m.enterVehicle(p,boat)).toBe(true);
    boat.pos.set(0,0,0);
    m.mode.tick(m,.1);
    expect(Math.hypot(boat.pos.x,boat.pos.z)).toBeCloseTo(121);
    expect(m.objectives.every(o=>o.owner===-1)).toBe(true);
  }finally{cleanup(w,m);}
},60000);
