import {it,expect} from 'vitest';
import {world,match,cleanup} from './harness';
import {fieldBattle} from '../src/core/Battlefields';
import {podAction,propelDiver} from '../src/world/atlas/Sounding';

it('can tow down the entire regulator lane, dock at depth and return with the plate',()=>{
  const w=world('sounding'),m=match(w,fieldBattle('sounding')),p=m.player;
  m.spawn(p,'hq');
  const travel=(dir:number,lift:number,boost:boolean)=>{
    propelDiver(m,.05,dir,0,lift,boost);
    m.time+=.05;m.mode.tick(m,.05);
    expect(m.mode.verdict(m)?.winner).not.toBe(1);
  };
  p.pos.set(-422,3,0);
  for(let i=0;i<64;i++)travel(0,0,false);
  for(const k of [1,2,3,4,3,2,1,0]){
    const o=m.objectives[k].def;
    const dir=Math.sign(o.x-p.pos.x);
    for(let j=0;j<800 && Math.abs(p.pos.x-o.x)>1;j++){
      const bed=m.terrain.heightAt(p.pos.x,0);
      travel(dir,p.pos.y>bed+2?-1:0,true);
    }
    expect(Math.abs(p.pos.x-o.x),'regulator '+k+' at '+p.pos.toArray()).toBeLessThan(2);
    for(let i=0;i<80;i++)travel(0,-1,false);
  }
  expect(m.mode.verdict(m)?.winner).toBe(0);
  cleanup(w,m);
},60000);

it('requires physical depth to refill and recalls the suit under excessive pressure',()=>{
  const w=world('sounding'),m=match(w,fieldBattle('sounding')),p=m.player;
  m.spawn(p,'hq');p.pos.set(295,-120,0);
  propelDiver(m,1,0,0,1,false);
  expect(p.pos.y).toBeGreaterThan(-120);
  for(let i=0;i<210;i++)m.mode.tick(m,.05);
  expect(m.mode.verdict(m)?.reason).toContain('pressure');
  cleanup(w,m);
},60000);

it('the reef pod holds trim, travels to the next regulator, and remains at the new berth',()=>{
  const w=world('sounding'),m=match(w,fieldBattle('sounding')),p=m.player;
  m.spawn(p,'hq');
  const stop=(x:number)=>{
    p.pos.set(x,w.terrain.heightAt(x,0),0);
    for(let i=0;i<65;i++)m.mode.tick(m,.05);
  };
  expect(podAction(m,true)).toBe('');
  stop(-422);stop(-245);
  expect(podAction(m,true)).toContain('Pilot');
  const h=p.pos.y;
  propelDiver(m,1,1,0,0,true);
  expect(p.pos.y).toBeCloseTo(h);
  expect(p.pos.x).toBeCloseTo(-233);
  expect(podAction(m,true)).toBe('');
  for(let j=0;j<350&&p.pos.x< -61;j++){
    propelDiver(m,.05,1,0,p.pos.y>w.terrain.heightAt(p.pos.x,0)+1?-1:0,true);
    m.mode.tick(m,.05);
  }
  expect(p.pos.x).toBeGreaterThan(-62);
  expect(podAction(m,true)).toContain('Dock');
  stop(-245);
  expect(podAction(m,true)).toBe('');
  stop(-60);expect(podAction(m,true)).toContain('Pilot');
  cleanup(w,m);
  const retry=match(w,fieldBattle('sounding'));
  expect(podAction(retry)).toBe('');
  cleanup(w,retry);
},60000);

it('an early turnaround re-equips the crew without recovering the plate',()=>{
  const w=world('sounding'),m=match(w,fieldBattle('sounding')),p=m.player;
  try{
    m.spawn(p,'hq');
    const hold=(i:number,n=65)=>{
      const x=m.objectives[i].def.x;
      p.pos.set(x,w.terrain.heightAt(x,0),0);
      for(let j=0;j<n;j++)m.mode.tick(m,.05);
    };
    hold(0);hold(1);
    expect(podAction(m,true)).toContain('Pilot');
    hold(2);
    expect(podAction(m,true)).toContain('Dock');
    hold(1);hold(0,28);
    expect(m.mode.status(m,0)).toContain('Early return');
    hold(0,40);
    expect(m.mode.verdict(m)).toBeNull();
    expect(m.objectives.slice(1).every(o=>o.owner===-1)).toBe(true);
    expect(m.mode.status(m,0)).toContain('Sunlight Reef');
    hold(1);
    expect(podAction(m,true)).toContain('Pilot');
  }finally{cleanup(w,m);}
},60000);
