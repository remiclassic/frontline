import {describe,it,expect} from 'vitest';
import {portrait} from '../src/dev/FoxPortrait';
import {Speech} from '../src/dev/FoxHero';
import {FoxBrush} from '../src/dev/FoxBrush';
import {isEdition} from '../src/dev/Painterly';

describe('Ink V8.3 studio',()=>{
  it('keeps all historical controls',()=>{
    for(const edition of ['ink-v8','ink-v81','ink-v82','ink-v83-a','ink-v83-b','ink-v83'])expect(isEdition(edition)).toBe(true);
  });
  it.each([1,2,3,4])('keeps all vertex channels aligned at cut %i',level=>{
    for(const part of ['head','eye','lid','ear']){
      const g=portrait(part,level,true);
      const count=g.attributes.position.count;
      for(const attr of Object.values(g.attributes)){
        expect(attr.count).toBe(count);
        expect(attr.array.every(Number.isFinite)).toBe(true);
      }
      expect(g.index!.array.every(i=>i<count)).toBe(true);
      expect(g.index!.count%3).toBe(0);
      if(part==='head'){
        const face=new Speech(g);
        const open=face.update(.8);
        expect(open.index).toBe(g.index);
        expect(open.attributes.position.array.some((x,i)=>x!==g.attributes.position.array[i])).toBe(true);
        expect(face.update(0).attributes.position.array).toEqual(g.attributes.position.array);
      }
    }
    const brush=new FoxBrush(level,undefined,undefined,true,true);
    expect(brush.mesh.attributes.position.array.every(Number.isFinite)).toBe(true);
  });
});
