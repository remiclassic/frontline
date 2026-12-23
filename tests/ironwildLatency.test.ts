import {expect,it} from 'vitest';
import {RemoteActors} from '../src/core/ActorSnapshot';
import {Soldier} from '../src/sim/Soldier';

// Play a 20 Hz stream with 30–140 ms delay,
// packet reordering, and every seventh update lost. The animation renderer
// consumes an interpolated pose 250 ms behind the sample source.
for(const hz of [30,60,120])it('keeps remote combat actions ordered at '+hz+' Hz',()=>{
 const s=new Soldier(12,'Hawthorn',0,'rifleman');
 s.state='alive';s.spawnCount=1;s.gait.active=true;
 const remote=new RemoteActors([s],[]),packets=[];
 for(let i=0;i<=120;i++){
  const t=i/20;
  s.pos.x=t*3;s.gait.mode='run';s.walkPhase=t*4%(2*Math.PI);
  s.reloadT=t>=1?Math.max(0,2-t):0;
  if(i===47)s.impact(t,-2,0,12);
  if(i>=75)s.cur=1;
  if(i%7!==6)packets.push({at:t+[.14,.03,.07,.08][i%4],data:RemoteActors.capture(t,[s],[])});
 }
 packets.sort((a,b)=>a.at-b.at);
 let next=0,last=0,changes=0,impacts=0;
 const actor=remote.people[0];
 let slot=0,hit=-99;
 for(let i=0;i<hz*6;i++){
  const t=i/hz;
  while(next<packets.length&&packets[next].at<=t+.25)expect(remote.push(packets[next++].data)).toBe(true);
  expect(remote.sample(t)).toBe(true);
  expect(actor.pos.x).toBeCloseTo(3*t,4);
  expect(actor.pos.x).toBeGreaterThanOrEqual(last);
  if(actor.cur!==slot){slot=actor.cur;changes++;expect(t).toBeGreaterThanOrEqual(3.75)}
  if(actor.impactAt!==hit){hit=actor.impactAt;impacts++;expect(t).toBeGreaterThanOrEqual(2.35)}
  if(t>1.15&&t<1.85)expect(actor.reloadT).toBeCloseTo(2-t,4);
  last=actor.pos.x;
 }
 expect(changes).toBe(1);expect(impacts).toBe(1);
});
