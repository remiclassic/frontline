import {test,expect} from 'vitest';
import {NavGrid} from '../src/world/NavGrid';
import {ColliderWorld} from '../src/world/Colliders';

test('route checks ignore distant closures but see skipped revisions, reopenings and rebuilt masks',()=>{
  const n=new NavGrid(),world=new ColliderWorld(),h=()=>0;
  n.bakeVehicleGrid([],h);
  const before=n.vehicleVersion;
  const a=n.addDynamic(0,0,2,2,0);
  const first=n.vehicleVersion;
  n.addDynamic(80,60,2,2,0);
  expect(n.closedSince(0,0,before)).toBe(true);
  expect(n.closedSince(0,0,first)).toBe(false);
  expect(n.closedSince(80,60,first)).toBe(true);
  n.removeDynamic(a);
  while(n.pending)n.flush(world,h,3);
  expect(n.closedSince(0,0,before)).toBe(false);
  const second=n.vehicleVersion;
  n.bakeVehicleGrid([],h);
  expect(n.closedSince(80,60,second)).toBe(true);
});
