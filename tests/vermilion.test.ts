import { test, expect } from 'vitest';
import { cleanup, match, pathLength, seed, world } from './harness';
import { moveOnFoot } from '../src/sim/VehicleContact';

test('Jade Harbour to the shrine opens one ascent at a time, including a climb on foot',()=>{
  seed(44);
  const w=world('vermilion');
  expect(w.terrain.heightAt(110,-34)).toBeLessThan(0);
  expect(w.col.groundTop(105,-34,41.6)).toBeCloseTo(41.6,2);
  for(let z=-49;z<=-10;z+=.25){
    expect(w.col.groundTop(105,z,41.6)).toBeCloseTo(41.6,2);
    expect(w.col.resolveCircle({x:105,z},.44,41.6,2.2)).toBe(false);
  }
  for(const z of [-10,-49]){
    let feet=w.terrain.heightAt(77,z);
    for(let i=0;i<56;i++)feet=w.col.groundTop(77+i*.46,z,feet);
    expect(feet).toBeCloseTo(41.6,2);
  }
  for(const approach of ['gate','flank']){
    const m=match(w,{mode:'siege',layer:'standard'});
    try {
      expect(m.objectives).toHaveLength(5);
      expect(m.curtains.lines).toHaveLength(4);
      for(const [i,{gate,walls}] of m.curtains.lines.entries()){
        const a=m.objectives[i].def,b=m.objectives[i+1].def;
        expect(w.terrain.heightAt(b.x,b.z)).toBeGreaterThan(w.terrain.heightAt(a.x,a.z));
        const route=()=>w.nav.walkingRoute(a.x,a.z,b.x,b.z);
        expect(route(),b.name).toHaveLength(0);
        if(approach==='gate')m.damageSection(gate,3);
        else m.damageSection(walls.find(v=>v.initial===2)!);
        expect(route(),b.name).not.toHaveLength(0);
        expect(pathLength(route(),a.x,a.z)).toBeLessThan(225);
        expect(m.dyn.bridges[i].down).toBe(approach==='gate');
      }
      if(approach==='gate'){
        const p=m.player.pos;
        p.set(92,w.terrain.heightAt(92,12),12);
        for(let i=0;i<364;i++){
          moveOnFoot(m,.25,0,1.76);
          p.y=m.groundAt(p.x,p.z,p.y);
        }
        expect(p.x).toBeGreaterThan(180);
        expect(p.y).toBeGreaterThan(48);
      }
    } finally { cleanup(w,m); }
  }
},60000);
