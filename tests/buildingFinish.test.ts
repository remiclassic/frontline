import { expect, test } from 'vitest';
import { Box3, Vector3 } from 'three/webgpu';
import { adjustDetail, SceneryBatch, shellParts } from '../src/render/SceneryBatch';
import { tileRoof } from '../src/world/BuildingFinish';
import { cottage, districtCraft, foundryRails, foundryWall } from '../src/world/TownCraft';
import type { Shell } from '../src/world/Dynamic';
import { UNIT } from '../src/world/Geo';
import { MAPS } from '../src/world/maps';
import { SHATTERPEAKS } from '../src/world/MountainMaps';
import { world } from './harness';

test('the raised factory vent sits on the fixed front roof, clear of the breakaway rear bay',()=>{
  const a=new SceneryBatch(), plot={y0:0,yaw:0,w:(x:number,z:number):[number,number]=>[x,z],box:()=>{}};
  districtCraft(a,plot,MAPS.iron,12,18,5.5,1.25,0x526172,4,false,true,35);
  const roof=new Box3();
  for(let i=0;i<a.pos.length;i+=3)if(a.pos[i+1]>5.5)roof.expandByPoint(new Vector3().fromArray(a.pos,i));
  expect(roof.max.y).toBeGreaterThan(5.5+1.25+1);
  expect(roof.max.z).toBeLessThan(9-2.4);
  expect(roof.min.z).toBeGreaterThan(-9);
  const g=a.build();
  expect(g.userData.ranges[0]).toBeLessThan(a.vertexCount);
  g.dispose();
});

test('stepped canal houses and pointed bell district gables both stay on the upper street wall',()=>{
  const plot={y0:0,yaw:0,w:(x:number,z:number):[number,number]=>[x,z],box:()=>{}};
  const peaks=['ashwick','mourning'].map(id=>{
    let peak=0;
    for(let seed=0;seed<10;seed++){
      const a=new SceneryBatch();
      districtCraft(a,plot,MAPS[id],13,14,10,.4,0xa28176,2.2,false,false,seed);
      for(let i=0;i<a.pos.length;i+=3){
        const height=a.pos[i+1]-10;
        if(height<=.4)continue;
        expect(a.pos[i+2]).toBeLessThan(-5);
        peak=Math.max(peak,height);
      }
    }
    return peak;
  });
  expect(peaks[0]).toBeGreaterThan(2);
  expect(peaks[1]).toBeGreaterThan(peaks[0]);
});

test.each(['valley','coast','frost'])('%s cottage dressing stays clear of panes and the detachable roof',id=>{
  const plot={y0:0,yaw:0,w:(x:number,z:number):[number,number]=>[x,z]};
  for(const h of [2.91,4.52]) {
    const a=new SceneryBatch();
    cottage(a,plot,MAPS[id],7,6,h,2.8,0x534a6e,id==='frost',31);
    expect(a.vertexCount/3).toBeLessThan(1800);
    const g=a.build();
    const positions=g.getAttribute('position'), pt=new Vector3();
    // Test entire triangle bounds, including edges crossing an opening.
    for(let i=0;i<positions.count;i+=3){
      const bounds=new Box3();
      for(let j=0;j<3;j++)bounds.expandByPoint(pt.fromBufferAttribute(positions,i+j));
      if(bounds.max.y>=h)expect(bounds.max.z).toBeLessThan(3-6*.2);
      if(bounds.max.y<=1 || bounds.min.y>=2.1)continue;
      expect(bounds.min.z>=.85 || bounds.max.z<=-.85).toBe(true);
    }
    g.dispose();
  }
});

test('industrial returns and bracing fit the surviving wall, including the fragment beside the door',()=>{
  const a=new SceneryBatch(), plot={y0:4,yaw:0,w:(x:number,z:number):[number,number]=>[x,z]};
  for(const h of [2.2,5.1,9.5]){
    const first=a.vertexCount;
    foundryWall(a,plot,Math.PI,6,-4,5.8,h,true);
    const bounds=new Box3().setFromArray(a.pos.slice(first*3));
    expect(bounds.min.x).toBeGreaterThanOrEqual(1.1);
    expect(bounds.max.x).toBeLessThanOrEqual(6.9);
    expect(bounds.min.y).toBeGreaterThanOrEqual(plot.y0);
    expect(bounds.max.y).toBeLessThanOrEqual(plot.y0+h);
  }
  const geometry=a.build();
  expect(geometry.userData.ranges[0]).toBeLessThan(a.vertexCount);
  geometry.dispose();
});

test('the Iron tram tracks follow the paving under both rails and all sleepers',()=>{
  const a=new SceneryBatch(), height=(x:number,z:number)=>8-.04*x+Math.sin(z);
  foundryRails(MAPS.iron.roads[0],height,()=>a);
  expect(a.vertexCount).toBeGreaterThan(0);
  expect(a.vertexCount/3).toBeLessThan(4000);
  let clearance=0;
  for(let i=0;i<a.pos.length;i+=3)
    clearance=Math.max(clearance,Math.abs(a.pos[i+1]-height(a.pos[i],a.pos[i+2])));
  expect(clearance).toBeLessThan(.065);
});

test.each(['tile','reed','zinc','snow'] as const)('%s roof keeps its silhouette and damage ownership at every distance', finish=>{
  const a=new SceneryBatch(), shell={} as Shell;
  a.box(0,0,0,12,1,12,0x48423a);
  const first=a.vertexCount;
  // The last two metres of the house belong to a separate breakable bay.
  a.prim(UNIT.prism,0,5,-1,8,2,6,0x536680);
  const prismEnd=a.vertexCount;
  tileRoof(a,(x,y,z)=>[x,y,z],4,4,2,-4,2,0x536680,317,finish);
  const tileEnd=a.vertexCount;
  a.box(0,5,-4,.13,.17,.12,0x483933);
  a.markShell(first,shell);
  const g=a.build(), pos=g.getAttribute('position'), reach=80;
  const draw=(x:number)=>{
    adjustDetail(g,new Vector3(x,5,0),reach);
    return g.drawRange.count;
  };
  expect(draw(0)).toBe(a.vertexCount);
  expect(draw(130)).toBe(tileEnd);
  expect(draw(240)).toBe(prismEnd);
  const bounds=new Box3(), point=new Vector3();
  for(let i=first;i<prismEnd;i++) bounds.expandByPoint(point.fromBufferAttribute(pos,i));
  expect(bounds.min.toArray()).toEqual([-4,4,-4]);
  expect(bounds.max.toArray()).toEqual([4,6,2]);
  for(let i=prismEnd;i<tileEnd;i++) expect(pos.getZ(i)).toBeLessThanOrEqual(2);
  expect(shellParts.get(shell)?.map(p=>[p.first,p.end])).toEqual([
    [first,prismEnd],[prismEnd,tileEnd],[tileEnd,a.vertexCount]
  ]);
  g.dispose();
});

test.each([SHATTERPEAKS,MAPS.jungle])('$name retains the full stair flights and summit path',map=>{
  const {col,terrain}=world(map.id,map);
  const {x,z}=map.objectives.find(o=>o.site==='temple')!;
  const base=terrain.heightAt(x,z);
  for(const s of [-1,1]) {
    let y=base;
    for(let i=0;i<16;i++){
      const tread=z+s*(11-(i+.5)*.55);
      y=col.groundTop(x,tread,y);
      expect(y).toBeCloseTo(base+(i+1)*.4);
      expect(col.resolveCircle({x,z:tread},.38,y,1.76,.45)).toBe(false);
    }
    for(let j=0;j<=10;j++)expect(col.resolveCircle({x,z:z+s*.2*j},.38,y,1.76,.45)).toBe(false);
  }
});
