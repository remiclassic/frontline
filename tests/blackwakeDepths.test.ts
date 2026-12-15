import { describe, expect, it } from 'vitest';
import { BlackwakeRun, validWakeTransition, type WakeInput } from '../src/sim/Blackwake';
import { range } from '../src/sim/DungeonFloor';
import { Expedition } from './blackwakeDriver';

const wait:WakeInput={x:0,z:0,attack:false,dodge:false,skill:false,use:false};

describe('Blackwake navigation and fire control',()=>{
  for(const route of ['alongside','beacon'] as const)for(const first of ['baker','porter'] as const){
    it('guides Story at 90 Hz with held Fire, Use and Pulse · '+route+' '+first,()=>{
      const run=new BlackwakeRun({route,first,assist:true,difficulty:'story',medic:false});
      let c=run.snapshot();
      const zones=new Set([run.zone]);
      for(let i=0;i<90*240&&!run.dead&&!run.finished;i++){
        const prev=run.revision,hero=run.hero;
        run.step(1/90,{...wait,attack:true,use:true,skill:true,yaw:run.aimYaw,pitch:run.aimPitch,
          origin:{x:hero.x,y:run.eyeHeight,z:hero.z}});
        if(prev!==run.revision){
          expect(validWakeTransition(c,run.snapshot())).toBe(true);
          c=run.snapshot();
          zones.add(run.zone);
        }
      }
      expect(run.finished,JSON.stringify([run.zone,run.prompt,run.hero,run.objective,run.target])).toBe(true);
      expect(zones).toEqual(new Set(['coast','gatehouse','canal','works','chapel','sanctum','well','done']));
    },15000);
  }
  it('races the tide, finds a key before the gatehouse and returns through a different waterway',()=>{
    const test=new Expedition({difficulty:'normal',cls:'medic',medic:true,route:'alongside'});
    test.interact('cargo');
    test.door('canal');
    const r=test.r;
    test.until(()=>r.prompt==='Board skiff',14,r.skiff);
    test.step(undefined,true);
    expect(r.aboard).toBe(true);
    test.until(()=>r.hero.z<0,4,{x:0,z:-8});
    test.step(undefined,true);
    expect(r.aboard).toBe(false);
    test.door('works');
    test.interact('key');
    test.interact('portal',f=>f.to==='canal'&&f.entry==='east');
    expect(r.zone).toBe('canal');
    expect(r.hero.x).toBeGreaterThan(0);
    test.door('coast');
    expect(r.snapshot().depths?.key).toBe(true);
  },15000);

  for(const difficulty of ['normal','veteran'] as const)it('finds both shortcuts, wins the toll trial, solves the pumps and recovers the diver’s hoard · '+difficulty,()=>{
    const test=new Expedition({difficulty,cls:'rifleman',medic:false,route:'alongside'});
    const r=test.r;
    test.ascend();
    test.door('spire');
    const low=r.hero.y;
    test.interact('lift');
    expect(r.hero.y-low).toBeGreaterThan(7);
    test.interact('trial');
    const platform={x:1,z:-26};
    for(let i=0;i<1800&&r.trialTime>0;i++)test.step(range(r.hero,platform)>2?platform:undefined);
    expect(r.trialTime).toBe(0);
    expect(r.snapshot().depths?.trial).toBe(true);
    test.door('works');
    test.interact('inscription');
    test.interact('valve',f=>f.rune===1);
    expect(r.zones.some(z=>z.kind==='blast')).toBe(true);
    expect(r.fixtures.find(f=>f.to==='vault')?.active).toBe(false);
    for(const n of [3,1,2])test.interact('valve',f=>f.rune===n);
    test.door('vault');
    for(const n of [1,2,1]){
      test.interact('valve',f=>f.rune===n);
      test.until(()=>!r.boss||!!r.boss.armor,40);
    }
    expect(r.snapshot().depths?.boss).toBe(true);
    test.interact('hoard');
    expect(r.snapshot().depths?.prize).toBe(true);
    test.door('spire');
    test.door('sanctum');
    expect(r.snapshot().room).toBe(3);
    const save=r.snapshot();
    expect(validWakeTransition(save,{...save,depths:{...save.depths!,prize:false}})).toBe(false);
  },20000);

  it('rotates the tide on paid returns and keeps both East Bridge benefits distinct',()=>{
    const o={assist:false,medic:false,difficulty:'normal' as const};
    const home=new BlackwakeRun({...o,cycle:1,post:'evacuate'});
    const post=new BlackwakeRun({...o,cycle:2,post:'hold'});
    expect(home.ally.max-post.ally.max).toBe(20);
    expect(post.reserve-home.reserve).toBe(post.capacity);
    expect(home.tideCard?.name).not.toBe(post.tideCard?.name);
    expect(new BlackwakeRun({...o,cycle:4}).tideCard?.name).toBe(home.tideCard?.name);
    expect(new BlackwakeRun({...o,cycle:3,difficulty:'story'}).tideCard).toBeUndefined();
  });
  for(const difficulty of ['normal','veteran'] as const){
    for(const cycle of [1,2,3])it('clears paid return '+cycle+' · '+difficulty,()=>{
      const test=new Expedition({difficulty,cycle,post:cycle===2?'hold':'evacuate',cls:'rifleman',
        medic:false,route:'alongside',first:'porter',build:{power:1.14,shield:6,health:10,crit:.08,aid:.16}});
      test.ascend();
      test.interact('seal');
      test.until(()=>test.r.fixtures.some(f=>f.to==='well'&&f.active),40,{x:0,z:-17});
      test.door('well');
      test.until(()=>test.r.finished,75);
      expect(test.r.tideCard).toBeDefined();
    },15000);
    for(const cls of ['rifleman','marksman'] as const){
      it('clears all three bosses using only player inputs · '+difficulty+' '+cls,()=>{
        const test=new Expedition({difficulty,cls,medic:false,route:'alongside',first:'porter'});
        test.ascend();
        test.interact('seal');
        test.until(()=>test.r.fixtures.some(f=>f.to==='well'&&f.active),40,{x:0,z:-17});
        test.door('well');
        test.until(()=>test.r.finished,75);
        expect(test.r.shotId).toBeGreaterThan(20);
        expect(test.anchors.size).toBe(4);
        expect(test.r.snapshot().depths?.key).toBe(true);
        expect(test.visited).toEqual(new Set(['coast','gatehouse','canal','works','chapel','sanctum','well','done']));
      },15000);
    }
  }
});
