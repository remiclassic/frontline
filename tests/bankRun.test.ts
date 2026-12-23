import { expect, test } from 'vitest';
import { BankRun, channel, type BankInput } from '../src/sim/BankRun';
import type { QuayRoute } from '../src/core/Quay';

const hold:BankInput={throttle:0,helm:0,brake:true,action:true};
const ahead:BankInput={throttle:1,helm:0,brake:false,action:false};
function play(r:BankRun,seconds:number,input:BankInput,until:()=>boolean=()=>false,hz=60){
  for(let i=0;i<Math.ceil(hz*seconds)&&!until();i++)r.step(1/hz,input);
}
for(const route of ['alongside','beacon'] as QuayRoute[]){
  test.each([20,60,120])('Guide follows '+route+' from both approaches at %i fps',hz=>{
    for(const cp of [0,1] as const){
      const run=new BankRun(route,cp);
      run.guide=true;
      play(run,95,ahead,()=>run.crossed,hz);
      expect(run).toMatchObject({opened:2,phase:'landing',checkpoint:1,crossed:true,first:undefined,finished:false});
      expect(run.lamps).toBe(route==='beacon'?2:0);
      const dock=new BankRun(route,2);
      dock.guide=true;
      play(dock,5,{...ahead,helm:1},()=>!!dock.first,hz);
      expect(dock).toMatchObject({first:'porter',second:undefined,phase:'meet'});
      play(dock,5,ahead,()=>dock.finished,hz);
      expect(dock).toMatchObject({first:'porter',second:'baker',finished:true});
    }
  });
}
test('Pilot opens each stopped lock by calling Iona, steers to the pier and secures the line',()=>{
  const r=new BankRun('alongside');
  // Correct the heading with digital taps following the lit channel.
  for(let i=0;i<2;i++){
    for(let f=0;f<1600&&!r.call;f++){
      const x=channel(r.boat.z-4)-r.boat.x;
      r.step(1/60,{...ahead,helm:Math.abs(x)>.4?Math.sign(x):0});
    }
    expect(r.call).toBe(true);
    play(r,2,{...hold,action:false});
    expect(r.opened).toBe(i);
    play(r,1.46,hold);
    expect(r.opened).toBe(i+1);
    expect(r.checkpoint).toBe(1);
  }
  play(r,10,ahead,()=>r.phase==='moor');
  expect(r.phase).toBe('moor');
  play(r,2,{...ahead,helm:-1});
  for(let f=0;f<1500&&r.distance>3;f++){
    r.step(1/60,{...ahead,helm:Math.abs(r.boat.z+56)>.7?-Math.sign(r.boat.z+56):0});
  }
  play(r,1.7,hold);
  expect(r.phase).toBe('landing');
  play(r,4,hold);
  expect(r.crossed).toBe(true);
});
test('A guide can take over when pinned against a tide lock or the east quay',()=>{
  for(const side of [-1,0,1]){
    const r=new BankRun('alongside');
    for(let pass=0;pass<3;pass++){
      play(r,37,{...ahead,helm:side});
      r.guide=true;
      play(r,65,ahead,()=>pass===0?r.opened>0&&r.opening[0]>=1:pass===1?r.phase==='moor':r.crossed);
      r.guide=false;
      if(pass<2)expect(r.opened).toBe(pass+1);
    }
    expect(r.crossed).toBe(true);
  }
});
test('Signal leader climbs both sides of the trail, then aims and waits for a safe tide',()=>{
  const r=new BankRun('beacon');
  play(r,10,ahead);
  expect(r).toMatchObject({walk:17,lamps:0});
  play(r,2.4,{...hold,helm:-1});
  expect(r.lamps).toBe(1);
  play(r,10,ahead);
  play(r,3.4,{...hold,helm:1});
  expect(r.lamps).toBe(2);
  play(r,8,ahead);
  expect(r).toMatchObject({phase:'signal',checkpoint:1,signalling:true});
  play(r,6,hold);
  expect(r.opened).toBe(0);
  for(let i=0;i<2;i++){
    play(r,24,hold,()=>r.signalling);
    play(r,4,{...hold,action:false,helm:Math.sign(-r.error)},()=>r.aligned);
    expect(r.aligned).toBe(true);
    play(r,8,{...hold,action:false},()=>!r.green);
    play(r,.37,hold);
    expect(r.opened).toBe(i);
    play(r,8,hold,()=>r.opened>i);
    expect(r.opened).toBe(i+1);
  }
  play(r,34,hold);
  expect(r.crossed).toBe(true);
});
test('Both conversation orders work manually and survive a recovery or a resume',()=>{
  for(const side of [-1,1]){
    const r=new BankRun('alongside',2);
    play(r,4,{...ahead,helm:side});
    expect(r.nearby).toBe(true);
    expect(r.first).toBeUndefined();
    play(r,.7,hold);
    r.reset();
    expect(r.first).toBe(side<0?'baker':'porter');
    const saved=new BankRun('alongside',2,r.first);
    play(saved,3,{...ahead,helm:-side});
    play(saved,.7,hold);
    expect(saved.finished).toBe(true);
    expect(saved.second).not.toBe(r.first);
  }
});
