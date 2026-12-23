import {describe,it,expect} from 'vitest';
import {portrait} from '../src/dev/FoxPortrait';
import {islands,tiers} from '../src/dev/fox87/Atlas';
import {Speech} from '../src/dev/FoxHero';

describe('Ink 8.7 isolated study',()=>{
  it.each([1,2,3,4])('keeps painted A geometry and sockets at G%i',level=>{
    for(const part of ['head','ear','eye','lid']){
      const build=(id:number)=>portrait(part,level,true,1,true,2,true,id);
      const source=build(0),a=build(1),b=build(2),c=build(3);
      expect(a.attributes.position.array).toEqual(source.attributes.position.array);
      expect(a.index!.array).toEqual(source.index!.array);
      for(const g of [a,b,c]){
        islands(g,part);
        const {uv,position}=g.attributes;
        expect(uv.count).toBe(position.count);
        expect(uv.array.every(n=>n>0&&n<1)).toBe(true);
        expect(position.array.every(Number.isFinite)).toBe(true);
        expect(g.index!.array.every(i=>i<position.count)).toBe(true);
        if(part==='head')expect(new Speech(g).update(.7).attributes.uv).toBe(uv);
      }
      if(part==='ear')expect(c.index!.count).toBeLessThan(b.index!.count);
    }
  });
  it('uses power-of-two maps across six studies',()=>{
    expect(tiers.length).toBe(6);
    for(const [_,g,n] of tiers){
      expect(Math.log2(n)%1).toBe(0);expect(g).toBeGreaterThan(0);
    }
  });
});
