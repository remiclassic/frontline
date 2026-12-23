import { expect,test } from 'vitest';
import { seed,world } from './harness';
import { liftHeight,stepExchange } from '../src/world/atlas/Exchange';

test('all nine exchange lifts board, rise and return with supported riders and upper exits',()=>{
  seed(44);
  const w=world('exchange');
  for(const x of [-17,17])for(const s of [-1,1]){
    if(s===1)expect(w.terrain.heightAt(x,21)).toBeLessThan(3);
    else expect(w.terrain.heightAt(x,-21)).toBeCloseTo(8,2);
    expect(w.col.groundTop(x,s*21,8)).toBeCloseTo(8.15,2);
  }
  for(const x of [-16,16])for(const s of [-1,1]){
    for(let j=15;j<41;j+=.5){
      expect(w.col.groundTop(x,s*j,24.13)).toBeCloseTo(24.13,3);
      expect(w.col.resolveCircle({x,z:s*j},.44,24.13,2.2)).toBe(false);
    }
  }
  const heights=Array.from({length:9},(_,i)=>liftHeight(i,0));
  for(let frame=0;frame<=720;frame++){
    stepExchange(w.col,frame/20);
    for(let i=0;i<9;i++){
      const x=(Math.floor(i/3)-1)*32,z=(i%3-1)*30;
      heights[i]=w.col.groundTop(x,z,heights[i]);
      expect(heights[i]).toBeCloseTo(liftHeight(i,frame/20),4);
      if(frame%10===0)expect(w.col.resolveCircle({x,z},.44,heights[i],2.2)).toBe(false);
    }
  }
  for(const x of [-32,0,32])for(const s of [-1,1]){
    for(let j=35;j<=42;j++)expect(w.col.groundTop(x,s*j,24.13)).toBeCloseTo(24.13,3);
  }
  for(const s of [-1,1]){
    let y=8;
    for(let x=78;x>=45;x-=.24){
      const next=w.col.groundTop(x*s,15*s,y);
      y=Math.max(next,w.terrain.heightAt(x*s,15*s));
    }
    expect(y).toBeCloseTo(24.13,3);
  }
},60000);
