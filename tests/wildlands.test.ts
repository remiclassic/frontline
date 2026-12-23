import { describe, expect, test } from 'vitest';
import { Match } from '../src/sim/Match';
import { defaultFrontier, frontierBattle, OPERATIONS, regionsFor, type FrontierMode } from '../src/sim/FrontierRules';
import { MAPS } from '../src/world/maps';
import { validateMap } from '../src/world/Validate';
import { seed, world } from './harness';

function expedition(map:string,mode:FrontierMode) {
  const order={...defaultFrontier,map,mode,minutes:5};
  const w=world(map);
  seed(526);
  return new Match(w.terrain,w.col,w.nav,{
    playerClass:'rifleman',playerTeam:0,training:false,
    battle:{...frontierBattle(order),seed:526},frontier:order,
  },w.builder.vehicleSpawns,w.builder.dyn);
}

describe('Wild Frontiers · regional expeditions',()=>{
  test.each(['hollowlands','dreadmarsh','emberfall'])('%s has no placement warnings',map=>{
    const w=world(map);
    expect(validateMap(w.def,w.terrain,w.nav).warnings).toEqual([]);
  });

  test('the expedition book offers complete, distinct regions and preserves legacy options',()=>{
    const places=new Set<string>();
    for(const mode of Object.keys(OPERATIONS) as FrontierMode[]){
      const maps=regionsFor(mode);
      expect(new Set(maps).size).toBe(maps.length);
      expect(maps).toContain(mode==='leviathan'?'coast':mode==='siege'||mode==='hold'?'oakheart':'valley');
      for(const map of maps){
        expect(MAPS[map]?.name,map).toBeTruthy();
        if(mode==='leviathan')expect(MAPS[map].terrain.coast).toBeDefined();
        if(mode==='siege')expect(MAPS[map].props.some(p=>p.k==='gatehouse')).toBe(true);
        places.add(map);
      }
    }
    for(const map of ['ironwood','shattered','twinfang','frostbite','kingsfall','ashwick','blackhammer','hollowlands','dreadmarsh','emberfall']){
      expect(places.has(map),map).toBe(true);
    }
  });

  test.each(regionsFor('leviathan'))('Tidebreaker enters deep water on %s and the shore caches are walkable',map=>{
    const m=expedition(map,'leviathan');
    try{
      const f=m.frontier!;
      f.update(.05);
      const beast=f.wild.beasts.find(b=>b.id==='tidebreaker')!;
      expect(beast).toBeDefined();
      expect(m.terrain.heightAt(beast.pos.x,beast.pos.z)).toBeLessThan(-.5);
      const pearls=f.sites.filter(q=>q.good==='pearl'&&q.pos.z>165);
      expect(pearls.length).toBeGreaterThanOrEqual(6);
      for(const q of [...f.sites,...f.exits]){
        expect(q.pos.y).toBeGreaterThan(0);
        expect(m.nav.isBlocked(q.pos.x,q.pos.z)).toBe(false);
      }
    }finally{m.disposeBattleObjects();}
  });

  test.each([
    ['hollowlands','resource','relic'],
    ['dreadmarsh','night','pearl'],
    ['emberfall','crystal','amber'],
  ] as const)('%s opens a single new haul for each approach during migration',(map,mode,good)=>{
    const m=expedition(map,mode);
    try{
      const f=m.frontier!,before=f.sites.length;
      expect(m.deployPlayer('hq')).toBe(true);
      m.time=m.duration*.45;
      f.update(.05);
      f.update(.05);
      expect(f.phase).toBe(2);
      const haul=f.sites.slice(before).filter(q=>q.good===good);
      expect(haul).toHaveLength(2);
      expect(haul[0].pos.x*haul[1].pos.x).toBeLessThan(0);
      for(const q of haul){
        expect(q.pos.y).toBeGreaterThan(0);
        expect(m.nav.isBlocked(q.pos.x,q.pos.z)).toBe(false);
      }
      if(map==='emberfall'){
        const walls=m.dyn.sections.filter(s=>s.kind==='rampart');
        expect(walls.length).toBe(6);
        expect(walls.every(s=>s.stage===3)).toBe(true);
        expect(m.smokes.some(s=>s.closure)).toBe(true);
        expect(m.battle.weather).toBe('rain'); // Dust on this map
      }else if(map==='dreadmarsh'){
        expect(m.battle.weather).toBe('clear');
        expect(f.wild.beasts.some(b=>b.id==='tidebreaker')).toBe(true);
      }else{
        const titan=f.wild.beasts.find(b=>b.id==='stonemaw')!;
        expect(Math.hypot(titan.pos.x,titan.pos.z)).toBeLessThan(76);
      }
    }finally{m.disposeBattleObjects();}
  });
});
