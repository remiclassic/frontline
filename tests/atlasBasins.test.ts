import {expect,test} from 'vitest';
import {BufferGeometry,Float32BufferAttribute} from 'three/webgpu';
import {archiveBasin,meridianBasin,palaceBasin} from '../src/world/atlas/Basins';
import {soundingHeight} from '../src/world/atlas/Sounding';
import {atlasShelter} from '../src/render/AtlasShelter';
import {ColliderWorld} from '../src/world/Colliders';
import {transfer} from '../src/sim/AtlasRoutes';

test('the Ledger causeway separates two flooded cisterns below the rim',()=>{
  expect(archiveBasin(0,0,0)).toBe(0);
  for(const side of [-1,1]){
    expect(archiveBasin(0,10*side,0)).toBeLessThan(-6);
    expect(archiveBasin(0,100*side,0)).toBeGreaterThan(42);
  }
});
test('the Meridian archive and Ebbgate road stay clear of the terrace walls',()=>{
  expect(meridianBasin(85,-148,8)).toBeGreaterThan(45);
  expect(meridianBasin(157,-50,2)).toBe(2);
  expect(palaceBasin(-158,-170,10)).toBeGreaterThan(60);
  expect(palaceBasin(51,-150,30)).toBeLessThan(12);
});
test('the lamp trail has drop-offs on both sides below the outer shelves',()=>{
  for(const z of [-28,28]){
    expect(soundingHeight(104,z)).toBeLessThan(soundingHeight(104,0)-26);
    expect(soundingHeight(104,z)).toBeLessThan(soundingHeight(104,z*3.5)-84);
  }
});
test('wall cover cools ground colours, spares luminous markers and ignores suspended decks',()=>{
  const w=new ColliderWorld();
  for(const x of [-2.5,2.5])w.addBox(x,0,1,10,0,0,15);
  w.addBox(-12,0,3,10,0,7,7.25);
  const sky=atlasShelter(60,w.all);
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute([0,0,0,0,0,0,-12,0,0],3));
  g.setAttribute('normal',new Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));
  g.setAttribute('color',new Float32BufferAttribute([1,1,1,3,1,1,1,1,1],3));
  sky.paint(g);
  const c=g.attributes.color.array;
  expect(c[0]).toBeLessThan(.9);
  expect(c[0]).toBeLessThan(c[2]);
  expect([...c.slice(3)]).toEqual([3,1,1,1,1,1]);
  const {texture}=sky.skyline(),{width,data}=texture.image;
  expect(data[(width>>1)*(width+1)+2]).toBe(30);
  expect(data[(width>>1)*(width+1)-10]).toBe(0);
  texture.dispose();g.dispose();
});
test('changing palace galleries requires a ground route between both stair feet',()=>{
  const plan=transfer('ebbgate',{x:-28,y:11,z:29},{x:-28,y:11,z:-29},0)!;
  const i=plan.steps.findIndex(s=>s.approach);
  expect(i).toBeGreaterThan(0);
  expect(plan.steps[i-1]).toMatchObject({x:-36.3,z:11});
  expect(plan.steps[i]).toMatchObject({x:-36.3,z:-11});
  expect(plan.steps.at(-1)!.x).toBeCloseTo(-28,0);
  expect(plan.steps.at(-1)!.z).toBe(-29);
});
