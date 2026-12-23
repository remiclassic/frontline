import {expect,it} from 'vitest';
import {cleanup,match,run,seed,world} from './harness';
import {fieldBattle} from '../src/core/Battlefields';
import {WATER_Y} from '../src/world/Layout';
import {compareRegisters} from '../src/world/atlas/Memory';

it('compares the two fragments once both have been recovered',()=>{
  expect(compareRegisters('arrival')).toBe('');
  expect(compareRegisters('departure')).toContain('third passenger');
});

it('Ebbgate launches both teams on water and changes route costs with the tide',()=>{
  seed(44);
  const w=world('ebbgate'),m=match(w,fieldBattle('ebbgate'));
  const boats=m.vehicles.filter(v=>v.type==='boat');
  expect(boats.length).toBeGreaterThanOrEqual(4);
  expect(new Set(boats.map(v=>v.team)).size).toBe(2);
  for(const v of boats)expect(w.terrain.heightAt(v.pos.x,v.pos.z)).toBeLessThan(-.5);
  const cost=(x:number,z:number)=>w.nav.cost[w.nav.ci(z)*w.nav.N+w.nav.ci(x)];
  run(m,.05);
  const dry=cost(-122,2);
  m.time=90; run(m,.05);
  expect(WATER_Y).toBeGreaterThan(3.6);
  expect(cost(-122,2)).toBeGreaterThan(dry);
  expect(cost(-122,10)).toBeLessThan(cost(-122,2));
  m.time=180; run(m,.05);
  expect(cost(-122,2)).toBe(dry);
  expect(w.nav.walkingRoute(-53,0,43,0).length).toBeGreaterThan(0);
  cleanup(w,m);
},60000);

it('the hill stays level and a Meridian storm restores previous conditions',()=>{
  const w=world('meridian'),m=match(w,{...fieldBattle('meridian'),weather:'overcast'});
  for(let i=0;i<32;i++)expect(w.terrain.heightAt(21*Math.cos(i),21*Math.sin(i))).toBeCloseTo(12,1);
  expect(w.terrain.heightAt(-24,-105)).toBeGreaterThan(36);
  expect(w.terrain.heightAt(157,-50)).toBeLessThan(3);
  expect(w.nav.walkingRoute(120,-50,190,-50).length).toBeGreaterThan(0);
  m.time=128;run(m,.05);
  expect(m.battle.weather).toBe('fog');
  m.time=166;run(m,.05);
  expect(m.battle.weather).toBe('overcast');
  cleanup(w,m);
},60000);

it('archive seal closes for the next crew and the stairs lead down to the pool',()=>{
  const w=world('ledger'),b=fieldBattle('ledger');
  const m=match(w,b);
  const tick=(x:number,z:number)=>{
    m.player.pos.set(x,w.terrain.heightAt(x,z),z);
    m.mode.tick(m,.05);
    w.builder.atlasMotion!(m.time,m);
  };
  const seal=()=>w.col.all.some(c=>c.x===30&&c.z===0&&c.hx===.35);
  m.spawn(m.player,'hq');
  tick(-41,0);expect(seal()).toBe(true);
  tick(0,-14);expect(seal()).toBe(false);
  expect(w.terrain.heightAt(-86,0)-w.terrain.heightAt(-42,0)).toBeGreaterThan(12);
  expect(w.terrain.heightAt(0,0)).toBeLessThan(-.5);
  m.time=m.duration;
  expect(m.mode.verdict(m)?.winner).toBe(1);
  cleanup(w,m);
  const retry=match(w,b);
  w.builder.atlasMotion!(0,retry);
  expect(seal()).toBe(true);
  cleanup(w,retry);
},60000);

it('the Ebbgate flood detour has walkable ramps and shop roof transfers on both banks',()=>{
  const w=world('ebbgate');
  for(const s of [-1,1]){
    let y=4.65;
    const walk=(x:number,z:number)=>{
      z*=s;
      const b=Math.max(w.terrain.heightAt(x,z),w.col.groundTop(x,z,y));
      expect(Math.abs(b-y),'step at '+[x,z,y,b]).toBeLessThan(.43);
      expect(w.col.resolveCircle({x,z},.39,b,1.85),'blocked at '+[x,z,b]).toBe(false);
      y=b;
    };
    for(let z=11;z<=35.25;z+=.25)walk(-17,z);
    for(let x=-17;x<15;x+=.25)walk(x,35.25);
    for(let z=35.25;z>=29;z-=.25)walk(15,z);
    for(let x=15;x>=-29;x-=.25)walk(x,29);
    expect(y).toBeCloseTo(11);
  }
},60000);
