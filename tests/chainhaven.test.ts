import {expect,test} from 'vitest';
import {world} from './harness';

test('chain walks and citadel gallery are continuous and leave a passage beneath the gallery',()=>{
  const {terrain,col}=world('chainhaven');
  function walk(x:number,z:number,feet:number){
    const y=Math.max(terrain.heightAt(x,z),col.groundTop(x,z,feet));
    expect(Math.abs(y-feet),'step at '+x+','+z).toBeLessThan(.45);
    expect(col.resolveCircle({x,z},.42,y,1.82),'blocked at '+x+','+z).toBe(false);
    return y;
  }
  let berth=60;
  expect(terrain.heightAt(0,70)).toBeLessThan(30);
  for(let x=-31;x<=31;x+=.25)walk(x,70,60);
  for(let z=24;z<=115;z+=.2)berth=walk(0,z,berth);
  expect(berth).toBeCloseTo(73);
  for(const side of [-1,1]){
    for(const x of [16,32]){
      const c=x===16?40:45;
      for(let z=c-6;z<c+6;z+=.25)expect(walk(x*side,z,60)).toBeCloseTo(60);
    }
    let feet=60;
    for(let x=48;x<=226;x+=.25)feet=walk(x*side,31,feet);
    expect(feet).toBeCloseTo(60);
    feet=84;
    for(let z=-280;z>=-300;z-=.25)feet=walk(24*side,z,feet);
    for(let x=24;x>=0;x-=.25)feet=walk(x*side,-300,feet);
    expect(feet).toBeCloseTo(92);
    for(const stair of [-6,6]){
      feet=60;
      for(let z=-5;z>=-26;z-=.18)feet=walk(side*54+stair,z,feet);
      expect(feet).toBeCloseTo(68);
    }
    for(let z=-20;z>=-36;z-=.25)expect(walk(side*54,z,60)).toBeCloseTo(60);
  }
  for(let z=-296;z>=-304;z-=.25)expect(walk(0,z,84)).toBeCloseTo(84);
},60000);
