import {expect,it} from 'vitest';
import {cleanup,match,seed,world} from './harness';

it('opens both garden crossings, commits one held irrigation choice and clears it on replay',()=>{
  seed(44);
  const w=world('silt'), update=w.builder.irrigate!;
  expect(w.terrain.heightAt(0,-84)-w.terrain.heightAt(0,0)).toBeGreaterThan(20);
  expect(w.terrain.heightAt(-8,6)).toBeCloseTo(w.terrain.heightAt(8,6));
  const west=w.builder.scenery.getObjectByName('Caravan cistern')!;
  const east=w.builder.scenery.getObjectByName('Seed nursery')!;
  for(const s of [-1,1]){
    const m=match(w,{mode:'conquest'});
    try{
      m.spawn(m.player,'hq');
      update(0,m);
      expect(west.visible||east.visible).toBe(false);
      const barriers=()=>w.col.all.filter(c=>Math.abs(c.x)===11.51&&c.z===8.14&&c.y1-c.y0>2);
      expect(barriers()).toHaveLength(2);
      expect(w.nav.isBlocked(16,-16)).toBe(true);
      m.objectives[2].owner=0;
      update(10,m);
      expect(w.nav.isBlocked(16,-16)).toBe(false);
      m.player.pos.set(s*8,8,6);
      update(.1,m); update(1,m);
      const meter=w.builder.scenery.getObjectByName((s<0?'West':'East')+' distributor progress')!;
      expect(meter.visible).toBe(true);
      expect(west.visible||east.visible).toBe(false);
      update(.6,m);
      m.player.pos.set(-s*8,8,6);
      update(.1,m); update(2,m);
      expect(west.visible).toBe(s<0);
      expect(east.visible).toBe(s>0);
      expect(barriers().map(c=>c.x)).toEqual([-s*11.51]);
    }finally{cleanup(w,m);}
  }
},60000);
