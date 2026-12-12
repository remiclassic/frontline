import {test,expect} from 'vitest';
import {world,match,run,seed,cleanup} from './harness';

test('mixed parcels remain accessible, conserve stock and cannot pass through walls',()=>{
  const m=match(world('valley')),p=m.player;
  m.spawn(p,'hq'); p.pos.set(10,100,10);
  const n=p.bandages, k=p.smokes;
  expect(m.transfer(p,'bandage','drop')).toBe('Dropped');
  expect(m.transfer(p,'smoke','drop')).toBe('Dropped');
  p.pos.x+=2;
  const wall=m.col.addBox(11,10,0.1,1,0,100,103);
  expect(m.parcel(p)).toBeUndefined();
  m.col.remove(wall);
  expect(m.transfer(p,'smoke','take')).toBe('Collected');
  expect(m.transfer(p,'smoke','take')).toBe('No parcel nearby');
  expect(m.transfer(p,'bandage','take')).toBe('Collected');
  expect([p.bandages,p.smokes]).toEqual([n,k]);
});
