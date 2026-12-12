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
