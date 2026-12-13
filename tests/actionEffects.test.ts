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
