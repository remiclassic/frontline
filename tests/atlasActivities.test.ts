import {expect,it} from 'vitest';
import {cleanup,match,run,sane,seed,world} from './harness';
import {ATLAS_MAP_IDS,MAPS} from '../src/world/maps';
import {mapSize,updateTide,WATER_Y} from '../src/world/Layout';
import {fieldBattle,selectField} from '../src/core/Battlefields';
import {DEFAULT_BATTLE} from '../src/config';

it('selects every atlas field with its authored size and featured mode',()=>{
  expect(new Set([...ATLAS_MAP_IDS,'amber']).size).toBe(22);
  for(const id of ATLAS_MAP_IDS){
    const b={...DEFAULT_BATTLE,map:'valley'};
    selectField(b,id,MAPS[id]);
    expect(b.mode,id).toBe(MAPS[id].modes[0]);
    expect(mapSize(MAPS[id]),id).toBe(MAPS[id].size);
  }
});

// Exercise the actual mode rules, using scripted waypoint visits to isolate
// the scoring and retry logic from walking speed, bot interference and aim.
for(const id of ['ledger','sounding','glacier','cairns','reedlight','whirlpool','farlantern','meridian','silt','longnight']){
  it(id+' uses its own objectives and resets on replay',()=>{
    seed(44);
    const w=world(id), battle=fieldBattle(id);
    const m=match(w,{...battle}), p=m.player;
    m.spawn(p,'hq');
    const hold=(seconds:number)=>{
      for(let i=0;i<seconds*20;i++){m.time+=.05;m.mode.tick(m,.05);}
    };
    const visit=(index:number,seconds=3.2)=>{
      const {x,z}=m.objectives[index].def;
      p.pos.set(x,w.terrain.heightAt(x,z),z);
      hold(seconds);
    };
    switch(id){
      case 'silt':{
        const gate=()=>w.col.all.find(c=>c.x===16&&c.z===-16&&c.y1-c.y0>5);
        expect(gate()).toBeDefined();
        m.objectives[2].owner=0;
        w.builder.irrigate!(10,m);
        expect(gate()).toBeUndefined();
        break;
      }
      case 'longnight':
        for(const x of [-24,24]){
          expect(w.nav.walkingRoute(x,0,0,0).length).toBeGreaterThan(0);
        }
        const lit=w.builder.scenery.getObjectByName('Station mains')!;
        hold(80);
        w.builder.atlasMotion!(m.time,m);
        expect(lit.visible).toBe(false);
        expect(m.mode.status(m,0)).toContain('POWER OUT');
        p.pos.set(38,6,-5);hold(1);p.pos.set(0,6,-6);hold(1);
        expect(m.mode.status(m,0)).toContain('Heat');
        w.builder.atlasMotion!(m.time,m);
        expect(lit.visible).toBe(true);
        break;
      case 'meridian':
        m.time=44.95;run(m,.05);
        expect(m.objectives[0].def.x).toBeCloseTo(21,2);
        expect(MAPS.meridian.objectives[2].x).toBe(0);
        break;
      case 'ledger':
        m.time=100;updateTide(m.time);
        expect(WATER_Y).toBeGreaterThan(3);
        visit(1);expect(m.objectives[1].owner).toBe(-1);
        m.time=150;updateTide(m.time);
        visit(1);visit(2);
        w.builder.atlasMotion!(m.time,m);
        expect(w.builder.scenery.getObjectByName('Archive seal')!.visible).toBe(false);
        p.pos.set(37,1,-4);hold(1);
        expect(m.objectives[3].owner).toBe(-1);
        p.pos.set(37,1,4);hold(1);
        expect(m.objectives[3].owner).toBe(0);
        visit(0);
        break;
      case 'glacier': for(const i of [0,1,2,3,4,0])visit(i);break;
      case 'sounding':
        for(const i of [0,1,2,3,4,3,2,1,0]){
          visit(i);expect(m.infantryFloor(p)).toBeLessThan(p.pos.y+1);
        }
        break;
      case 'cairns':
        for(const i of [0,1,2])visit(i);
        for(let j=1;j<=16;j++){p.pos.set(20-20*j/16,8,-88+63*j/16);hold(1);}
        hold(4);break;
      case 'reedlight':
        m.time=30;visit(1);visit(0);expect(m.mode.verdict(m)).toBeNull();
        m.time=90;visit(0);break;
      case 'whirlpool':case 'farlantern':{
        const boat=m.vehicles.find(v=>v.type==='boat'&&v.team===0);
        expect(boat).toBeDefined();
        expect(m.enterVehicle(p,boat!)).toBe(true);
        const rescue=id==='farlantern';
        for(let i=0;i<4;i++){
          const {x,z}=m.objectives[i+(rescue?1:0)].def;
          boat!.pos.set(x,0,z);hold(2.2);
          if(rescue||i===3){boat!.pos.set(rescue?-35:-370,0,rescue?35:-23);hold(.2);}
        }
        break;
      }
    }
    if(!['silt','longnight','meridian'].includes(id))expect(m.mode.verdict(m)?.winner).toBe(0);
    expect(sane(m)).toBe('');
    cleanup(w,m);
    const again=match(w,{...battle});
    w.builder.irrigate?.(0,again);
    expect(m.mode.verdict(again)).toBeNull();
    expect(WATER_Y).toBe(0);
    if(id==='sounding'){
      again.spawn(again.player,'hq');
      again.player.pos.set(300,-126,0);
      for(let i=0;i<220;i++)again.mode.tick(again,.05);
      expect(again.mode.verdict(again)?.winner).toBe(1);
    }
    cleanup(w,again);
  },90000);
}
