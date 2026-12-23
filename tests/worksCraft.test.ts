import { expect, test } from 'vitest';
import { MAPS } from '../src/world/maps';
import { SceneryBatch, shellParts } from '../src/render/SceneryBatch';
import { worksDistricts } from '../src/world/WorksDistricts';
import { GeoAcc } from '../src/world/Geo';
import { world } from './harness';

test.each(['medcoast','shattered','starfrost','brassworks','rimeworks','blackhammer','iron','reactor'])(
  '%s keeps complete silhouettes and finite geometry on a fully occupied works district', id=>{
    const a=new SceneryBatch(true);
    worksDistricts({map:MAPS[id],acc:()=>a,clear:()=>true,h:()=>7,shells:[],
      plant(){},path(){},reserve(){},solid(_x,_y,_z,w,h,d){
        expect(Math.min(w,h,d)).toBeGreaterThan(0);
      }},new GeoAcc());
    for(const attr of [a.pos,a.nor,a.col])expect(attr.every(Number.isFinite)).toBe(true);
    expect(a.vertexCount/3).toBeLessThan(21000);
    const g=a.build();
    expect(g.userData.ranges[0]).toBeLessThan(a.vertexCount);
    g.dispose();
  },
);

test('the high bucket wheel is bound to its breakable mill roof',()=>{
  const {builder}=world('titans-reach');
  const mill=builder.dyn.shells.find(s=>s.x===20&&s.z===3)!;
  let top=0;
  for(const part of shellParts.get(mill)??[]) {
    const p=part.geometry.getAttribute('position');
    for(let i=part.first;i<part.end;i++)top=Math.max(top,p.getY(i));
  }
  expect(top).toBeGreaterThan(mill.y+mill.h+30);
});

test('the smelter stands on a solid foundation off the transfer road',()=>{
  const {col,nav}=world('blackhammer');
  const f=col.all.find(c=>Math.abs(c.hx-7.05)<.01&&Math.abs(c.hz-7.05)<.01&&c.y1-c.y0>38);
  expect(f).toBeDefined();
  expect(nav.isBlocked(f!.x,f!.z)).toBe(true);
  expect(nav.isBlocked(f!.x,-46)).toBe(false);
});
