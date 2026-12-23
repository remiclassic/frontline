import { expect,test } from 'vitest';
import { Vector3 } from 'three/webgpu';
import type { DirtClod } from '../src/sim/DirtClod';
import type { Match } from '../src/sim/Match';
import { dirtWarning,valleyTrail } from '../src/ui/ValleyHUD';

const toss=(x:number,remaining:number,boss=false)=>({
  source:{pos:new Vector3(0,0,15)},target:new Vector3(x,0,0),boss,radius:3.2,tell:1.1,span:.9,remaining,
} as DirtClod);

test('warn only inside a dirt ring and count down the first hit across simultaneous throws',()=>{
  const player=new Vector3(0,1,0);
  const ally=toss(12,.25),leader=toss(1,.9),boss=toss(0,1.45,true);
  expect(dirtWarning([ally],player,0)).toBeUndefined();
  const cue=dirtWarning([boss,leader,ally],player,0);
  expect(cue?.source).toContain('↓ Pack leader');
  expect(cue?.time).toBe('0.9 s');
  expect(cue?.left).toBeCloseTo(.45);
  expect(dirtWarning([leader,boss],player,0)).toEqual(cue);
  expect(dirtWarning([boss],player,0)?.source).toContain('Thornback');
  expect(dirtWarning([boss,leader],new Vector3(6,1,0),0)).toBeUndefined();
});

test('a cave alerts at detection range, gives way to an imminent lunge and clears when sealed',()=>{
  const player={pos:new Vector3()};
  const cave={hp:160,cave:true,wave:4,pos:new Vector3(0,0,-88)};
  const lead={hp:300,alert:true,pos:new Vector3(0,0,-32)};
  const mini={hp:42,phase:'chase',pos:new Vector3(0,0,-4),target:player,pack:lead,routed:false};
  const valley={herd:[cave,lead,mini],leaders:[lead],caves:[cave],wet:()=>false};
  const m={player,hunt:{valley}} as unknown as Match;
  expect(valleyTrail(m,0).label).toContain('Panic wave');
  mini.phase='windup';
  expect(valleyTrail(m,0).tone).toBe('danger');
  mini.phase='recover';
  cave.hp=0;
  expect(valleyTrail(m,0).label).toContain('stop dirt throws');
  mini.routed=true;
  expect(valleyTrail(m,0).label).toContain('crowned leader');
});
