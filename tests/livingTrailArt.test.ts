import {expect,test} from 'vitest';
import {Group,Mesh} from 'three/webgpu';
import type {Game} from '../src/Game';
import {ColliderWorld} from '../src/world/Colliders';
import {dressTrail,undressTrail} from '../src/living/TrailArt';
import {trails} from '../src/living/Trails';

test('all field scenes have finite bounds and leave no collision shapes after streaming out',()=>{
 const col=new ColliderWorld(),heightAt=(x:number,z:number)=>x*.03+z*.15;
 const game={col,terrain:{heightAt}} as unknown as Game;
 for(const [i,[x,z]] of trails.entries()){
   const group=new Group();
   group.position.set(x,heightAt(x,z),z);
   dressTrail(i,group,game);
   expect(group.children).toHaveLength(1);
   const mesh=group.children[0] as Mesh;
   expect(mesh.geometry.boundingSphere!.radius).toBeGreaterThan(.25);
   for(const a of Object.values(mesh.geometry.attributes))expect(a.array.every(Number.isFinite)).toBe(true);
   for(const c of col.all){
     expect(Math.hypot(c.x-x,c.z-z)-c.r).toBeGreaterThan(.55);
     if(i<6)expect(Math.abs(c.x)-c.r).toBeGreaterThan(1.1);
   }
   undressTrail(group,game);
   expect(col.all).toHaveLength(0);
   mesh.geometry.dispose();
 }
});
