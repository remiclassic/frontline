import {expect,test} from 'vitest';
import {world} from './harness';
import {stepUnderstep} from '../src/world/atlas/Understep';

test('both railway lifts stop level with the viaduct and return',()=>{
  const {col}=world('understep');
  for(const x of [-90,90]){
    let y=4;
    for(let i=0;i<=840;i++){
      stepUnderstep(col,i/20);
      y=col.groundTop(x,-96.5,y);
      if(i===420){
        expect(y).toBeCloseTo(27);
        for(let z=-96;z<=-89;z+=.25)expect(col.groundTop(x,z,y)).toBeCloseTo(27);
      }
    }
    expect(y).toBeCloseTo(4.08);
  }
},60000);

test('the two thermal garden stairs meet at the same gallery',()=>{
  const {terrain,col}=world('understep');
  for(const side of [-1,1]){
    let feet=4;
    function walk(x:number,z:number){
      const y=Math.max(terrain.heightAt(x,z),col.groundTop(x,z,feet));
      expect(Math.abs(feet-y)).toBeLessThan(.45);
      expect(col.resolveCircle({x,z},.42,y,1.8),'blocked at '+x+','+z).toBe(false);
      feet=y;
    }
    for(let z=-16;z>=-32;z-=.25)walk(83+21*side,z);
    for(let x=21;x>=0;x-=.25)walk(83+x*side,-32);
    expect(feet).toBeCloseTo(10);
  }
},60000);

test('the freight lift carries a rider from the plaza to the gallery and back',()=>{
  const {col,terrain}=world('understep');
  let foot=terrain.heightAt(-90,-15);
  for(let i=0;i<=600;i++){
    stepUnderstep(col,i/20);
    foot=col.groundTop(-90,-15,foot);
    if(i===300){
      expect(foot).toBeCloseTo(16);
      expect(col.groundTop(-90,-20,foot)).toBeCloseTo(16);
    }
  }
  expect(foot).toBeCloseTo(4.12);
},60000);

test('Lower City footbridge passes below the viaduct without an obstructing pier',()=>{
  const {col}=world('understep');
  for(let z=4;z>=-94;z--){
    expect(col.groundTop(0,z,4.04)).toBeCloseTo(4.04);
    expect(col.ceiling(0,z,.43,4,6.2)).toBe(6.2);
    expect(col.resolveCircle({x:0,z},.43,4.04,1.82)).toBe(false);
  }
},60000);
