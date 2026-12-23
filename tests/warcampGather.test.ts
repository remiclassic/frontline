import { WorldCues } from '../src/core/WorldCues';
import * as THREE from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import type { Game } from '../src/Game';
import { GATHER_SITES, gatheringAt } from '../src/warcamp/GatherSites';
import { Gathering } from '../src/warcamp/Gathering';
import { campMap, hud } from '../src/warcamp/Guide';
import { PLACES } from '../src/warcamp/Places';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { world } from './harness';

test('every gathering destination is walkable and leaves ordinary station interactions clear',()=>{
  for(const touch of [true,false])expect(hud(touch)).toContain('data-camp="works:craft"');
  expect(campMap(0,27,0,'lodge')).toContain('data-camp="works:gather"');
  const {terrain,col}=world('warcamp',CAMP_MAP);
  expect(new Set(GATHER_SITES.map(p=>p.key)).size).toBe(10);
  for(const p of GATHER_SITES){
    const y=p.deck??terrain.heightAt(p.x,p.z);
    expect(gatheringAt(p.x,p.z),p.key).toBe(p);
    expect(col.resolveCircle({x:p.x,z:p.z},.39,y,1.76,.4),p.key).toBe(false);
    if(p.deck)expect(col.groundTop(p.x,p.z,y+.1)).toBeCloseTo(y);
  }
  for(const p of PLACES)expect(gatheringAt(p.x,p.z),p.name).toBeUndefined();
});

test('each resource visibly depletes independently, persists and replenishes on schedule',()=>{
  const scene=new THREE.Scene(),award=vi.fn();
  const storage=new Map<string,string>();
  vi.stubGlobal('localStorage',{getItem:(k:string)=>storage.get(k)??null,setItem:(k:string,v:string)=>storage.set(k,v)});
  const time=vi.spyOn(Date,'now').mockReturnValue(100000);
  try{
    const cues=new WorldCues();
    const game={cues,gr:{scene},terrain:{heightAt:()=>4},settings:{data:{reducedMotion:true}},audio:{award}} as unknown as Game;
    const nodes=new Gathering(game);
    for(const p of GATHER_SITES.filter(p=>p.key.endsWith('1'))){
      expect(nodes.label(p)).toContain(p.verb);
      expect(nodes.use(p)).toContain('+');
      expect(nodes.use(p)).toContain('Ready in');
    }
    nodes.tick(1);
    expect(award).toHaveBeenCalledTimes(5);
    expect(cues.blooms.get('herb1')?.ready).toBe(false);
    expect(cues.blooms.get('herb2')?.ready).toBe(true);
    nodes.dispose();
    expect(cues.blooms.size).toBe(0);
    expect(scene.children).toHaveLength(0);
    const restored=new Gathering(game);
    for(const p of GATHER_SITES){
      const fresh=p.key.endsWith('2');
      expect(restored.label(p).includes(p.verb)).toBe(fresh);
      const post=scene.getObjectByName(p.name+' · '+p.key)!;
      expect(post.children.filter(c=>c.visible)).toHaveLength(fresh?3:1);
    }
    time.mockReturnValue(200000);
    restored.tick(1);
    for(const p of GATHER_SITES)expect(restored.label(p)).toContain(p.verb);
    expect(cues.blooms.get('herb1')?.ready).toBe(true);
    restored.dispose();
  }finally{
    time.mockRestore();
    vi.unstubAllGlobals();
  }
});

test('local sounds decay, stay bounded and clear on world changes',()=>{
  const cues=new WorldCues();
  cues.noise(1,2,10);
  cues.noise(1,2,10);
  cues.time=.5;
  expect(cues.alarm(1,2)).toBe(1);
  expect(cues.alarm(11,2)).toBe(0);
  cues.time=4;
  expect(cues.alarm(1,2)).toBeCloseTo(1/3);
  cues.time=5;
  expect(cues.alarm(1,2)).toBe(0);
  cues.noise(1,2,10);
  cues.reset();
  cues.time=6;
  expect(cues.alarm(1,2)).toBe(0);
});
