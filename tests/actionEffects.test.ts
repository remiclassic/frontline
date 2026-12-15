import { expect, it, vi } from 'vitest';
import { ActionEffects } from '../src/render/ActionEffects';
import type { Effects } from '../src/render/Effects';
import { Soldier } from '../src/sim/Soldier';
import { Vehicle } from '../src/sim/Vehicle';

function fixture() {
  const accent=vi.fn<Effects['accent']>(), spawn=vi.fn<Effects['spawn']>();
  return { accent, spawn, effects:new ActionEffects({accent,spawn},()=>1) };
}

it('plays movement accents on action transitions without repeating on held frames',()=>{
  const {effects,accent}=fixture();
  const s=new Soldier(1,'Hawthorn',0,'leader');
  s.state='alive';
  effects.track(s,false);

  s.airborne=true;
  s.gait.vy=4;
  effects.track(s,false);
  effects.track(s,false);
  s.gait.relaunchTime=.03;
  effects.track(s,false);
  effects.track(s,false);
  s.gait.kick=.6;
  effects.track(s,false);
  effects.track(s,false);
  s.airborne=false;
  s.gait.kick=0;
  s.gait.landing=.7;
  effects.track(s,false);
  effects.track(s,false);
  s.gait.dodge=.8;
  effects.track(s,true);
  effects.track(s,true);

  expect(accent.mock.calls.map(call=>call[0])).toEqual(['ring','ring','slash','ring']);
});

it('sends debris away from contact on either wall and suppresses it with reduced motion',()=>{
  const {accent,spawn,effects}=fixture();
  const s=new Soldier(1,'Hawthorn',0,'leader');
  s.yaw=Math.PI/2;
  s.gait.wallSide=1;
  effects.wallContact(s,false,false);
  expect(spawn).toHaveBeenCalledTimes(2);
  expect(spawn.mock.calls.every(q=>q[2]<s.pos.z&&q[5]>0)).toBe(true);
  expect(accent).not.toHaveBeenCalled();
  spawn.mockClear();
  s.gait.wallSide=-1;
  effects.wallContact(s,true,false);
  expect(spawn.mock.calls.every(q=>q[2]>s.pos.z&&q[5]<0)).toBe(true);
  expect(accent.mock.calls[0][0]).toBe('slash');
  expect(accent.mock.calls[0][8]).toBeCloseTo(-1);
  spawn.mockClear();
  effects.wallContact(s,true,true);
  expect(spawn).not.toHaveBeenCalled();
  expect(accent).toHaveBeenCalledOnce();
});

it('spreads vehicle wake cues by distance and suppresses them under reduced motion',()=>{
  const {effects,accent}=fixture();
  const boat=new Vehicle(1,{team:0,x:0,z:0,yaw:0,type:'boat'});
  boat.speed=15;
  effects.ride(boat,boat.pos.y,false);
  effects.ride(boat,boat.pos.y,false);
  boat.pos.z-=1.5;
  effects.ride(boat,boat.pos.y,false);
  expect(accent).not.toHaveBeenCalled();
  boat.pos.z-=1.5;
  effects.ride(boat,boat.pos.y,false);
  expect(accent).toHaveBeenCalledOnce();
  expect(accent.mock.calls[0][0]).toBe('ring');
  boat.pos.z-=4;
  effects.ride(boat,boat.pos.y,true);
  expect(accent).toHaveBeenCalledOnce();
});
