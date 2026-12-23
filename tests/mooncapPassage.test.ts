import {expect,test} from 'vitest';
import {Passage} from '../src/core/MooncapPassage';
import {validFreight,emptyFreight} from '../src/core/MooncapTrade';

test('patrol movement, brakes and escort radius affect the crossing',()=>{
  const sim=new Passage('dock',true,false,true);
  expect(sim.guards).toHaveLength(3);
  for(let i=0;i<35;i++)sim.tick(1/60,0,1,false);
  expect(sim.guards[0].x).toBeGreaterThan(1);
  sim.tick(.1,0,1,true);
  expect(Math.abs(sim.vz)).toBeLessThan(1);
  for(const escort of [true,false]){
    const c=new Passage('dock',false,escort,false);
    c.player.z=-7.25;
    const hp=c.hp;
    c.tick(.01,0,0,false);
    expect(c.hp).toBe(escort?hp:hp-1);
  }
});
test('inlet is navigable without an escort',()=>{
  const s=new Passage('dock',true,false,false);
  for(const [x,z] of [[-4,-4],[4,-19],[4,-26],[-3,-34]]){
    for(let i=0;i<400&&!s.result;i++){
      const dx=x-s.player.x,dz=s.player.z-z;
      if(Math.hypot(dx,dz)<.6)break;
      s.tick(1/60,dx,dz,false);
    }
  }
  expect(s.result).toBe('won');
});
test('raiders can defeat an idle Captain and stop attacking after defeat',()=>{
  for(const site of ['west','east'] as const){
    const s=new Passage(site,false,false,false);
    for(let i=0;i<500;i++)s.tick(.1,0,0,false);
    expect(s.result).toBe('lost');
    expect(s.hp).toBe(0);
  }
});
test('old manifests remain valid and premature wins are rejected',()=>{
  const f=emptyFreight();
  expect(validFreight(f)).toBe(true);
  expect(validFreight({...f,arrived:true})).toBe(false);
  expect(validFreight({...f,stamped:true})).toBe(false);
  expect(validFreight({...f,cleared:'east'})).toBe(false);
  expect(validFreight({...f,order:1,route:'beacon'})).toBe(true);
});
