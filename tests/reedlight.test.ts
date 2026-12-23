import { expect,test } from 'vitest';
import { cleanup,match,seed,world } from './harness';
import { reedPassenger } from '../src/world/atlas/Reedlight';
import { moveOnFoot } from '../src/sim/VehicleContact';

test('Reedlight matches names in either order and resets the passenger manifest',()=>{
  seed(12);
  const w=world('reedlight');
  for(const side of [-1,1]){
    let y=1.54;
    for(let i=0;i<100;i++){
      const next=w.col.groundTop(side*(2+i*.59),6,y);
      expect(Math.abs(next-y)).toBeLessThan(.16);
      y=next;
    }
    expect(y).toBeCloseTo(1.54,2);
    y=0;
    for(let j=8;j>=0;j--){
      y=w.col.groundTop(17.5*side,78.03+j*.55,y);
      expect(y).toBeCloseTo(1.54-(j+1)*.22,3);
    }
    expect(w.col.groundTop(17.5*side,76.43,y)).toBeCloseTo(1.54,2);
  }
  for(const route of [[1,3],[3,1],[]]){
    const m=match(w,{mode:'survival',layer:'standard'}),p=m.player;
    try{
      p.state='alive';
      if(!route.length){
        p.pos.set(-60,1.54,6);
        for(let i=0;i<480;i++){
          moveOnFoot(m,.25,0,1.76);
          p.pos.y=m.groundAt(p.pos.x,p.pos.z,p.pos.y);
        }
        expect(p.pos.x).toBeGreaterThan(59.5);
      }
      const visit=(index:number)=>{
        const {x,z}=w.def.objectives[index];
        p.pos.set(x,w.terrain.heightAt(x,z),z);
        m.mode.tick(m,.05);
      };
      m.time=45;
      for(const i of route){visit(i);visit(i);}
      visit(0);
      expect(m.mode.verdict(m)).toBeNull();
      m.time=90;visit(0);
      if(route.length){
        expect(m.mode.verdict(m)?.winner).toBe(p.team);
        expect(m.mode.summary!(m)).toContain('Two names');
        expect(m.mode.status(m,0)).toContain('2/3');
      }else{
        expect(m.mode.verdict(m)).toBeNull();
        m.time=m.duration;
        expect(m.mode.verdict(m)?.winner).toBe(1-p.team);
      }
    }finally{cleanup(w,m);}
  }
},60000);

test('the last traveller must reach the ferry and wait for a boarding window',()=>{
  const w=world('reedlight'),m=match(w,{mode:'survival',layer:'standard'}),p=m.player;
  try{
    p.state='alive';m.time=1;p.pos.set(65,1.54,7);m.mode.tick(m,.05);
    p.pos.set(0,1.54,70);
    for(const i of [0,1]){
      let y=1.54;
      for(let t=0;t<=43;t+=.05){
        const a=reedPassenger(t,i);
        y=w.col.groundTop(a.x,a.z,y);
        expect(Math.abs(y-a.y)).toBeLessThan(.15);
      }
      expect(reedPassenger(43,i).arrived).toBe(true);
    }
    m.time=15;m.mode.tick(m,.05);
    expect(m.mode.status(m,0)).toContain('2 en route');
    expect(m.mode.verdict(m)).toBeNull();
    m.time=50;m.mode.tick(m,.05);
    expect(m.mode.status(m,0)).not.toContain('en route');
    expect(m.mode.verdict(m)).toBeNull();
    m.time=90;m.mode.tick(m,.05);
    expect(m.mode.verdict(m)?.winner).toBe(p.team);
  }finally{cleanup(w,m);}
},60000);
