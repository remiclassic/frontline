import {expect,test} from 'vitest';
import {EventBus} from '../src/core/Events';
import type {Match} from '../src/sim/Match';
import {NightDirector} from '../src/sim/NightDirector';
import type {ZombieKind} from '../src/sim/Soldier';

test('four different ambushes, same wave totals and quest slots',()=>{
  const player={hp:100,state:'alive'};
  const d=new NightDirector({player,squad:Array(4).fill(player),ev:new EventBus()} as unknown as Match);
  const names=new Set<string>();
  for(let wave=2;wave<=5;wave++){
    const mix:ZombieKind[]=Array(27).fill('husk');
    mix[6]='brute';
    d.plan(wave,mix);
    expect(mix).toHaveLength(27);
    expect(mix[6]).toBe('brute');
    expect(mix[2]).toBe('skitter');
    if(wave>=3)expect(mix).toContain('blight');
    if(wave>=4)expect(mix).toContain('colossus');
    d.tick(.05,5,0);
    expect(d.pause).toBe(true);
    expect(d.incoming).toBeGreaterThan(2);
    names.add(d.surge!.name);
    d.tick(2.7,5,0);
    expect(d.rushing).toBe(true);
    expect(d.tempo).toBeGreaterThan(1);
    d.tick(5,0,0);
    expect(d.surge).toBeUndefined();
  }
  expect(names.size).toBe(4);
});

test('a struggling party earns brief relief, never an endless pause',()=>{
  const player={hp:15,state:'alive'};
  const d=new NightDirector({player,squad:[player],ev:new EventBus()} as unknown as Match);
  d.plan(1,[]);
  for(let i=0;i<2;i++){
    d.tick(1,8,5);
    expect(d.pause).toBe(true);
    d.tick(4.6,8,5);
    expect(d.pause).toBe(false);
  }
  d.tick(1,8,5);
  expect(d.pause).toBe(false);
});
