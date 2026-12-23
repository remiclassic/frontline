import { expect, test } from 'vitest';
import { Soldier } from '../src/sim/Soldier';
import { Vehicle } from '../src/sim/Vehicle';

function actor() {
  const s = new Soldier(1,'Scout',0,'rifleman');
  s.state = 'alive';
  const g = s.gait;
  const tick = (vx=0, vz=0, vy=0, dt=1/60) => g.step(s,dt,vx*dt,vz*dt,vy*dt);
  return {s,g,tick};
}

test('strokes alternate at water entry, with no splash during floating or after exit',()=>{
  const {s,g,tick}=actor();
  s.swimming=true;
  const sides:number[]=[];
  for(let i=0;i<180;i++){
    tick(0,-2.9);
    expect(g.contact).toBe(-1);
    if(g.stroke!==-1)sides.push(g.stroke);
  }
  expect(sides).toEqual([1,0,1,0]); // actor 1 starts a radian ahead of actor 0
  for(let i=0;i<150;i++){tick();expect(g.stroke).toBe(-1);}
  s.swimming=false;
  tick(0,-3);
  expect(g.stroke).toBe(-1);
});

test('a blocked AI samples the final position after collision and emits no more footsteps',()=>{
  const {s,g}=actor();
  s.pos.set(12,3,-8);
  s.sprinting=true;
  g.begin(s);
  g.requestedX=7;
  s.pos.x+=.3;
  s.pos.x-=.2;
  g.finish(s,.05);
  expect(g.vx).toBeCloseTo(2);
  expect(g.distance).toBeCloseTo(.1);
  expect(g.mode).toBe('walk');
  const phase=s.walkPhase;
  for(let i=0;i<60;i++){
    g.begin(s);
    expect(g.requestedX).toBe(0);
    g.requestedX=7;
    g.finish(s,1/60);
    expect(g.contact).toBe(-1);
  }
  expect(s.walkPhase).toBe(phase);
  expect(g).toMatchObject({speed:0,rate:0,mode:'idle',requestedX:7});
});

test.each([1.4,3.2,5.1,7.7])('the same %f m/s path gives equal phase and contacts across frame rates',speed=>{
  function travel(hz:number){
    const {s,g,tick}=actor();
    s.sprinting=speed>6;
    const contacts:number[]=[];
    for(let i=0;i<3*hz;i++){
      tick(0,-speed,0,1/hz);
      if(g.contact!==-1)contacts.push(g.contact);
    }
    expect(g.rate*g.stride).toBeCloseTo(speed);
    expect(contacts.length).toBeGreaterThan(4);
    expect(contacts.every((foot,i)=>foot===i%2)).toBe(true);
    return {phase:s.walkPhase,contacts};
  }
  const reference=travel(60);
  for(const hz of [20,30,120]){
    const sample=travel(hz);
    expect(sample.phase).toBeCloseTo(reference.phase,8);
    expect(sample.contacts).toEqual(reference.contacts);
  }
});

test('changes of pace only advance the existing clock by the latest resolved stride fraction',()=>{
  const {s,g,tick}=actor();
  tick(0,-1);
  const walkingStride=g.stride, walkingSupport=g.stance;
  for(const [speed,mode] of [[1.4,'walk'],[3.2,'jog'],[5.1,'run'],[7.7,'sprint']] as const){
    s.sprinting=mode==='sprint';
    for(let i=0;i<20;i++){
      const phase=s.walkPhase,dt=i%2?1/30:1/90;
      tick(0,-speed,0,dt);
      expect(g.mode).toBe(mode);
      expect(s.walkPhase-phase).toBeCloseTo(2*Math.PI*speed*dt/g.stride,8);
      const crossed=Math.floor(phase/Math.PI)!==Math.floor(s.walkPhase/Math.PI);
      expect(g.contact>=0).toBe(crossed);
    }
  }
  expect(g.stride).toBeGreaterThan(walkingStride);
  expect(g.stance).toBeLessThan(walkingSupport);
  const phase=s.walkPhase;
  tick();
  expect(g.accelForward).toBeLessThan(0);
  expect(s.walkPhase).toBe(phase);
  for(let i=0;i<30;i++)tick();
  tick(0,-.3);
  expect(g.contact).toBe(-1);
  expect(Math.floor(s.walkPhase/Math.PI)).toBe(Math.floor(phase/Math.PI));
});

test('all eight directions are expressed in the facing frame without rotating the actor',()=>{
  const {s,g,tick}=actor();
  s.yaw=.73;
  const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
  for(let i=0;i<8;i++){
    const forward=Math.cos(i*Math.PI/4), lateral=Math.sin(i*Math.PI/4);
    tick(3*(lateral*c-forward*sn),-3*(lateral*sn+forward*c));
    expect(g.forward).toBeCloseTo(forward);
    expect(g.lateral).toBeCloseTo(lateral);
    expect(g.speed).toBeCloseTo(3);
    expect(s.yaw).toBe(.73);
  }
  s.yaw=Math.PI-.01; tick();
  const phase=s.walkPhase;
  s.yaw=-Math.PI+.01; tick();
  expect(g.turnRate).toBeCloseTo(1.2);
  expect(g.mode).toBe('turn');
  expect(s.walkPhase).toBe(phase);
});

test('paused ticks and horizontal or vertical warps do not synthesize steps or landings',()=>{
  const {s,g,tick}=actor();
  for(let i=0;i<45;i++){ tick(0,-4); if(g.contact>=0)break; }
  expect(g.contact).toBe(0);
  const phase=s.walkPhase;
  g.step(s,0,0,0,0);
  expect(g.contact).toBe(-1);
  for(const [dx,dy] of [[80,0],[0,8]]){
    g.step(s,1/60,dx,0,dy);
    expect(g).toMatchObject({distance:0,speed:0,rate:0,contact:-1,landing:0});
    expect(s.walkPhase).toBe(phase);
  }
  tick(-1);
  expect(g.lateral).toBeCloseTo(-1);
  expect(g.speed).toBeCloseTo(1);
});

test.each([.36,-.36])('a %f m riser shortens steps temporarily without creating an airborne phase',rise=>{
  const {s,g,tick}=actor();
  tick(0,-3);
  const stride=g.stride;
  g.step(s,1/60,0,-.05,rise);
  for(let i=0;i<6;i++)tick(0,-3);
  expect(g.mode).toBe('stairs');
  expect(g.stride).toBeLessThan(stride);
  expect(g.landing).toBe(0);
  for(let i=0;i<30;i++)tick(0,-3);
  expect(g.mode).toBe('jog');
  expect(g.stride).toBeCloseTo(stride,1);
});

test('jump phases suspend steps and a longer fall produces stronger compression which settles',()=>{
  const {s,g,tick}=actor();
  s.airborne=true;
  tick(0,-3,5);
  expect(g.mode).toBe('takeoff');
  for(let i=0;i<8;i++)tick(0,-3,.2);
  expect(g.mode).toBe('air');
  tick(0,-3,-4);
  expect(g.mode).toBe('fall');
  expect(s.walkPhase).toBe(0);
  expect(g.contact).toBe(-1);
  s.airborne=false;
  tick();
  const impact=g.landing;
  expect(g.mode).toBe('land');
  for(let i=0;i<36;i++)tick();
  expect(g.landing).toBeLessThan(.01);
  expect(g.mode).toBe('idle');
  s.airborne=true;
  for(let i=0;i<24;i++)tick(0,0,-9);
  s.airborne=false;
  tick();
  expect(g.landing).toBeGreaterThan(impact);
  expect(g.landing).toBeLessThanOrEqual(1);
});

test('knockdown, seats, traversal and recovery take priority over ordinary movement',()=>{
  const {s,g,tick}=actor();
  s.sprinting=s.prone=s.crouch=s.airborne=s.vaulting=s.climbing=true;
  s.vehicle=new Vehicle(1,{x:0,z:0,yaw:0,type:'rover',team:0});
  s.knockdownT=.1;
  tick(0,-7); expect(g.mode).toBe('down');
  s.knockdownT=0;
  tick(0,-7); expect(g.mode).toBe('seated');
  s.vehicle=null;
  tick(0,-7); expect(g.mode).toBe('ladder');
  s.climbing=false;
  tick(0,-7); expect(g.mode).toBe('vault');
  expect(s.walkPhase).toBe(0);
  s.vaulting=s.airborne=false;
  tick(); expect(g.mode).toBe('recover');
  for(let i=0;i<35;i++)tick();
  expect(g.mode).toBe('crawl');
  s.prone=false;
  tick(1); expect(g.mode).toBe('crouch');
  s.state='down';
  tick(1); expect(g.mode).toBe('down');
  expect(g.contact).toBe(-1);
});
