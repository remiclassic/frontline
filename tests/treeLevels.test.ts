import { describe, expect, it } from 'vitest';
import { MeshBasicMaterial, Matrix4, PerspectiveCamera, Vector3 } from 'three/webgpu';
import { treeLevels, treeSpecies, variantCount } from '../src/world/TreeLevels';
import { VegLod } from '../src/render/VegLod';
import { treeModel } from '../src/world/Forest';

describe('production woodland batches',()=>{
  it('skips hero storage on compact builds, preserves HDR and supports Valley scaling',()=>{
    const levels=treeLevels('snowpine',false,66,true);
    expect(levels[0]).toBe(levels[1]);
    const g=levels[1], source=treeModel('snowpine',0,false,66);
    expect(g.attributes.position.array).toEqual(source.attributes.position.array);
    expect(g.attributes.normal.normalized).toBe(true);
    expect(g.attributes.normal.array).toBeInstanceOf(Int8Array);
    const bytes=Object.values(g.attributes).reduce((sum,a)=>sum+a.array.byteLength,0);
    expect(bytes/g.attributes.position.count).toBe('Float16Array' in globalThis?23:29);
    let peak=0, error=0;
    for(let i=0;i<source.attributes.color.array.length;i++){
      const value=source.attributes.color.array[i];
      peak=Math.max(peak,value);
      error=Math.max(error,Math.abs(g.attributes.color.array[i]-value));
    }
    expect(peak).toBeGreaterThan(1);
    expect(error).toBeLessThan(.001);
    for(const geo of [g,source]) geo.scale(1.32,15/geo.boundingBox!.max.y,1.32);
    let maxDelta=0;
    const n=new Vector3(), target=new Vector3();
    for(let j=0;j<g.attributes.normal.count;j++){
      n.fromBufferAttribute(g.attributes.normal,j);
      target.fromBufferAttribute(source.attributes.normal,j);
      maxDelta=Math.max(maxDelta,n.distanceTo(target));
    }
    expect(maxDelta).toBeLessThan(.02);
    for(const geo of new Set([...levels,source])) geo.dispose();
  });
  it.each(treeSpecies)('%s has finite geometry, fixed roots and bounded horizon geometry',kind=>{
    for(let i=0;i<variantCount;i++){
      const levels=treeLevels(kind,!!(i%2),66+i);
      expect(levels).toHaveLength(5);
      for(const [index,g] of levels.entries()){
        const {position:p,treeMotion:wind}=g.attributes;
        expect(p.count/3).toBeLessThanOrEqual([6000,3000,800,100,64][index]);
        expect(wind.count).toBe(p.count);
        expect(Object.values(g.attributes).every(a=>a.array.every(Number.isFinite))).toBe(true);
        let fixed=true;
        for(let j=0;j<p.count;j++) if(p.getY(j)<.4 || index>=3)
          fixed &&= wind.getX(j)===0 && wind.getY(j)===0;
        expect(fixed).toBe(true);
        g.dispose();
      }
    }
  });
  it('preserves all stems, changes detail when scoped and caps mobile geometry',()=>{
    const geos=treeLevels('oak',false,66), veg=new VegLod();
    const mats=new Float32Array(80);
    [5,36,90,145,320].forEach((z,i)=>new Matrix4().makeTranslation(0,0,z).toArray(mats,i*16));
    const meshes=veg.add({geos,grass:false,shadow:[true,true,false,false,false]},mats,new Float32Array(15),new MeshBasicMaterial(),true);
    const counts=()=>meshes.map(m=>m.count), eye=new Vector3();
    veg.update(0,eye);
    expect(counts()).toEqual([1,1,1,1,1]);
    veg.update(0,eye,true);
    expect(veg.written).toBe(0);
    veg.setProjection(new PerspectiveCamera(18),900);
    veg.update(.01,eye);
    expect(counts()).toEqual([1,1,2,1,0]);
    veg.setRanges({near:20,mid:60,grassNear:13,grassKeep:.22},true);
    veg.update(.01,eye);
    expect(counts()[0]).toBe(0);
    expect(counts().reduce((a,b)=>a+b)).toBe(5);
  });
});
