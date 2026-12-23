import { afterEach, expect, it } from 'vitest';
import { Object3D, PerspectiveCamera } from 'three/webgpu';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import { takeCache } from '../src/sim/FieldCaches';
import { reloadPhase } from '../src/render/ReloadPhase';
import type { Match } from '../src/sim/Match';
import { handling } from '../src/render/viewmodel/Handling';
import { match, seed, world } from './harness';

let active: Match;
afterEach(() => active?.disposeBattleObjects());

function setup() {
  const w = world('valley');
  seed(223);
  const m = active = match(w, {teamSize:6, vehicles:false, events:false});
  m.deployPlayer('hq');
  const s = m.player, events: string[] = [];
  const input = {active:true, buttons:[false,false,false], btnPressed:[], keys:new Set<string>(),
    wheel:0, mouseDX:0, mouseDY:0, moveX:0, moveY:0, hit:(k:string)=>input.keys.has(k), down:()=>false};
  const pc = new PlayerController(m, input as unknown as Input, new Settings(), new PerspectiveCamera());
  m.ev.on('inspect', e => { events.push(e?.automatic ?? 'manual'); s.inspectAt = m.time; });
  m.ev.on('cancelAutoInspect', () => events.push('cancel'));
  function advance(frames:number) {
    for (let i=0; i<frames; i++) {
      m.time += .05;
      s.cooldown = Math.max(0, s.cooldown-.05);
      pc.update(.05);
    }
  }
  advance(1);
  return {m,s,events,input,advance};
}

it('waits for 12 quiet seconds, stops on look and leaves manual checks alone', () => {
  const {events,advance,input,s} = setup();
  advance(236);
  expect(events).toEqual([]);
  advance(6);
  expect(events).toEqual(['idle']);
  input.mouseDX = 2;
  advance(1);
  expect(s.inspectAt).toBe(-99);
  input.keys.add('KeyI');
  advance(1);
  input.keys.clear();
  advance(250);
  expect(events).toEqual(['idle','cancel','manual']);
});

it('plays only the final draw when cycling, cancels on aim and replays on a wheel switch',()=>{
  const {events,input,advance,s}=setup();
  for(const key of ['Digit2','Digit1','Digit2']){
    input.keys.add(key);advance(1);input.keys.clear();advance(2);
  }
  expect(events).toEqual([]);
  advance(10);
  expect(s.cur).toBe(1);
  expect(events).toEqual(['equip']);
  input.buttons[2]=true;advance(1);input.buttons[2]=false;advance(12);
  input.wheel=-1;advance(1);input.wheel=0;advance(14);
  expect(s.cur).toBe(0);
  expect(events).toEqual(['equip','cancel','equip']);
});

it('inspects after the cache draw and cancels on aim, skipping refills and direct slot edits', () => {
  const {events,advance,input,s,m} = setup();
  const cache = m.caches[0];
  s.pos.set(cache.x,cache.y,cache.z);
  input.keys.add('KeyE');
  advance(1);
  input.keys.clear();
  expect(s.slot.def.id).toBe(cache.id);
  expect(s.slot.refillAt).toBeUndefined();
  advance(7);
  expect(events).toEqual([]);
  advance(5);
  expect(events).toEqual(['pickup']);
  input.buttons[2]=true;
  advance(1);
  input.buttons[2]=false;
  advance(20);
  cache.readyAt=0;
  s.slot.ammo--;
  expect(takeCache(m,cache)).toBe(true);
  expect(reloadPhase(s,m.time)).toBe(-1);
  advance(15);
  expect(reloadPhase(s,m.time)).toBeGreaterThan(0);
  expect(s.reloadT).toBe(0);
  expect(s.slot.reserve).toBe(0);
  input.buttons[2]=true;
  advance(1);
  expect(reloadPhase(s,m.time)).toBe(-1);
  input.buttons[2]=false;
  advance(9);
  const index=s.cur;
  s.cur=0;
  advance(20);
  s.cur=index;
  advance(20);
  expect(events).toEqual(['pickup','cancel']);
});

it('drops an interrupted draw and resets idle time on respawn and inactive input', () => {
  const {events,advance,input,s,m} = setup();
  const cache=m.caches[0];
  s.pos.set(cache.x,cache.y,cache.z);
  expect(takeCache(m,cache)).toBe(true);
  advance(2);
  input.buttons[0]=true;
  advance(1);
  input.buttons[0]=false;
  advance(200);
  s.spawnCount++;
  advance(200);
  input.active=false;
  advance(250);
  input.active=true;
  advance(200);
  expect(events).toEqual([]);
});

it('braces, hits, rebounds and settles before the reload ends', () => {
  function pose(t:number, amount=1) {
    const root=new Object3D();
    handling(root,{} as Parameters<typeof handling>[1],'rifle',1,amount,0,0,t,1,true,.72);
    return root.position;
  }
  expect(pose(.735).z-pose(.68).z).toBeGreaterThan(.05);
  expect(pose(.795).z).toBeLessThan(0);
  expect(pose(1).length()).toBe(0);
  expect(pose(.735,0).length()).toBe(0);
});
