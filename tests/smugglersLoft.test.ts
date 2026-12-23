import {test,expect} from 'vitest';
import {world} from './harness';

test('both quays have an unbroken route to the rope bridge and tavern stairs',()=>{
  const {terrain,col}=world('loft');
  function walk(x:number,z:number,feet:number){
    const y=Math.max(terrain.heightAt(x,z),col.groundTop(x,z,feet));
    expect(Math.abs(y-feet),'step at '+x+','+z).toBeLessThan(.45);
    expect(col.resolveCircle({x,z},.39,y,1.75),'blocked at '+x+','+z).toBe(false);
    return y;
  }
  for(const s of [-1,1]){
    let y=34;
    for(const t of [-1,1]){
      for(let z=32;z<=56;z+=.25)y=walk(s*(34+t*4.31),z,y);
    }
    for(let x=-4;x<=4;x+=.25)y=walk(s*(34+x),56,y);
    for(let z=5;z<=31;z+=.25)y=walk(29*s,z,y);
    for(let x=29;x>=0;x-=.25)y=walk(s*x,31,y);
    y=34;
    for(let z=5;z>=-10;z-=.25)y=walk(s*25,z,y);
    expect(y).toBeCloseTo(39.3);
    for(let x=25;x>=0;x-=.25)y=walk(s*x,-10,y);
    y=34;
    for(let x=41;x>=0;x-=.25)y=walk(s*x,-29,y);
    expect(y).toBeCloseTo(42.1);
  }
},60000);
