import {expect,it} from 'vitest';
import {PerspectiveCamera} from 'three/webgpu';
import {ArenaSteps} from '../src/render/ArenaSteps';
import {MeleeControls} from '../src/player/MeleeControls';
import {Lists} from '../src/sim/Lists';
import type {MeleeEvent} from '../src/sim/Melee';

it('runs a repeatable practice exchange, then resets both bodies without losing the practice counters',()=>{
  for(const hz of [30,60,144,240]){
    const m=new Lists('sabre',71,'buckler',true),f=m.player!,other=m.fighters[5];
    expect([m.alive(0),m.alive(1)]).toEqual([1,1]);
    const events:MeleeEvent[]=[];
    for(let n=0;n<4.8*hz;n++){
      const dodge=other.phase==='release'&&f.phase==='idle'&&m.evades===0;
      events.push(...m.step(1/hz,{dodge,attack:f.evadeWindow>0&&!events.some(e=>e.kind==='swing'&&e.source===0)?'slash':undefined}));
    }
    expect(events.filter(e=>e.kind==='evade')).toHaveLength(1);
    expect([m.evades,f.hp,other.hp]).toEqual([1,100,77]);
    for(let n=0;n<3*hz&&!m.parries;n++)m.step(1/hz,{guard:other.phase==='release'||f.phase==='guard'});
    expect(m.parries).toBe(1);
    for(let n=0;n<4;n++){
      const loser=n%2?other:f;
      loser.hp=0;
      m.step(.01);
      expect(m.phase).toBe('break');
      m.step(3.3);
      expect([m.phase,m.round,m.evades,m.parries,f.hp,other.hp]).toEqual(['fight',2+n,1,1,100,100]);
    }
    expect(m.score).toEqual([0,0]);
  }
});

it('cycles once through every live rival in order without oscillating between the closest pair',()=>{
  const match=new Lists('sabre',39),p=match.player!,c=new MeleeControls();
  const held=new Set<string>(['KeyH']);
  const keys={down:()=>false,hit:(key:string)=>held.has(key),mouseDX:0,mouseDY:0,wheel:0,
    btnPressed:[],buttons:[],windowed:false,dodgeDir:undefined};
  const sample=()=>c.sample(1/60,p,match.fighters,keys,{invertY:false,sens:1});
  const seen=new Set<number>();
  for(let i=0;i<5;i++){
    const before=c.yaw;
    sample();
    expect(Math.abs(c.yaw-before)).toBeLessThan(.16);
    seen.add(c.target!.id);
    held.clear();
    for(let n=0;n<10;n++)sample();
    held.add('KeyH');
  }
  expect(seen.size).toBe(5);
  sample();
  expect(c.target).toBe(match.fighters[5]);
  c.target!.hp=0;
  held.clear();sample();
  expect(c.target!.hp).toBe(100);
});

it('recycles sand and slipstreams at full occupancy and clears them when effects are disabled',()=>{
  const m=new Lists(null,12),steps=new ArenaSteps(),cam=new PerspectiveCamera();
  for(const f of m.fighters){
    f.advance(1/60,{dodge:true,right:1},[]);
    steps.contact({kind:'dodge',source:f.id,target:-1,damage:0,x:f.x,z:f.z},m.fighters);
    f.x+=1;
  }
  for(let i=0;i<5;i++)steps.kick(0,0,1,0,10);
  steps.update(.06,false,m.fighters,cam,false);
  expect(steps.mesh.visible).toBe(true);
  const g=steps.mesh.geometry;
  expect(g.drawRange.count).toBeLessThanOrEqual(g.attributes.position.count);
  expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
  steps.update(.01,true,m.fighters,cam,false);
  expect(steps.mesh.visible).toBe(false);
  steps.dispose();
});
