import { expect,test } from 'vitest';
import { stepWindlass } from '../src/world/atlas/Windlass';
import { world,seed } from './harness';

test('Skyfall landing routes survive both positions of the loading islands',()=>{
  seed(44);
  const w=world('windlass');
  let stair=40.175;
  for(let j=0;j<36;j++){
    stair=w.col.groundTop(-27+j*.56,0,stair);
    expect(stair).toBeCloseTo(40.175+10.055*(j+1)/36,3);
  }
  expect(w.col.groundTop(-6,0,stair)).toBeCloseTo(50.23,2);
  for(const sign of [-1,1]){
    for(const [x,z] of [[65*sign,0],[28*sign,-25],[28*sign,25]]){
      expect(w.terrain.heightAt(x,z)).toBeCloseTo(40,2);
      expect(w.nav.walkingRoute(x,z,0,0)).not.toHaveLength(0);
    }
    let y=sign<0?50.17:40.17;
    for(let frame=0;frame<=640;frame++){
      stepWindlass(w.col,frame/20);
      y=w.col.groundTop(0,50*sign,y);
      expect(w.col.groundTop(6.1,50*sign+6.4,y+1.34)).toBeCloseTo(y+1.34,3);
      expect(y).toBeGreaterThanOrEqual(40.16);
      if(frame%320===0){
        expect(w.col.groundTop(0,41.9*sign,y)).toBeCloseTo(y,2);
        // Both plank runs must continue without a hole or an unexpected step.
        let last=y;
        for(let z=42;z>=0;z-=.25){
          const top=w.col.groundTop(0,z*sign,last);
          expect(Math.abs(top-last)).toBeLessThan(.3);
          last=top;
        }
      }
    }
    expect(y).toBeCloseTo(sign<0?50.17:40.17,2);
  }
},60000);
