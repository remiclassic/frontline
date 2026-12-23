import { test, expect } from 'vitest';
import { cleanup, match, seed, world } from './harness';
import { cinderRules } from '../src/world/atlas/Cinder';

test('Cinder freight crosses the canyon, waits for the tunnel wheel and reaches the receiving station',()=>{
  seed(44);
  const w=world('cinder');
  for(const x of [-54,54]){
    let y=w.terrain.heightAt(x,9);
    for(let i=0;i<36;i++)y=w.col.groundTop(x,9+i*.6,y);
    expect(w.col.groundTop(x,31,y)).toBeCloseTo(34.15,2);
    expect(y-w.terrain.heightAt(x,33)).toBeGreaterThan(27);
  }
  for(const attempt of [0,1]){
    const m=match(w,{mode:'convoy',layer:'standard'});
    try{
      expect(m.mode).toBe(cinderRules);
      const c=m.convoy!,t=c.truck!,p=m.player;
      expect(c.total).toBeGreaterThan(920);
      expect(m.mode.status(m,0)).not.toContain('wheel');
      p.state='alive';
      for(const f of m.teams[1])f.state='dead';
      for(let i=0;i<1400&&Math.abs(t.pos.x-180)>13;i++){
        p.pos.copy(t.pos);
        m.mode.tick(m,.2);
      }
      const at=c.dist;
      p.pos.copy(t.pos);
      for(let i=0;i<12+attempt;i++)m.mode.tick(m,.2);
      expect(c.dist).toBe(at);
      expect(m.mode.status(m,0)).toContain('wheel');
      const wheel=m.mode.focus!(m,0)!;
      p.pos.set(wheel.x,w.terrain.heightAt(wheel.x,wheel.z),wheel.z);
      for(let i=0;i<14;i++)m.mode.tick(m,.2);
      expect(c.dist).toBeGreaterThan(at);
      for(let i=0;i<600&&c.dist<c.total;i++){
        p.pos.copy(t.pos);
        m.mode.tick(m,.2);
      }
      expect(m.mode.verdict(m)?.winner).toBe(0);
    }finally{cleanup(w,m);}
  }
},60000);
