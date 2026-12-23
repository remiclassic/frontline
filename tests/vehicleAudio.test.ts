import { expect, it } from 'vitest';
import { Drivetrain, traffic, vehicleKind } from '../src/audio/VehicleMotion';
import { Vehicle, type VehicleType, type Transport } from '../src/sim/Vehicle';
import { DEFAULT_MECH } from '../src/core/Mechs';
import type { Soldier } from '../src/sim/Soldier';

function car(x=0, type:VehicleType='rover', variant:Transport='standard') {
  const v = new Vehicle(x,{team:0,x,z:0,yaw:0,type},variant);
  v.seats[0] = {} as Soldier;
  return v;
}

it('selects the motor independently of the seat and keeps the same engine across the shore', () => {
  const v = car(1,'rover','amphibian');
  expect(vehicleKind(v)).toBe('amphibian');
  v.afloat = true;
  expect(vehicleKind(v)).toBe('amphibian');
  expect(vehicleKind('airship')).toBe('airship');
  expect(vehicleKind(car(2,'rover','plane'))).toBe('plane');
  const mech = car(3,'apc');
  mech.mech = DEFAULT_MECH;
  expect(vehicleKind(mech)).toBe('mech');
  const ferry = car(4,'boat');
  ferry.freighter = true;
  expect(vehicleKind(ferry)).toBe('freighter');
});

it.each([24,60,144])('shifts twice under acceleration and settles without hunting at %i fps', fps => {
  const v=car(), drive=new Drivetrain(), dt=1/fps;
  let changes=0;
  v.throttle=1;
  for (let i=0; i<2*fps; i++) {
    v.speed=Math.min(v.spec.maxSpeed,v.speed+v.spec.accel*dt);
    if (drive.update(dt,v,true).shifted) changes++;
  }
  expect(changes).toBe(2);
  expect(drive.rev).toBeGreaterThan(.85);
  for (let i=0;i<fps;i++) {
    v.speed=(.68+.03*Math.sin(i))*v.spec.maxSpeed;
    expect(drive.update(dt,v,true).shifted).toBe(false);
    expect(drive.gear).toBe(2);
  }
});

it('separates pedal load from speed, brakes before reversing and never shifts in reverse', () => {
  const v=car(), drive=new Drivetrain();
  v.speed=8;
  v.throttle=1;
  drive.update(.05,v,true);
  const pulling = drive.rev;
  v.throttle=0;
  for (let i=0;i<10;i++) drive.update(.05,v,true);
  expect(drive.rev).toBeLessThan(pulling-.12);
  expect(drive.load).toBeLessThan(.01);
  v.throttle=-1;
  expect(drive.update(.05,v,true).slip).toBe(1);
  let stops=0;
  for (v.speed=7; v.speed>=-8; v.speed--) {
    const result=drive.update(.05,v,true);
    if (result.stop) stops++;
    expect(result.jolt || result.shifted).toBe(false);
  }
  expect(stops).toBe(1);
  expect(drive.gear).toBe(0);
  expect(drive.load).toBeGreaterThan(.9);
});

it('keeps the same engine load when the render runs twice as often as physics', () => {
  const v=car(), normal=new Drivetrain(), fast=new Drivetrain();
  v.throttle=1;
  for(let i=0;i<30;i++) {
    v.speed=i*v.spec.accel/60;
    normal.update(1/60,v,true);
    fast.update(1/120,v,true);
    fast.update(1/120,v,true);
  }
  expect(normal.load).toBeGreaterThan(.98);
  expect(Math.abs(normal.load-fast.load)).toBeLessThan(.03);
  expect(Math.abs(normal.rev-fast.rev)).toBeLessThan(.03);
});

it('distinguishes an abrupt chassis impact from normal braking and entering water', () => {
  const v=car(), drive=new Drivetrain();
  v.speed=20;
  expect(drive.update(.05,v,true).jolt).toBe(false);
  v.speed=18.44;
  expect(drive.update(.05,v,true).jolt).toBe(false);
  v.speed=-2;
  expect(drive.update(.05,v,true).jolt).toBe(true);
  v.speed=15;
  drive.update(.05,v,true);
  v.afloat=true;
  v.speed=6;
  expect(drive.update(.05,v,false).jolt).toBe(false);
});

it('keeps three nearby voices, ignores empty and parked vehicles and preserves deck and convoy audio', () => {
  const ride=car(1), parked=car(2), empty=car(3), dead=car(4);
  parked.parked=true;
  empty.seats.fill(null);
  dead.alive=false;
  const deck=car(12,'rover','airship'), truck=car(14,'truck'), heli=car(95,'heli');
  deck.walker=deck.driver;
  deck.seats.fill(null);
  truck.convoy=true;
  truck.speed=5;
  truck.seats.fill(null);
  const nearby=[ride, parked, empty, dead, deck, truck, car(90), heli];
  const selected=()=>traffic({ride,nearby},new Map(),0,0,0);
  expect(selected()).toEqual([truck,deck,heli]);
  const closer=car(20);
  nearby.push(closer);
  expect(selected()).toEqual([truck,deck,closer]);
});
