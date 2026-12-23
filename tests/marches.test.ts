import { describe, expect, it } from 'vitest';
import { validateMap } from '../src/world/Validate';
import { BRIDGE, FORD } from '../src/world/Layout';
import { polyDist } from '../src/core/math';
import { MAPS } from '../src/world/maps';
import { signalHouses } from '../src/world/maps/marches';
import { fieldBattle } from '../src/core/Battlefields';
import { cleanup, match, pathLength, run, sane, seed, world } from './harness';

describe.each(['briarwood','greywatch','mourning'])('%s', id => {
  const map=MAPS[id];
  const field = () => world(id);
  it('provides complete walking routes from either headquarters and clear trench floors', () => {
    const w = field(), report = validateMap(map, w.terrain, w.nav);
    expect(report.errors).toEqual([]);
    expect.soft(report.warnings).toEqual([]);
    for (const site of map.objectives) for (const hq of map.hq) {
      const path = w.nav.walkingRoute(hq.x, hq.z, site.x, site.z);
      expect(path.length, site.id).toBeGreaterThan(0);
      const [x, z] = path.slice(-2);
      expect(Math.hypot(x-site.x,z-site.z), site.id).toBeLessThan(site.r);
      expect(pathLength(path,hq.x,hq.z),site.id).toBeLessThan(2*Math.hypot(site.x-hq.x,site.z-hq.z));
    }
    for (const p of map.props.filter(p => ['house','ruin','bastion','bunker','tower'].includes(p.k))) {
      expect(polyDist(map.trenches,p.x,p.z), JSON.stringify(p)).toBeGreaterThan(Math.max(p.w ?? 8,p.d ?? 8)/2+3);
    }
  });

  it('plays its featured match', () => {
    seed(48);
    const w = field();
    const m = match(w, fieldBattle(id));
    try {
      if (map.id==='briarwood') expect(m.objectives.map(o=>o.def.id)).toEqual(['C']);
      else expect(m.objectives).toHaveLength(5);
      run(m, 20);
      expect(sane(m)).toBe('');
    } finally { cleanup(w,m); }
  });

  if (map.id==='briarwood') it('holds the railway high above the camp and supports it on four huts', () => {
    const w=field();
    for (const z of signalHouses) {
      expect(map.props.some(p=>p.k==='house' && p.z===z && p.x===0)).toBe(true);
      expect(w.terrain.heightAt(0,z)).toBeLessThan(w.terrain.heightAt(0,0)+13);
    }
  });

  if (map.id==='greywatch') it('makes the climb between the market and the final fort visible', () => {
    const w=field();
    const heights=map.objectives.map(o=>w.terrain.heightAt(o.x,o.z));
    expect(heights[4]-heights[0]).toBeGreaterThan(32);
    expect(heights[2]-heights[1]).toBeGreaterThan(12);
    expect(w.builder.dyn.sections.some(o=>o.kind==='rampart')).toBe(true);
  });

  if (map.id==='mourning') it('keeps the northern crossing usable if the bridge goes down', () => {
    const w=field();
    expect(BRIDGE.on).toBe(true);
    expect(FORD.z).toBeLessThan(BRIDGE.z-70);
    for(let x=-16;x<=16;x++) {
      expect(w.terrain.heightAt(x,FORD.z)).toBeGreaterThan(-.5);
      expect(w.nav.vehicleBlocked(x,FORD.z),String(x)).toBe(false);
    }
  });
});
