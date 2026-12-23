import {afterEach,expect,test,vi} from 'vitest';
import {Scene} from 'three/webgpu';
import {world} from './harness';
import {CAMP_MAP} from '../src/warcamp/Settlement';
import {Moonmuck,muckSites} from '../src/warcamp/Moonmuck';
import {gatheringAt} from '../src/warcamp/GatherSites';
import {discover,quartermaster,muckBooks,validDiscoveries,discoveriesKey} from '../src/core/CampDiscoveries';
import type {Walker} from '../src/warcamp/Walker';
import type {Game} from '../src/Game';

afterEach(()=>vi.unstubAllGlobals());
test('Moonmuck notices and books coexist with the brass key and survive revisits',()=>{
  const db=new Map<string,string>();
  vi.stubGlobal('localStorage',{getItem:(k:string)=>db.get(k)??null,setItem:(k:string,v:string)=>db.set(k,v)});
  discover('key');
  const {terrain,col}=world('warcamp',CAMP_MAP);
  const scene=new Scene(),audio={award:vi.fn()},w={} as Walker;
  const game={terrain,gr:{scene},audio} as unknown as Game;
  const trail=new Moonmuck(game,w);
  for(const {x,z,id} of muckSites){
    const y=terrain.heightAt(x,z);
    expect.soft(col.resolveCircle({x,z},.39,y,1.76,.4),String([x,z])).toBe(false);
    expect.soft(gatheringAt(x,z),String([x,z])).toBeUndefined();
    Object.assign(w,{x,y,z});
    expect(trail.prompt()).toBe(id?'Search glowing crate':x===15?'Inspect the hidden hatch':'Read contraband notice');
    expect(trail.use()?.ok).toBe(true);
    trail.use();
  }
  expect(audio.award).toHaveBeenCalledTimes(3);
  expect(muckBooks()).toHaveLength(3);
  expect(quartermaster().stage).toBe('key');
  expect(validDiscoveries({...JSON.parse(db.get(discoveriesKey)!),moonmuck:['wick','wick']})).toBe(false);
  trail.dispose();
  const again=new Moonmuck(game,w);
  for(const s of muckSites)if(s.id)expect(again.journal()).toContain(s.title);
  again.root.visible=false;
  expect(again.prompt()).toBeUndefined();
  again.dispose();
  expect(scene.children).toHaveLength(0);
});

import {advanceMuck,collectMuckBook,muckCase,favours} from '../src/core/CampDiscoveries';
import {cellarDoor} from '../src/warcamp/Muckhole';

test.each(['signed','quiet'])('Muckhole investigation, exit and limited trades · %s',ending=>{
  const db=new Map<string,string>();
  vi.stubGlobal('localStorage',{getItem:(k:string)=>db.get(k)??null,setItem:(k:string,v:string)=>db.set(k,v)});
  const scene=new Scene(),actor={root:new Scene()};
  const game={terrain:{heightAt:()=>0},gr:{scene},audio:{award:vi.fn(),door:vi.fn()}} as unknown as Game;
  const w={...cellarDoor,y:0,actor,teleport(x:number,z:number,yaw:number,y=0){Object.assign(this,{x,z,yaw,y});}} as unknown as Walker;
  expect(advanceMuck('tap')).toBe(false);
  for(const id of ['wick','soup','tally'])collectMuckBook(id);
  const trail=new Moonmuck(game,w);
  expect(trail.journal()).toContain('Tap twice');
  expect(trail.act('wrong')).toBe(false);
  expect(trail.act('tap')).toBe(true);
  expect(actor.root.parent).toBe(trail.cellar.scene);
  expect(advanceMuck('inspect')).toBe(false);
  expect(advanceMuck('seal')).toBe(false);
  trail.act('ask');
  expect(muckCase().stage).toBe('open');
  const walk=(dx:number,dz:number,n:number)=>{
    for(let i=0;i<n;i++)w.keep!.move(w,dx,dz);
  };
  walk(0,-.1,65);
  expect(trail.cellar.station()).toBe('nell');
  trail.act('ask');
  walk(0,.1,34);
  walk(-.1,0,25);
  expect(trail.cellar.station(),JSON.stringify([w.x,w.z,w.y])).toBe('ledger');
  trail.act('inspect');
  expect(muckCase().stage).toBe('ledger');
  walk(.1,0,17);
  walk(0,-.1,34);
  trail.act(ending);
  expect(muckCase().stage).toBe(ending);
  expect(advanceMuck('quiet')).toBe(false);
  trail.act('seal');
  trail.act('seal');
  expect(favours(muckCase())).toBe(1);
  trail.act('lantern');
  expect(advanceMuck('spoon')).toBe(false);
  expect(trail.journal()).toContain('Three letters delivered');
  walk(0,.1,70);
  expect(trail.cellar.station()).toBe('exit');
  trail.cellar.leave();
  expect(actor.root.parent).toBe(scene);
  expect(w.keep).toBeUndefined();
  trail.dispose();
  const again=new Moonmuck(game,w);
  expect(again.act('enter')).toBe(true);
  expect(muckCase().goods).toEqual(['seal','lantern']);
  expect(validDiscoveries({...JSON.parse(db.get(discoveriesKey)!),cellar:{stage:'open',goods:['seal']}})).toBe(false);
  again.dispose();
  expect(actor.root.parent).toBe(scene);
});


