import {expect,test} from 'vitest';
import {Group,Vector3} from 'three/webgpu';
import {SeatMotion} from '../src/render/SeatMotion';
import {gunnerPivot, seatLayout} from '../src/render/SeatLayout';
import {Soldier} from '../src/sim/Soldier';
import {Vehicle, type Transport, type VehicleType} from '../src/sim/Vehicle';

function ride(type:VehicleType, variant:Transport='standard'){
  const s=new Soldier(1,'Rider',0,'rifleman');
  const v=new Vehicle(0,{x:0,z:0,yaw:0,type,team:0},variant);
  const root=new Group(), chassis=new Group(), motion=new SeatMotion();
  s.state='alive'; s.spawnCount=1; s.pos.set(-v.spec.hx-1,0,0);
  function step(){
    root.position.copy(s.pos);
    root.rotation.set(0,s.yaw,0,'YXZ');
    return motion.update(s,root,1/60,chassis);
  }
  return {s,v,root,chassis,motion,step};
}

const seats:[VehicleType,Transport][]=[
  ['rover','standard'],['truck','standard'],['medic','standard'],
  ['apc','standard'],['tank','standard'],['heli','standard'],
  ['boat','standard'],['atv','standard'],['rover','amphibian'],
  ['rover','airship'],['rover','plane'],['rover','train'],
  ['rover','recovery'],['rover','sidecar'],
];

test.each(seats)('%s %s boards locally, stays visible in each seat and returns to the ground', (type,variant)=>{
  const count=ride(type,variant).v.spec.seats;
  const roots:Vector3[]=[];
  for(let seat=0;seat<count;seat++){
    const {s,v,root,step,motion}=ride(type,variant);
    s.pos.x=seat%2?v.spec.hx+1:-v.spec.hx-1;
    expect(step()).toBe(false);
    const start=s.pos.clone();
    s.vehicle=v; s.seat=seat;
    expect(step()).toBe(true);
    expect(root.position.distanceTo(start)).toBeLessThan(.16);
    for(let f=0;f<39;f++)step();
    expect(step()).toBe(true);
    expect(motion.seated).toBe(1);
    const target=seatLayout(v,seat);
    expect(root.position.distanceTo(new Vector3(target.x,target.y,target.z))).toBeLessThan(1e-6);
    expect(roots.every(point=>root.position.distanceTo(point)>.55)).toBe(true);
    roots.push(root.position.clone());
    expect(root.position.y).toBeGreaterThan(0);
    s.vehicle=null; s.seat=-1;
    expect(step()).toBe(true);
    for(let f=0;f<39;f++) step();
    expect(step()).toBe(false);
    expect(root.position.distanceTo(start)).toBe(0);
    expect(motion.seated).toBe(0);
    expect(s.pos.distanceTo(start)).toBe(0);
  }
});

test.each([-1,1])('medical loading and discharge clear the rear corner from side %s',side=>{
  const {s,v,root,step}=ride('medic');
  s.pos.set(2.2*side,0,0);
  step();
  s.state='down'; s.vehicle=v; s.seat=2;
  for(let k=0;k<2;k++) {
    let rear=false;
    for(let f=0;f<40;f++) {
      step();
      if(root.position.z>3.2)rear=true;
      if((!k&&!rear)||(k&&rear))expect(Math.abs(root.position.x)>1.15 || root.position.z>2.75).toBe(true);
    }
    expect(rear).toBe(true);
    if(!k)expect(root.position.z).toBeCloseTo(seatLayout(v,2).z);
    s.state='alive'; s.vehicle=null; s.seat=-1;
  }
});

test('truck gunner faces outside while the other riders face inward as the truck moves',()=>{
  const {s,v,root,step}=ride('truck');
  s.vehicle=v; s.seat=2;
  for(const seat of [2,3,4,5]){
    s.seat=seat;
    for(let i=0;i<22;i++){
      v.pos.z-=.25;
      expect(step()).toBe(true);
      expect(Math.abs(root.position.z-v.pos.z)).toBeLessThan(2.6);
    }
    const forward=new Vector3(0,0,-1).applyQuaternion(root.quaternion);
    expect(Math.sign(root.position.x)*forward.x).toBeCloseTo(seat===2 ? 1 : -1);
  }
});

test('all eight ferry seats follow the level deck, including the rearmost passenger',()=>{
  for(let seat=0;seat<8;seat++){
    const {s,v,root,step}=ride('boat');
    v.freighter=true;
    v.seats=new Array(8).fill(null);
    v.yaw=.35; v.pitch=.07; v.roll=-.1;
    s.vehicle=v; s.seat=seat;
    expect(step()).toBe(true);
    const target=seatLayout(v,seat);
    expect(target.gunner).toBeFalsy();
    const expected=new Vector3(target.x,target.y,target.z).applyAxisAngle(new Vector3(0,1,0),v.yaw);
    expect(root.position.distanceTo(expected)).toBeLessThan(1e-6);
  }
});

test.each(['boat','apc','tank'] as const)('%s rotates its second seat about the live station pivot',type=>{
  const {s,v,root,step,chassis}=ride(type);
  s.vehicle=v; s.seat=1;
  const seat=seatLayout(v,1),pivot=gunnerPivot(v);
  expect(seat.gunner).toBe(true);
  v.yaw=.84; v.pitch=-.12; v.roll=.15; v.pos.set(-48,2,114);
  chassis.position.y=-.04; chassis.rotation.set(.07,0,-.02);
  const body=new Group(),station=new Group();
  body.position.copy(v.pos); body.rotation.set(v.pitch,v.yaw,v.roll,'YXZ'); body.add(chassis);
  station.position.set(pivot.x,0,pivot.z); chassis.add(station);
  for(const yaw of [0,-1,Math.PI,Math.PI*2+.31]){
    v.turretYaw=yaw;
    station.rotation.y=yaw-v.yaw;
    expect(step()).toBe(true);
    const point=station.localToWorld(new Vector3(seat.x-pivot.x,seat.y,seat.z-pivot.z));
    expect(root.position.distanceTo(point)).toBeLessThan(1e-6);
    expect(root.getWorldDirection(new Vector3()).distanceTo(station.getWorldDirection(new Vector3()))).toBeLessThan(1e-6);
  }
  v.alive=false;
  expect(step()).toBe(false);
});

test('an open passenger follows a banking hull and suspension without time lag',()=>{
  const {s,v,root,chassis,step}=ride('rover','sidecar');
  s.vehicle=v; s.seat=0;
  v.yaw=1.23; v.roll=.07; v.pitch=-.12; v.pos.set(32,7,41);
  chassis.position.y=.013; chassis.rotation.set(.025,0,-.04);
  const body=new Group();
  body.position.copy(v.pos);
  body.rotation.set(v.pitch,v.yaw,v.roll,'YXZ');
  body.add(chassis);
  expect(step()).toBe(true);
  expect(root.position.distanceTo(chassis.localToWorld(new Vector3(-.45,.47,.17)))).toBeLessThan(1e-6);
  s.seat=1;
  const before=root.position.clone();
  expect(step()).toBe(true);
  expect(root.position.distanceTo(before)).toBeLessThan(.05);
  for(let f=0;f<20;f++) step();
  expect(root.position.distanceTo(chassis.localToWorld(new Vector3(.45,.27,.29)))).toBeLessThan(1e-6);
});

test('a reversed entry starts from the displayed position and a respawn cancels it',()=>{
  const {s,v,root,step}=ride('atv');
  step(); s.vehicle=v; s.seat=0;
  for(let f=0;f<10;f++)step();
  const before=root.position.clone();
  s.vehicle=null; s.seat=-1;
  expect(step()).toBe(true);
  expect(root.position.distanceTo(before)).toBeLessThan(.1);
  s.spawnCount++; s.pos.set(3,0,-7);
  expect(step()).toBe(false);
  expect(root.position.distanceTo(s.pos)).toBe(0);
});
