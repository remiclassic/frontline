import { expect, it, onTestFinished } from 'vitest';
import { PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { DEFAULT_BATTLE } from '../src/config';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import { RideMotion } from '../src/render/RideMotion';
import { seatTransform } from '../src/render/SeatMotion';
import { EntityViews } from '../src/render/Views';
import { BattleClock } from '../src/sim/BattleClock';
import { Match } from '../src/sim/Match';
import { Vehicle } from '../src/sim/Vehicle';
import { ColliderWorld } from '../src/world/Colliders';
import { setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { NavGrid } from '../src/world/NavGrid';
import { Terrain } from '../src/world/Terrain';

function driving() {
  setActiveMap(MAPS.valley);
  const terrain=new Terrain();
  terrain.heightAt=()=>4;
  const m=new Match(terrain,new ColliderWorld(),new NavGrid(),{
    playerTeam:0,playerClass:'rifleman',training:true,battle:{...DEFAULT_BATTLE,map:'valley'},
  },[{type:'rover',x:0,z:0,yaw:0,team:0}]);
  const p=m.player,v=m.vehicles[0];
  const settings=new Settings(), camera=new PerspectiveCamera(78,16/9,.07);
  const input={active:true,buttons:[],btnPressed:[],mouseDX:0,mouseDY:0,
    moveX:0,moveY:0,down:(k:string)=>k==='KeyW',hit:()=>false};
  const pc=new PlayerController(m,input as unknown as Input,settings,camera);
  for(const s of m.soldiers)s.respawnT=Infinity;
  onTestFinished(()=>m.disposeBattleObjects());
  m.spawn(p,'hq');
  v.speed=v.spec.maxSpeed;
  v.throttle=1;
  p.pos.copy(v.pos);
  pc.yaw=pc.pitch=0;
  expect(m.enterVehicle(p,v)).toBe(true);
  const clock=new BattleClock();
  function frame(dt:number,tick=(h:number)=>m.update(h)) {
    clock.advance(dt,h=>{pc.ride.capture(p.vehicle);tick(h);});
    pc.ride.sample(p.vehicle,clock.alpha);
    pc.update(dt);
    return pc.ride.pose(v);
  }
  return {frame,pc,settings,camera,m,p,v};
}

it.each(['cockpit','chase','reduced motion'])('keeps the %s camera moving at road speed through skipped and double ticks',mode=>{
  const {frame,v,camera,pc,settings}=driving();
  settings.data.reducedMotion=mode==='reduced motion';
  pc.cockpit=mode==='cockpit';
  const periods=[1/144,1/120,1/240,1/31,1/70,1/48,1/90];
  let elapsed=0;
  for(let i=0;elapsed<2;i++){
    const dt=periods[i%periods.length], before=camera.position.z;
    const pose=frame(dt);
    elapsed+=dt;
    if(elapsed<.05)continue;
    expect(pose.pos.z).toBeCloseTo(-v.spec.maxSpeed*(elapsed-BattleClock.step),6);
    if(elapsed>1.5)expect(before-camera.position.z).toBeCloseTo(v.spec.maxSpeed*dt,6);
  }
});

it('turns the camera, chassis, wheels and occupants together between simulation ticks',()=>{
  const {frame,v,m,p,camera,pc}=driving();
  const views=new EntityViews(new Scene(),m,[]);
  onTestFinished(()=>views.dispose());
  views.ride=pc.ride;
  const model=views['vehicles'].find(q=>q.v===v)!;
  const driver=views.actor(p)!;
  const radius=model.wheels[0].position.y;
  let maxTravel=0;
  for(let i=1;i<=18;i++){
    const dt=1/144;
    frame(dt,h=>{
      v.yaw+=h; v.roll+=h*.5; v.pitch+=h*.25;
      v.pos.z-=h*20;
      v.wheelSpin+=h*40;
      p.pos.copy(v.pos);
    });
    const live=v.pos.clone();
    views.update(dt,camera);
    const t=Math.max(0,i*dt-BattleClock.step);
    expect(camera.rotation.y).toBeCloseTo(t,7);
    expect(model.root.rotation.y).toBeCloseTo(t,7);
    expect(model.root.position.z).toBeCloseTo(-20*t,7);
    const wheel=model.wheels[0];
    // A moving axle changes the hub height while the tyre radius stays fixed.
    maxTravel=Math.max(maxTravel,Math.abs(wheel.position.y-radius));
    expect(wheel.rotation.x*radius).toBeCloseTo(-20*t,7);
    const seat=new Vector3();
    seatTransform(v,p.seat,seat);
    expect(driver.root.position.distanceTo(model.chassis.localToWorld(seat))).toBeLessThan(1e-6);
    expect(v.pos.equals(live)).toBe(true);
  }
  expect(maxTravel).toBeGreaterThan(.001);
});

it('takes the short arc across north and skips interpolation on vehicle changes and teleports',()=>{
  const ride=new RideMotion();
  const a=new Vehicle(1,{type:'rover',x:0,z:0,yaw:Math.PI-.01,team:0});
  const b=new Vehicle(2,{type:'heli',x:0,z:0,yaw:0,team:0});
  ride.capture(a);
  a.yaw=-Math.PI+.01;
  ride.sample(a,.5);
  expect(ride.pose(a).yaw).toBeCloseTo(Math.PI,7);
  ride.sample(b,.5);
  expect(ride.pose(b)).toBe(b);
  ride.capture(b);
  b.pos.z=30;
  ride.sample(b,.5);
  expect(ride.pose(b)).toBe(b);
});
