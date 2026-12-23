import { expect, test } from 'vitest';
import { QUAY_PAR } from '../src/core/Quay';
import { gates, pilotAt, QuayRun, type QuayInput } from '../src/sim/QuayRun';

// Use the public controls, including digital steering and braking. No position
// edits or forced phase changes, even to get to the later rescue objectives.
const ahead:QuayInput={helm:0,throttle:1,brake:false};
const stop:QuayInput={helm:0,throttle:0,brake:true};
const helm=(side:-1|1):QuayInput=>({...ahead,helm:side});
function drive(run:QuayRun,input:QuayInput,seconds:number,done=()=>false,hz=60){
  for(let i=0;i<Math.round(hz*seconds)&&!done();i++)run.step(1/hz,input);
}

test('the rival crosses each gate on schedule and the unassisted course can be won',()=>{
  const run=new QuayRun();
  for(const [i,t] of [6.45,12.8,QUAY_PAR].entries()){
    const p=pilotAt(t);
    expect(p.z).toBeCloseTo(gates[i].z);
    expect(Math.abs(p.x-gates[i].x)).toBeLessThan(9);
    expect(Number.isFinite(p.yaw)).toBe(true);
  }
  drive(run,ahead,6,()=>run.gate===1);
  expect(run.gate).toBe(1);
  drive(run,helm(-1),.37);
  drive(run,ahead,8,()=>run.gate===2);
  expect(run.gate).toBe(2);
  drive(run,helm(1),.8);
  drive(run,ahead,8,()=>run.gate===3);
  expect(run).toMatchObject({gate:3,phase:'choice',assisted:false,misses:0});
  expect(run.time).toBeLessThan(QUAY_PAR);
  const finish=run.time,boat={...run.boat};
  drive(run,ahead,10);
  expect(run.time).toBe(finish);
  expect(run.boat).toEqual(boat);
});

test('a missed gate stays active, and recovery keeps the previous gate and clock',()=>{
  const run=new QuayRun();
  drive(run,ahead,6,()=>run.gate===1);
  const previous={x:run.boat.x,z:run.boat.z};
  drive(run,ahead,13);
  expect(run).toMatchObject({phase:'race',gate:1,misses:1});
  expect(run.target).toMatchObject(gates[1]);
  const before=run.time;
  run.reset();
  expect(run.boat).toMatchObject(previous);
  expect(run.speed).toBe(0);
  expect(run.time).toBe(before);
  run.guide=true;
  drive(run,stop,.25);
  expect(run.assisted).toBe(false);
  drive(run,ahead,25);
  expect(run).toMatchObject({gate:3,phase:'choice',assisted:true});
  expect(run.time).toBeGreaterThan(QUAY_PAR);
});

test('alongside requires three continuous slow seconds and a separate trip back to the pier',()=>{
  const run=new QuayRun('alongside');
  const start=run.ferryX;
  drive(run,helm(1),.1);
  drive(run,ahead,4.35);
  expect(run.ferryX).toBeGreaterThan(start);
  expect(run.inRing).toBe(true);
  expect(run.progress).toBe(0);
  drive(run,stop,2.9);
  expect(run.phase).toBe('alongside');
  expect(run.progress).toBeGreaterThan(.75);
  drive(run,stop,.6,()=>run.phase==='boarding');
  expect(run.phase).toBe('boarding');
  drive(run,ahead,1);
  expect(run.phase).toBe('boarding');
  drive(run,stop,2,()=>run.phase==='return');
  expect(run.phase).toBe('return');
  expect(run.progress).toBe(0);
  expect(run.finished).toBe(false);
  const loaded={...run.boat};
  drive(run,ahead,1.5);
  run.reset();
  expect(run.phase).toBe('return');
  expect(run.boat).toEqual(loaded);
  drive(run,ahead,8,()=>run.inRing);
  drive(run,stop,2,()=>run.phase==='arrival');
  expect(run).toMatchObject({phase:'arrival',finished:false,assisted:false,time:0});
  drive(run,stop,4);
  expect(run.finished).toBe(true);
});

test('the beacon route needs a landing, a climb and both aligned lights before the launch can arrive',()=>{
  const run=new QuayRun('beacon');
  drive(run,ahead,5,()=>run.inRing);
  drive(run,stop,1);
  expect(run.phase).toBe('dock');
  expect(run.progress).toBeGreaterThan(0);
  drive(run,stop,1,()=>run.phase==='walk');
  expect(run.phase).toBe('walk');
  const foot=run.walker;
  drive(run,ahead,3);
  expect(run.progress).toBeCloseTo(.52,1);
  expect(run.walker.y).toBeGreaterThan(foot.y);
  drive(run,ahead,4,()=>run.phase==='light');
  expect(run.walker.x).toBe(56);
  expect(run.phase).toBe('light');
  drive(run,helm(-1),.36);
  drive(run,stop,.4);
  expect(run.progress).toBeGreaterThan(0);
  drive(run,helm(1),.36);
  expect(run).toMatchObject({lit:0,misses:1,progress:0});
  drive(run,helm(-1),.36);
  drive(run,stop,1);
  expect(run.lit).toBe(1);
  run.reset();
  expect(run).toMatchObject({phase:'light',lit:1,misses:2});
  drive(run,helm(1),.83);
  drive(run,stop,1.5);
  expect(run).toMatchObject({lit:2,phase:'arrival',finished:false,assisted:false,time:0});
  drive(run,stop,9);
  expect(run.finished).toBe(true);
});

test.each([20,60,120])('guided steering reaches every objective at %i fps without skipping steps',hz=>{
  const race=new QuayRun();
  race.guide=true;
  drive(race,ahead,30,()=>false,hz);
  expect(race).toMatchObject({phase:'choice',gate:3,assisted:true});
  for(const route of ['alongside','beacon'] as const){
    const run=new QuayRun(route);
    run.reset();run.reset();
    run.guide=true;
    const phases=new Set([run.phase]);
    for(let i=0;i<hz*60&&!run.finished;i++){
      run.step(1/hz,ahead);
      phases.add(run.phase);
    }
    expect([...phases]).toEqual(route==='alongside'?['alongside','boarding','return','arrival']:['dock','walk','light','arrival']);
    expect(run).toMatchObject({finished:true,assisted:true,misses:2,time:0});
  }
});
