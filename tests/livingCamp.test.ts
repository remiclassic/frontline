import {expect,test,vi} from 'vitest';
import {Scene} from 'three/webgpu';
import {WorldCues} from '../src/core/WorldCues';
import {ColliderWorld} from '../src/world/Colliders';
import {FirePatch} from '../src/living/FirePatch';
import {LivingCamp} from '../src/living/LivingCamp';
import type {Walker} from '../src/warcamp/Walker';
import type {Game} from '../src/Game';

test('only registered fuel burns and the current Warcamp weather interrupts propagation',()=>{
 const start=vi.fn(),fire=new FirePatch(start,3);
 fire.register('rock',0,0);
 for(const x of [0,1,2,3,7])fire.register('grass',x,0);
 expect(fire.objects).toHaveLength(5);
 expect(fire.light()).toBe(true);
 expect(fire.light()).toBe(false);
 for(let i=0;i<75;i++)fire.advance(.05);
 expect(fire.burning).toBe(3);
 expect(start).toHaveBeenCalledTimes(3);
 fire.rain=true;fire.advance(.01);
 expect(fire.burning).toBe(0);
 expect(fire.light()).toBe(false);
 expect(fire.objects.every(b=>!b.fire)).toBe(true);
});
test('Warcamp prompt, collisions, host lockout, impacts and cleanup',()=>{
 const scene=new Scene(),cues=new WorldCues(),col=new ColliderWorld();
 const camp={livingOnline:false,hearPractice:vi.fn()};
 const g={gr:{scene},camp,col,cues,wx:'clear',terrain:{heightAt:()=>4},audio:{propImpact:vi.fn(),play:vi.fn(),smash:vi.fn(),archiveBell:vi.fn()}} as unknown as Game;
 const w={x:-42,y:4,z:-3,yaw:0,pitch:0,first:true} as Walker;
 vi.stubGlobal('location',{search:''});
 try{
   const world=new LivingCamp(g,w);
   for(const name of ['crate','barrel']){
     const prop=scene.getObjectByName('Warcamp · '+name) as import('three/webgpu').Mesh;
     expect(prop.geometry.getAttribute('workshopLight').array.every(Number.isFinite)).toBe(true);
   }
   world.tick(.05,true);
   expect(world.prompt()).toBe('Pick up stone');
   camp.livingOnline=true;
   expect(world.use()).toBe('');
   camp.livingOnline=false;
   world.use();expect(world.prompt()).toBe('Throw stone');
   world.use();
   for(let i=0;i<35;i++)world.tick(.05,true);
   expect(camp.hearPractice).toHaveBeenCalledWith(expect.any(Number),expect.any(Number),13);
   const stone=scene.getObjectByName('Warcamp · boulder')!;
   w.x=-33.04;w.z=6;world.tick(.05,true);
   w.x=-32.88;world.tick(.05,true);
   expect(stone.position.x).toBeGreaterThan(-32);
   expect(col.all.length).toBe(1);
   w.x=-34.73;w.z=-15.1;
   expect(world.prompt()).toBe('Break supply barrel');
   world.use();expect(col.all.length).toBe(0);
   expect(world.prompt()).toBe('Collect scattered parts');
   const crates=scene.getObjectsByProperty('name','Warcamp · crate');
   const timber=crates.find(q=>q.position.x===-40.9)!;
   const verge=crates.find(q=>q.position.x===-34.65)!;
   camp.livingOnline=true;
   world.timber(-37,7,-1,0);
   expect(timber.visible).toBe(true);
   camp.livingOnline=false;
   world.timber(-37,7,-1,0);
   expect(timber.visible).toBe(false);
   expect(verge.visible).toBe(true);
   world.dispose();
   expect(cues.onSound).toBeUndefined();expect(scene.children).toHaveLength(0);
 }finally{vi.unstubAllGlobals();}
});
