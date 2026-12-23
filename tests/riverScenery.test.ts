import { expect, test } from 'vitest';
import { GeoAcc, UNIT } from '../src/world/Geo';
import { bridgePiers, portCrane, riverLights, tideClock, wharf } from '../src/world/Waterfront';
import type { Frame } from '../src/world/CampDetails';
import { blossomTree } from '../src/world/Orchard';

test.each(['medcoast','shattered','coast'])('%s pier and beacon ornaments stay batched, non-solid and within budget',id=>{
  const a=new GeoAcc(),shattered=id==='shattered';
  const f:Frame={
    y0:0,w:(x,z)=>[x,z],
    box(x,y,z,w,h,d,c,solid){
      if(solid)throw Error('Unexpected box collider');
      a.box(x,y+h/2,z,w,h,d,c);
    },
    cyl(x,y,z,r,h,c,solid){
      if(solid)throw Error('Unexpected cylinder collider');
      a.prim(UNIT.cyl,x,y+h/2,z,r*2,h,r*2,c);
    },
    beam(x,y,u,v,z,w,c){a.box((x+u)/2,(y+v)/2,z,Math.hypot(x-u,y-v),w,w,c,0,0,Math.atan2(v-y,u-x));},
    banner(){throw Error('Unexpected banner')},prism(){throw Error('Unexpected prism')},
  };
  if(id==='coast')tideClock(a,f,0);
  else {
    for(let i=-5;i<=5;i++)wharf(a,i*5.5,0,27.16,shattered?8:16,i,shattered);
    for(let i=0;i<a.pos.length;i+=3){
      if(Math.abs(a.pos[i])<29.9 && a.pos[i+2]<26 && a.pos[i+1]>.26)throw Error('Apron obstruction');
    }
    for(const loaded of [false,true])portCrane(a,f,0,shattered,loaded);
  }
  expect(a.vertexCount/3).toBeLessThanOrEqual(15000);
  expect(a.pos.every(Number.isFinite)).toBe(true);
  expect(a.nor.every(Number.isFinite)).toBe(true);
});

test.each(['valley','frost','ashwick','dreadmarsh'])('%s dressing stays off the road and the collapsible bridge deck',id=>{
  for(const end of [-1,1]) {
    const a=new GeoAcc();
    if(id==='valley'||id==='frost')bridgePiers(a,31,2.15,-95,end,id==='frost');
    else riverLights(a,31,2.15,-95,end,id==='dreadmarsh');
    let inner=Infinity, lane=Infinity;
    for(let i=0;i<a.pos.length;i+=3) {
      inner=Math.min(inner,(a.pos[i]-31)*end);
      lane=Math.min(lane,Math.abs(a.pos[i+2]+95));
    }
    expect(inner).toBeGreaterThan(5);
    // The inner edge of each existing 24 cm rail is at 3.36 m.
    expect(lane).toBeGreaterThanOrEqual(3.36);
    expect(a.vertexCount/3).toBeLessThan(7000);
  }
});

test.each(['apple','cherry','lilac'] as const)('%s tree keeps a clear space under its canopy',kind=>{
  const a=new GeoAcc();
  blossomTree(a,0,0,0,1,.45,kind);
  let low=Infinity;
  for(let i=0;i<a.pos.length;i+=3) {
    if(Math.hypot(a.pos[i],a.pos[i+2])>1.6)low=Math.min(low,a.pos[i+1]);
  }
  expect(low).toBeGreaterThan(2.1);
  expect(a.pos.every(Number.isFinite)).toBe(true);
  expect(a.nor.every(Number.isFinite)).toBe(true);
  expect(a.vertexCount/3).toBeLessThan(7000);
});
