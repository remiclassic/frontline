import {describe,it,expect} from 'vitest';
import * as T from 'three/webgpu';
import {uniform84} from '../src/dev/FoxUniform';
import {heroGeometry} from '../src/dev/FoxHero';
import {isEdition} from '../src/dev/Painterly';
import {FoxBrush} from '../src/dev/FoxBrush';

describe('Ink V8.4',()=>{
  it('retains A, B, C and the portrait baseline',()=>{
    for(const id of ['ink-v83','ink-v84-a','ink-v84-b','ink-v84'])expect(isEdition(id)).toBe(true);
  });
  it.each([1,2,3,4])('keeps every uniform surface finite at level %i',level=>{
    for(const part of ['body','glove','boot','knee','shoulder']){
      let count=0,invalid=0;
      uniform84(level,(p,n,c)=>{
        count++;
        if(!Number.isFinite(p.length()+n.length()+c.r+c.g+c.b)||n.length()<.95)invalid++;
      },part);
      expect(count).toBeGreaterThan(0);
      expect(count%3).toBe(0);
      expect(invalid).toBe(0);
    }
    const mesh=new FoxBrush(level,undefined,undefined,true,true,true).mesh;
    const w=mesh.attributes.brushWeights;
    expect(mesh.index!.array.every(i=>i<w.count)).toBe(true);
    for(let i=0;i<w.count;i++)expect(w.getX(i)+w.getY(i)+w.getZ(i)).toBeCloseTo(1);
  });
  it('splits the boot at the original toe joint',()=>{
    const source=new T.BoxGeometry().toNonIndexed();
    source.clearGroups();
    source.setAttribute('color',source.attributes.normal.clone());source.deleteAttribute('uv');
    const hinge=-.11102;
    for(const toe of [true,false]){
      const g=heroGeometry(source,'boot',4,true,true,true,true,true,hinge,toe);
      const p=g.attributes.position;
      const zs=Array.from({length:p.count},(_,i)=>p.getZ(i));
      expect(toe?Math.max(...zs):Math.min(...zs)).toBeCloseTo(toe?0:hinge,5);
      expect(Math.min(...zs)).toBeLessThan(-.06);
      for(const a of Object.values(g.attributes))expect(a.count).toBe(p.count);
    }
  });
});
