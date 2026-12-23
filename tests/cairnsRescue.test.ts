import {expect,it} from 'vitest';
import {cleanup,match,world} from './harness';
import {fieldBattle} from '../src/core/Battlefields';

it('an outpaced calf waits until coaxed from a crouch',()=>{
  const w=world('cairns'),m=match(w,fieldBattle('cairns')),p=m.player;
  try {
    m.spawn(p,'hq');
    const height=(x:number,z:number)=>w.terrain.heightAt(x,z);
    expect(height(-100,-110)-height(0,0)).toBeGreaterThan(43);
    for(let i=1;i<=64;i++){
      const at=(k:number)=>height(20*k/64,-25-63*k/64);
      expect(Math.abs(at(i)-at(i-1))).toBeLessThan(.45);
    }
    for(const i of [0,1,2]){
      const {x,z}=m.objectives[i].def;
      p.pos.set(x,w.terrain.heightAt(x,z),z);
      p.crouch=i<2;
      m.mode.tick(m,p.crouch?1.5:3);
      expect(m.objectives[i].owner).toBe(0);
    }
    p.pos.z+=26;
    m.mode.tick(m,1);
    expect(m.mode.status(m,0)).toContain('Crouch to coax');
    p.crouch=true;
    m.mode.tick(m,.2);
    expect(m.mode.status(m,0)).toContain('Calf returning');
  } finally {cleanup(w,m);}
},60000);
