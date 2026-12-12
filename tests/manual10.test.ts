import {expect,test} from 'vitest';
import {world,match,seed,cleanup} from './harness';
test.each([0.05,0.033,0.016])('player dispatch back from HQ (%f)',dt=>{
  seed(18);
  const w=world('valley',undefined,true),m=match(w,{teamSize:6,events:false,transport:'recovery'});
  m.setCommanding(true);
  const t=0,cmd=m.commanders[t];cmd.auto=false;
  const [s,p]=m.teams[t].filter(q=>q.ai);
  for(const o of m.soldiers)o.respawnT=999;
  m.spawn(s,'hq');m.spawn(p,'hq');
  const v=m.vehicles.find(o=>o.team===t&&o.spec.heal)!;
  s.ai!.thinkT=1e6;s.pos.copy(v.pos);s.pos.x+=1.8;
  p.pos.copy(v.pos);p.pos.x-=13;p.hp=0;p.state='down';p.downT=35;
  // This fixture starts inside a tree trunk on Valley. The casualty must
  // leave the overlap even though normal infantry movement is suspended.
  expect(m.col.resolveCircle(p.pos.clone(),0.4,p.pos.y,0.9)).toBe(true);
  expect(cmd.requestSupport('medical')).toBe('');
  let travel=0,final='';
  const origin=p.pos.clone();
  m.tasks.report=r=>{if(r.duty==='transport') final=r.outcome};
  for(let i=0;i<30/dt&&!final;i++){
    m.update(dt);
    if(i===0)expect(p.pos.distanceTo(origin)).toBeGreaterThan(0.3);
    if(p.vehicle===v)travel=Math.max(travel,p.pos.distanceTo(origin));
  }
  expect(travel).toBeGreaterThan(10);
  expect(p.vehicle).toBeNull();expect(p.state).toBe('alive');
  expect(final).toBe('complete');cleanup(w,m);
});
