import { expect, it } from 'vitest';
import { speciesAt, treeModel } from '../src/world/Forest';
import { floorModel } from '../src/world/ForestFloor';
import { MAP, roadDist, setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { GeoAcc } from '../src/world/Geo';
import { Terrain } from '../src/world/Terrain';
import { SHATTERPEAKS } from '../src/world/MountainMaps';
import { chapelCrags } from '../src/world/MountainScenery';

it('keeps the spread of both sector variants when dropping the fine leaf sprays', () => {
  const species = ['pine', 'fir', 'snowpine', 'cedar', 'larch', 'broad', 'maple', 'oak', 'birch', 'cypress', 'jungle', 'olive', 'palm'] as const;
  for (const type of species) for (const seed of [66, 67]) {
    const widths = ([0, 1] as const).map(level => {
      const model = treeModel(type, level, false, seed);
      const { min, max } = model.boundingBox!;
      const n = model.attributes.normal.array;
      let error = 0;
      for (let i = 0; i < n.length; i += 3) {
        error = Math.max(error, Math.abs(Math.hypot(n[i], n[i + 1], n[i + 2]) - 1));
      }
      expect(error, type).toBeLessThan(0.0001);
      expect(model.attributes.position.count / 3, type).toBeLessThanOrEqual(level ? 200 : 1400);
      model.dispose();
      return Math.hypot(max.x - min.x, max.z - min.z);
    });
    expect(widths[1] / widths[0], type).toBeGreaterThan(.76);
    expect(widths[1] / widths[0], type).toBeLessThan(1.24);
  }
});

it('keeps the Briarwood valley golden and the high crest evergreen', () => {
  function stand(height:number) {
    return Array.from({length:200},(_,i)=>speciesAt(MAPS.briarwood,'fir',i*.87-90,Math.sin(i)*60,height));
  }
  const low=stand(7), high=stand(25);
  expect(stand(7)).toEqual(low);
  expect(low).toContain('maple');
  expect(low.filter(species=>species==='larch').length).toBeGreaterThan(65);
  expect(high.filter(species=>species==='fir').length).toBeGreaterThan(125);
  for(const lod of [0,1,2] as const){
    const spring=treeModel('larch',lod,false,3151), autumn=treeModel('larch',lod,true,3151);
    const {position,color}=autumn.attributes;
    expect(position.array).toEqual(spring.attributes.position.array);
    if(lod===2)expect(position.count/3).toBeLessThanOrEqual(40);
    // Crown tips change from green to gold without changing the bark.
    let tips=0;
    for(let i=0;i<position.count;i++){
      if(position.getY(i)<1)expect(color.getX(i)).toBe(spring.attributes.color.getX(i));
      if(position.getY(i)>6 && color.getX(i)>.45 && color.getY(i)>.18)tips++;
    }
    expect(tips).toBeGreaterThan(3);
    spring.dispose();
    autumn.dispose();
  }
});

it('keeps meadow costs fixed as the palette changes across biomes', () => {
  const previous = MAP;
  const palettes = new Set<string>();
  try {
    for (const map of [MAPS.valley, MAPS.dust, MAPS.frost, MAPS.hollowlands]) {
      setActiveMap(map);
      for (const thin of [false, true]) {
        const tuft = floorModel('grass', thin, false);
        const { position, color } = tuft.attributes;
        expect(position.count / 3).toBeLessThanOrEqual(thin ? 10 : 26);
        expect(color.array.every(Number.isFinite)).toBe(true);
        if (!thin) palettes.add(color.array.join(','));
        tuft.dispose();
      }
    }
    expect(palettes.size).toBe(4);
  } finally {
    setActiveMap(previous ?? MAPS.valley);
  }
});

it('grounds both distant flowers and keeps the near heads at the same heights', () => {
  for (const thin of [true,false]) {
    const flowers=floorModel('flower',thin,false);
    const pos=flowers.attributes.position, tips=new Set<number>();
    // Stems have a pair of vertices below soil and the third at the calyx.
    for(let i=0;i<pos.count;i+=3) {
      if(pos.getY(i)<0 && pos.getY(i+1)<0 && pos.getY(i+2)>.25)
        tips.add(Math.round(pos.getY(i+2)*1000));
    }
    expect(tips.has(500) && tips.has(425)).toBe(true);
    expect(pos.count/3).toBeLessThanOrEqual(thin?12:58);
    flowers.dispose();
  }
});

it('holds the top fork of bare trees as their side branches thin out', () => {
  for(const seed of [66,67,931,1324]){
    const heights=([0,1,2] as const).map(level=>{
      const g=treeModel('dead',level,false,seed);
      const height=g.boundingBox!.max.y;
      g.dispose();
      return height;
    });
    expect(Math.max(...heights)-Math.min(...heights)).toBeLessThan(.65);
  }
});

it('keeps the chapel shelves above the court and clear of the mountain roads',()=>{
  const previous=MAP;
  try{
    setActiveMap(SHATTERPEAKS);
    const terrain=new Terrain(), crags=new GeoAcc();
    terrain.generate();
    chapelCrags((x,z)=>terrain.heightAt(x,z),(x,z)=>{
      expect(z).toBeLessThanOrEqual(-103);
      expect(roadDist(x,z)).toBeGreaterThanOrEqual(6);
      expect(terrain.heightAt(x,z)).toBeGreaterThan(terrain.heightAt(23,-103)+5);
      return crags;
    });
    expect(crags.vertexCount).toBeGreaterThan(0);
    expect(crags.vertexCount/3).toBeLessThan(3500);
    expect(crags.pos.every(Number.isFinite)).toBe(true);
  }finally{setActiveMap(previous??MAPS.valley);}
});
