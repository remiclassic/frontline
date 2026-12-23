import { expect,it } from 'vitest';
import { Highlights } from '../src/ui/Highlights';
import type { Match } from '../src/sim/Match';
it('caps replay history and captures independent positions',()=>{
  const h=new Highlights(),s={pos:{x:0,z:4},state:'alive',team:0,isPlayer:true};
  const m={time:0,objectives:[],vehicles:[],soldiers:[s],player:s,tickets:[20,30]} as unknown as Match;
  for(let i=0;i<500;i++){s.pos.x=i;m.time=i/2;h.record(m);h.record(m);}
  expect(h.frames).toHaveLength(180);
  expect(h.frames[0].points[0]).toBe(320);
  h.clear();expect(h.frames).toHaveLength(0);
});
it('records friendly tickets first and identifies the player in a vehicle',()=>{
  const h=new Highlights(),v={pos:{x:10,z:20},team:1,alive:true};
  const m={time:5,objectives:[],vehicles:[v],soldiers:[],player:{team:1,vehicle:v},tickets:[10,40]} as unknown as Match;
  h.record(m);
  expect(h.frames[0].tickets).toEqual([40,10]);
  expect([...h.frames[0].points]).toEqual([10,20,0,4]);
});
it('marks objective control changes only once and resets between matches',()=>{
  const h=new Highlights(),o={owner:-1,def:{x:1,z:3}};
  const m={time:0,objectives:[o],vehicles:[],soldiers:[],player:{team:1},tickets:[1,1]} as unknown as Match;
  h.record(m);o.owner=1;m.time=0.53;h.record(m);m.time=1.22;h.record(m);
  expect(h.frames.map(f=>f.event)).toEqual([undefined,'A · Allies',undefined]);
  h.clear();o.owner=0;h.record(m);expect(h.frames[0].event).toBeUndefined();
});
