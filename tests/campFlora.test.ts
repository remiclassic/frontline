import { expect, it } from 'vitest';
import { campPlant, rosette, spires, tussock } from '../src/warcamp/CampFlora';
import { GeoAcc } from '../src/world/Geo';

for(const type of ['bush','sapling','reed','fern','flower','tussock'] as const){
  it(type+' keeps its height and uses fewer vertices at distance',()=>{
    const [near,far]=[false,true].map(thin=>type==='tussock'?tussock(thin):campPlant(type,thin));
    for(const g of [near,far]){
      g.computeBoundingBox();
      const {position,normal,color}=g.attributes;
      expect(position.count).toBeGreaterThan(0);
      for(const a of [position,normal,color]){
        expect(a.count).toBe(position.count);
        expect(a.array.every(Number.isFinite)).toBe(true);
      }
    }
    expect(far.attributes.position.count).toBeLessThan(near.attributes.position.count*.55);
    expect(far.boundingBox!.max.y/near.boundingBox!.max.y).toBeGreaterThan(.8);
    near.dispose();far.dispose();
  });
}

it('keeps flower spikes visible above the avenue leaves',()=>{
  const g=new GeoAcc();
  rosette(g,0,0,0,1,.5,true);
  const start=g.vertexCount;
  spires(g,0,0,0,1,0xae65d0);
  const heights=g.pos.filter((_,i)=>i%3===1);
  expect(Math.max(...heights.slice(start))).toBeGreaterThan(Math.max(...heights.slice(0,start)));
});
