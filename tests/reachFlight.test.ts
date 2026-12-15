import { Euler, Vector3 } from 'three/webgpu';
import { expect, onTestFinished, test } from 'vitest';
import { flagshipBattle } from '../src/core/Battlefields';
import { angleDiff } from '../src/core/math';
import { ReachFlight } from '../src/sim/ReachFlight';
import { cleanup, match, seed, world } from './harness';

const dt=1/60;
function scene() {
  const w=world('titans-reach');
  seed(481);
  const m=match(w,flagshipBattle(true));
  onTestFinished(()=>cleanup(w,m));
  const c=m.colossus!, u=c.units[0], t=c.assault!.turrets;
  const f=new ReachFlight(m,u), r=t.rival;
  const step=(seconds:number)=>{
    for(let i=0;i<Math.round(seconds/dt);i++){
      m.time+=dt;
      r.tick(dt);
      f.tick(dt);
    }
  };
  step(.1);
  return {m,w,u,t,r,f,step,camp:t.stations.find(s=>!s.deck)!};
}

test('opening ascent eases into a steady hover with a cable sight on the nearest ankle',()=>{
  const {camp,f,r,step}=scene();
  expect(f.launch(camp)).toBe(true);
  expect(f.launch(camp)).toBe(false);
  const start=f.pos.clone();
  step(.1);
  expect(f.phase).toBe('launch');
  expect(f.pos.y-start.y).toBeLessThan(2);
  step(1.4);
  expect(f.phase).toBe('flying');
  expect(f.altitude).toBeGreaterThan(50);
  const aim=new Vector3(0,0,-1).applyEuler(new Euler(f.aimPitch,f.aimYaw,0,'YXZ'));
  const best=Math.max(...r.ankles.map(a=>aim.dot(a.clone().sub(f.pos).normalize())));
  expect(best).toBeGreaterThan(.999);
  const hover=f.pos.clone();
  f.control(-1.5,-1.3,0,0,0,false);
  step(2);
  expect(f.pos.distanceTo(hover)).toBeLessThan(.001);
  expect(f.aimPitch).toBe(-1.3);
  expect(Math.abs(f.pitch)).toBeLessThan(.35);
});

test('forward, reverse, strafe, climb and boost respond independently and brake on release',()=>{
  const {camp,f,step}=scene();
  f.launch(camp);step(1.4);
  const start=f.pos.clone(),east=-Math.PI/2;
  f.control(east,-1,1,0,0,false);step(1);
  expect(f.pos.x-start.x).toBeGreaterThan(35);
  expect(f.velocity.x).toBeCloseTo(46,0);
  expect(f.pos.z).toBeCloseTo(start.z);
  f.control(east,1,1,0,0,true);step(1);
  expect(f.velocity.x).toBeGreaterThan(77);
  expect(f.boosting).toBe(true);
  f.control(east,0,-1,0,0,false);step(1.5);
  expect(f.velocity.x).toBeCloseTo(-29,0);
  f.control(east,0,0,1,1,true);step(1);
  expect(f.velocity.z).toBeGreaterThan(62);
  expect(f.roll).toBeLessThan(-.45);
  expect(f.pos.y).toBeGreaterThan(start.y+25);
  f.control(east,0,0,0,0,false);
  const z=f.pos.z;
  step(1);
  expect(f.pos.z-z).toBeLessThan(8);
  expect(f.speed).toBeLessThan(.2);
  expect(f.boosting).toBe(false);
  f.control(east,0,0,0,-1,false);step(1);
  expect(f.velocity.y).toBeLessThan(-24);
});

for(const side of [-1,1])test('orbit '+side+' sweeps past 180° even while the view turns away',()=>{
  const {camp,f,r,u,step}=scene();
  u.active=true;
  f.launch(camp);step(1.5);
  f.circle=true;
  const hub=r.unit.pos, angle=()=>Math.atan2(f.pos.x-hub.x,f.pos.z-hub.z);
  let last=angle(), sweep=0;
  const boost=side>0;
  for(let i=0;i<(boost?205:300);i++){
    // Include a rapid independent look input in the middle of the wrap.
    f.control(f.aimYaw+(i===50?2.6:0),f.aimPitch,0,side,0,boost);
    step(dt);
    sweep+=angleDiff(last,angle());
    last=angle();
  }
  const radius=()=>Math.hypot(f.pos.x-hub.x,f.pos.z-hub.z);
  expect(side*sweep).toBeGreaterThan(Math.PI);
  expect(radius()).toBeCloseTo(60,0);
  expect(Math.abs(angleDiff(f.aimYaw,angle()))).toBeLessThan(.1);
  f.control(f.aimYaw,f.aimPitch,1,0,0,false);step(3);
  expect(radius()).toBeCloseTo(42,0);
  f.control(f.aimYaw,f.aimPitch,-1,0,0,false);step(4);
  expect(radius()).toBeCloseTo(92,0);
  expect(f.altitude).toBeGreaterThan(12);
});

test('a low boosted pass clears the giants, gate, gears and valley edge, then returns across the map',()=>{
  const {camp,f,u,step,w}=scene();
  f.launch(camp);step(1.4);
  f.control(-Math.PI/2,-1,1,0,-1,true);
  let margin=Infinity,gate=0,gears=0,deck=0;
  for(let i=0;i<1200;i++){
    step(dt);
    const {x,y,z}=f.pos;
    margin=Math.min(margin,f.altitude,y-w.col.groundTop(x,z,Infinity));
    if(Math.abs(x-380)<1)gate=y;
    if(Math.abs(x-605)<1)gears=y;
    if(Math.abs(x-u.pos.x)<1)deck=y-u.deck.y;
  }
  expect(deck).toBeGreaterThan(18);
  expect(margin).toBeGreaterThan(10);
  expect(gate).toBeGreaterThan(125);
  expect(gears).toBeGreaterThan(145);
  expect(f.limited).toBe(true);
  expect(f.pos.x).toBeGreaterThan(700);
  expect(f.recall()).toBe(true);
  expect(f.recall()).toBe(false);
  step(4.1);
  expect(f.phase).toBe('parked');
  expect(f.pos.x).toBeCloseTo(camp.pos.x);
  expect(f.pos.z).toBeCloseTo(camp.pos.z);
});

test('every station supports cancelling ascent, returning to a moving deck, and a clean relaunch',()=>{
  const {f,t,u,step}=scene();
  for(const s of t.stations){
    expect(f.launch(s)).toBe(true);
    step(.25);
    expect(f.recall()).toBe(true);
    const y=f.pos.y;
    step(dt);
    expect(f.pos.y).toBeLessThanOrEqual(y);
    step(1.6);
    expect(f.active).toBe(false);
    expect(f.pos.x).toBeCloseTo(s.pos.x);
    expect(f.pos.z).toBeCloseTo(s.pos.z);
  }
  const seat=t.stations[1];
  f.launch(seat);step(1.5);
  f.control(-Math.PI/2,0,1,0,0,true);step(4);
  f.recall();
  for(let i=0;f.active && i<5/dt;i++){
    u.pos.x+=.15;u.deck.x+=.15;seat.pos.x+=.15;
    step(dt);
  }
  expect(f.active).toBe(false);
  expect(f.pos.x).toBeCloseTo(seat.pos.x);
  expect(f.pos.y).toBeCloseTo(seat.pos.y+6);
  expect(f.pos.z).toBeCloseTo(seat.pos.z);
  f.launch(seat);
  f.control(0,0,1,0,1,true);
  f.circle=true;
  f.cancel();
  expect(f.circle).toBe(false);
  f.launch(seat);step(2);
  expect(f.speed).toBeLessThan(.01);
});
