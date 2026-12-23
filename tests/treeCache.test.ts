import { expect, it, vi } from 'vitest';
import { BufferAttribute, BufferGeometry } from 'three/webgpu';
import { TreeCache } from '../src/world/TreeCache';
import { treeLevels, treeSpecies } from '../src/world/TreeLevels';

it('reuses templates across visits without reusing mutable attributes or GPU objects',()=>{
  const generate=vi.fn(treeLevels), cache=new TreeCache(generate);
  const first=cache.get('oak',false,66,true);
  expect(first[0]).toBe(first[1]);
  const p=first[0].attributes.position;
  const x=p.getX(0);
  p.setX(0,x+42);
  for(const g of new Set(first)) g.dispose();
  const second=cache.get('oak',false,66,true);
  expect(generate).toHaveBeenCalledTimes(1);
  expect(second[0]).toBe(second[1]);
  expect(second[0]).not.toBe(first[0]);
  expect(second[0].attributes.position.getX(0)).toBe(x);
  expect(second[0].attributes.normal.normalized).toBe(true);
  expect(second[0].attributes.color.array.constructor).toBe(first[0].attributes.color.array.constructor);
  expect(second[0].boundingBox).toEqual(first[0].boundingBox);
  cache.get('oak',true,66,true);
  cache.get('oak',false,67,true);
  cache.get('pine',false,66,true);
  const desktop=cache.get('oak',false,66,false);
  expect(desktop[0]).not.toBe(desktop[1]);
  expect(generate).toHaveBeenCalledTimes(5);
});

it('evicts the least recently used variant by bytes and counts aliases once',()=>{
  const generate=vi.fn(()=>{
    const g=new BufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array(3*262144),3));
    return [g,g];
  });
  const cache=new TreeCache(generate);
  for(const seed of [1,2,1,3,1,2]) cache.get('oak',false,seed,true);
  expect(generate).toHaveBeenCalledTimes(4);
});

it.each(treeSpecies)('%s consumes identical random draws uncached, cold and warm',type=>{
  const cache=new TreeCache();
  const random=vi.spyOn(Math,'random');
  try {
    for(const compact of [true,false]) {
      random.mockClear();
      const direct=treeLevels(type,true,69,compact);
      const draws=random.mock.calls.length;
      expect(draws).toBeGreaterThan(0);
      for(let visit=0;visit<2;visit++){
        random.mockClear();
        const copy=cache.get(type,true,69,compact);
        expect(random).toHaveBeenCalledTimes(draws);
        expect(new Set(copy).size).toBe(new Set(direct).size);
      }
    }
  } finally {
    random.mockRestore();
  }
});
