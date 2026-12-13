import {expect,test} from 'vitest';
import {Group,Vector3} from 'three/webgpu';
import {SeatMotion} from '../src/render/SeatMotion';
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

const seats:[VehicleType,Transport,number[]][]=[
  ['rover','standard',[]],['truck','standard',[]],['medic','standard',[]],
  ['apc','standard',[]],['tank','standard',[]],['heli','standard',[]],
  ['boat','standard',[1,2,3]],['atv','standard',[0,1]],['rover','amphibian',[2,3,4,5]],
  ['rover','airship',[]],['rover','plane',[]],['rover','train',[]],
  ['rover','recovery',[]],['rover','sidecar',[0,1]],
];

test.each(seats)('%s %s boards locally, respects solid cabs and returns to the ground', (type,variant,open)=>{
  const count=ride(type,variant).v.spec.seats;
  for(let seat=0;seat<count;seat++){
    const {s,v,root,step,motion}=ride(type,variant);
    s.pos.x=seat%2?v.spec.hx+1:-v.spec.hx-1;
    expect(step()).toBe(false);
    const start=s.pos.clone();
    s.vehicle=v; s.seat=seat;
    expect(step()).toBe(true);
    expect(root.position.distanceTo(start)).toBeLessThan(.16);
    for(let f=0;f<39;f++)step();
    expect(step()).toBe(open.includes(seat));
    expect(motion.seated).toBe(1);
    expect(Number.isFinite(root.position.length())).toBe(true);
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
    for(let f=0;f<40;f++) {
      step();
      expect(Math.abs(root.position.x)>1.15 || root.position.z>2.75).toBe(true);
    }
    s.state='alive'; s.vehicle=null; s.seat=-1;
  }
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
