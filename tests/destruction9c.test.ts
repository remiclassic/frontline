import {expect,test} from 'vitest';
import {cleanup,match,seed,world} from './harness';
import {MAT_METAL,MAT_WOOD} from '../src/world/Colliders';
import {roomPoint} from '../src/world/Indoor';

test('workshop, barn and headquarters bays open independent rear connectors and restore on restart',()=>{
  seed(105);
  const w=world('valley',undefined,true);
  let m=match(w,{vehicles:false,destruction:true});
  const rooms=m.dyn.indoor.rooms;
  const workshop=rooms.find(r=>r.rear?.material===MAT_METAL)!;
  const barn=rooms.find(r=>r.w===10 && r.d===14)!;
  const hq=rooms.find(r=>r.w===9 && r.d===7)!;
  const count=w.col.all.length;
  for(let trial=0;trial<3;trial++){
    for(const r of [workshop,barn,hq]){
      const part=r.rear!,original=part.col!,mat=original.mat;
      const outside={...roomPoint(r,0,r.d/2+2),y:r.y};
      const route=()=>m.dyn.indoor.route(outside,r,r.y,m.time)?.rear;
      expect(route()).toBeUndefined();
      for(const level of [1,2,3]){
        m.damageSection(part,1);
        expect(part.stage).toBe(level);
        expect(w.col.all).not.toContain(original);
        if(level<3){
          expect(part.col?.mat).toBe(mat);
          expect(part.col!.y1).toBeLessThan(original.y1);
          expect(route()).toBeUndefined();
        }
      }
      expect(part.col).toBeNull();
      expect(route()).toBe(part);
      expect(m.col.resolveCircle({x:part.x,z:part.z},0.4,r.y,1.7)).toBe(false);
    }
    cleanup(w,m);m=match(w,{vehicles:false});
    expect(w.col.all).toHaveLength(count);
  }
  cleanup(w,m);
});

test('watchtower timber panels respect destruction settings without removing deck access',()=>{
  const w=world('valley',undefined,true);
  let m=match(w,{destruction:false});
  const panel=m.dyn.sections.find(p=>p.kind==='parapet')!;
  const access=m.dyn.ladders.length;
  expect(panel.col!.mat).toBe(MAT_WOOD);
  m.damageSection(panel,3);
  expect(panel.stage).toBe(0);
  cleanup(w,m);m=match(w,{destruction:true});
  const count=w.col.all.length;
  m.damageSection(panel,3);m.damageSection(panel,3);
  expect(panel.col).toBeNull();
  expect(w.col.all).toHaveLength(count-1);
  expect(m.dyn.ladders).toHaveLength(access);
  cleanup(w,m);m=match(w);
  expect(panel.col!.mat).toBe(MAT_WOOD);
  expect(w.col.all).toHaveLength(count);
  cleanup(w,m);
});

test('match disposal releases live wrecks and pedestals exactly once before the next match',()=>{
  const w=world('valley',undefined,true);
  const m=match(w,{mode:'crowns',events:false,vehicles:true});
  const truck=m.vehicles.find(v=>v.type==='truck')!;
  m.damageVehicle(truck,1e5,null);
  const wreck=m.dyn.wrecks.get(truck.id)!,posts=[...m.dyn.pedestals];
  expect(posts.length).toBeGreaterThan(0);
  expect(w.col.all).toContain(wreck.col);
  cleanup(w,m);
  expect(w.col.all).not.toContain(wreck.col);
  for(const post of posts)expect(w.col.all).not.toContain(post);
  expect(m.nav.dynamicCount()).toBe(0);
  expect(m.dyn.wrecks.size+m.dyn.pedestals.size).toBe(0);
  const n=w.col.count;
  cleanup(w,m);
  expect(w.col.count).toBe(n);
  expect(n).toBe(w.col.all.length);
});
