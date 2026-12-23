import {describe,it,expect} from 'vitest';
import * as T from 'three/webgpu';
import {FoxBrush} from '../src/dev/FoxBrush';
import {portrait} from '../src/dev/FoxPortrait';
import {uniform84} from '../src/dev/FoxUniform';
import {isEdition} from '../src/dev/Painterly';
import {tailJoint} from '../src/render/creatures/Tails';

describe('V8.5 isolated surface study',()=>{
  it('preserves the baseline and the three selectable editions',()=>{
    for(const id of ['ink-v84','ink-v85-a','ink-v85-b','ink-v85'])expect(isEdition(id)).toBe(true);
  });
  it.each([1,2,3,4])('uses a single closed pelt through posing at G%i',level=>{
    const brush=new FoxBrush(level,undefined,undefined,true,true,true,2);
    const a=new T.Object3D(),b=new T.Object3D();
    a.position.set(...tailJoint('fox',0));b.position.set(...tailJoint('fox',1));
    const g=brush.pose(a,b),edges=new Map<string,number>(),indices=g.index!.array;
    for(let i=0;i<indices.length;i++){
      const u=indices[i],v=indices[i%3===2?i-2:i+1];
      const key=Math.min(u,v)+'/'+Math.max(u,v);
      edges.set(key,(edges.get(key)??0)+1);
    }
    expect([...edges.values()].every(n=>n===2)).toBe(true);
    expect(g.attributes.position.count-edges.size+indices.length/3).toBe(2);
    const rest=g.attributes.position.array.slice();
    for(const angle of [-.7,0,.7]){
      a.rotation.y=angle;b.rotation.x=angle*.8;brush.pose(a,b);
      expect(g.attributes.position.array[0]).toBe(rest[0]);
      expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
      expect(g.attributes.normal.array.every(Number.isFinite)).toBe(true);
    }
  });
  it.each([1,2])('keeps face and joint streams valid at cut %i',cut=>{
    for(const part of ['eye','head','ear','lid']){
      const g=portrait(part,4,true,1,true,cut);
      for(const a of Object.values(g.attributes)){
        expect(a.array.every(Number.isFinite)).toBe(true);
        expect(a.count).toBe(g.attributes.position.count);
      }
      expect(g.index!.array.every(i=>i<g.attributes.position.count)).toBe(true);
    }
  });
  it('reduces tessellation on the replacement fittings',()=>{
    const counts=[0,1,2].map(cut=>{
      let total=0;
      for(const part of ['body','boot','glove','knee','shoulder'])uniform84(4,()=>total++,part,cut);
      return total;
    });
    expect(counts[0]).toBe(counts[1]);
    expect(counts[2]).toBeLessThan(counts[1]);
  });
});
