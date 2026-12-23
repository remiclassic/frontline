import {expect,it} from 'vitest';
import {portrait} from '../src/dev/FoxPortrait';
import {Speech} from '../src/dev/FoxHero';

it.each([1,2,3,4])('keeps the brow and mouth independent at G%i',level=>{
  const head=(edition:number)=>portrait('head',level,true,1,true,2,true,edition);
  const g=head(9),speech=new Speech(g),base=g.attributes.position.array;
  expect(head(8).attributes.position.array).toEqual(head(6).attributes.position.array);
  expect(head(7).attributes.position.array).toEqual(base);
  expect(g.userData.brows.length).toBeGreaterThan(0);
  const raised=speech.update(.7,1).attributes.position.array.slice();
  const lowered=speech.update(.7,-1).attributes.position.array;
  expect(raised.every(Number.isFinite)&&lowered.every(Number.isFinite)).toBe(true);
  expect(g.userData.brows.every(({i}:{i:number})=>raised[i+1]>lowered[i+1])).toBe(true);
  expect(speech.update(0,0).attributes.position.array.every((x,i)=>x===base[i])).toBe(true);
  for(const side of [-1,1]){
    const ear=portrait('ear',level,true,side,true,2,true,9,3);
    expect(ear.attributes.normal.array.every(Number.isFinite)).toBe(true);
  }
});


it.each([1,2,3,4])('joins both sides of the nape at G%i during speech',level=>{
  const head=portrait('head',level,true,1,true,2,true,9);
  const uv=head.attributes.uv;
  const jaw=new Speech(head);
  for(const amount of [0,.5,1]){
    const points=jaw.update(amount).attributes.position;
    const pairs=new Map<string,number>();
    for(let i=0;i<uv.count;i++){
      if(uv.getX(i)!==16/2048||uv.getY(i)<.75)continue;
      expect(Math.abs(points.getX(i))).toBeLessThan(1e-7);
      const id=[points.getY(i),points.getZ(i)].join(',');
      pairs.set(id,(pairs.get(id)??0)+1);
    }
    expect(pairs.size).toBeGreaterThan(4);
    expect([...pairs.values()].every(n=>n%2===0)).toBe(true);
  }
});
