import { expect, test } from 'vitest';
import { world } from './harness';

test('the assembly stair can be climbed and descended through the original doorway',()=>{
  const {col,terrain}=world('capital');
  for(const x of [88.8,90,91.2]){
    const approach=terrain.heightAt(x,-68);
    let feet=approach,crest=feet;
    for(let i=0;i<=480;i++){
      const z=-92+Math.abs(240-i)*.1,p={x,z};
      col.resolveCharacter(p,.41,feet,1.82);
      expect(p).toEqual({x,z});
      const y=Math.max(terrain.heightAt(x,z),col.groundTop(x,z,feet));
      expect(Math.abs(y-feet)).toBeLessThan(.45);
      crest=Math.max(y,crest);
      feet=y;
    }
    expect(crest-approach).toBeGreaterThan(1.4);
    expect(feet-approach).toBeLessThan(.2);
  }
});

test('the palace wings span open arcades and the rear passage remains clear',()=>{
  const {col,terrain}=world('capital');
  const check=(x:number,z:number)=>{
    const p={x,z};
    col.resolveCharacter(p,.41,terrain.heightAt(x,z),1.82);
    expect(p).toEqual({x,z});
  };
  for(const side of [-1,1])for(const offset of [31.71,36.11,40.51]){
    const x=90+offset*side,y=terrain.heightAt(x,-89);
    expect(col.ceiling(x,-89,.41,y+2,y+18)-y).toBeGreaterThan(6);
    expect(col.ceiling(x,-89,.41,y+2,y+18)-y).toBeLessThan(12);
    for(let z=-95;z<=-83;z+=.25)check(x,z);
  }
  for(let x=53;x<127;x+=.25)check(x,-100.5);
});
