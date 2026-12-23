import { expect, test } from 'vitest';
import { FORD, MAP_HALF, roadDist } from '../src/world/Layout';
import { moveOnFoot } from '../src/sim/VehicleContact';
import { cleanup, match, pathLength, seed, world } from './harness';

test.each(['kingsfall','oakheart','sunstone','frostwatch'])('%s has no walkaround, then opens each breach independently', id => {
  const w = world(id);
  seed(31);
  const m = match(w, { mode: 'siege', layer: id==='kingsfall'?'signature':'standard', hazards:true });
  try {
    const decks = m.dyn.bridges;
    expect(decks).toHaveLength(3);
    expect(m.curtains.lines).toHaveLength(3);
    const cross=(x:number,z:number)=>{
      const p=m.player.pos;
      p.set(x-6,w.terrain.heightAt(x-6,z),z);
      for (let i=0;i<48;i++) {
        moveOnFoot(m,.25,0,1.76);
        p.y=m.groundAt(p.x,p.z,p.y);
      }
      // A bastion door can lead four metres into its guardroom.
      return p.x>x+4.5;
    };
    for (const [i, deck] of decks.entries()) {
      const here = m.objectives[i], next = m.objectives[i + 1].def;
      const {gate,walls}=m.curtains.lines[i];
      const weak=walls.find(b=>b.initial===2)!;
      expect(roadDist(weak.x,weak.z)).toBeLessThan(.1);
      expect(weak.col!.y1-w.terrain.heightAt(weak.x,weak.z)).toBeGreaterThan(3.5);
      expect(deck.down).toBe(false);
      expect(deck.x).toBeGreaterThan(here.def.x);
      expect(deck.x).toBeLessThan(next.x);
      const route=()=>w.nav.walkingRoute(here.def.x,here.def.z,next.x,next.z);
      expect(route(),next.name).toHaveLength(0);
      // Sweep the player's own collider over every seam and both map edges.
      for (let z=-MAP_HALF+1.5;z<=MAP_HALF-1.5;z+=.25)
        if (cross(gate.x,z)) throw Error('Walkaround at '+gate.x+', '+z);
      here.owner = 0;
      m.ev.emit('capture', { team: 0, obj: here, prev: 1 });
      expect(deck.down).toBe(false);
      expect(m.curtains.blocking(here.def.x,next.x)).toBe(gate);
      m.damageSection(weak);
      expect(cross(weak.x,weak.z)).toBe(true);
      expect(route(),next.name).not.toHaveLength(0);
      expect(pathLength(route(),here.def.x,here.def.z)).toBeLessThan(210);
      expect(m.curtains.blocking(here.def.x,next.x)).toBeUndefined();
      expect(deck.down).toBe(false);
    }
  } finally { cleanup(w, m); }
  const again=match(w,{mode:'siege'});
  try {
    for(const [i,{gate,walls}] of again.curtains.lines.entries()) {
      const a=again.objectives[i].def,b=again.objectives[i+1].def;
      expect(walls.find(b=>b.initial===2)?.stage).toBe(2);
      expect(w.nav.walkingRoute(a.x,a.z,b.x,b.z)).toHaveLength(0);
      again.damageSection(gate,3);
      expect(again.dyn.bridges[i].down).toBe(true);
      expect(w.nav.walkingRoute(a.x,a.z,b.x,b.z)).not.toHaveLength(0);
    }
  } finally {cleanup(w,again);}
},30000);

test('Ashwick keeps a shallow southern crossing when Mill Bridge collapses', () => {
  const w = world('ashwick');
  seed(32);
  const m = match(w, { mode: 'frontlines', layer: 'signature' });
  try {
    expect(m.chain.map(i => m.objectives[i].def.id)).toEqual(['A', 'C', 'E']);
    const span = m.dyn.sections.find(s => s.kind === 'span')!;
    m.damageSection(span, 3);
    m.update(0.05);
    expect(w.nav.isBlocked(span.x, span.z)).toBe(true);
    expect(FORD.z).toBeGreaterThan(span.z);
    for (let x = -10; x <= 10; x += 2) {
      expect(w.terrain.heightAt(x, FORD.z)).toBeGreaterThan(-0.6);
      expect(w.nav.isBlocked(x, FORD.z)).toBe(false);
    }
  } finally { cleanup(w, m); }
});

test.each(['ashwick', 'blackhammer'])('%s keeps both infantry starts screened and close to the action', id => {
  const w = world(id);
  seed(33);
  const m = match(w, { mode: 'tdm', layer: 'signature' });
  try {
    expect(m.vehicles).toHaveLength(0);
    const centre = w.def.objectives[w.def.koth];
    for (const h of w.def.hq) {
      const inward = -Math.sign(h.x), x = h.x + inward * 7;
      const height = w.terrain.heightAt(x, h.z) + 1.5;
      const hit = { t: 0, nx: 0, ny: 0, nz: 0, mat: 0 };
      for (const offset of [-4, 0, 4]) {
        expect(w.col.raycast(x, height, h.z + offset, inward, 0, 0, 30, hit)).toBe(true);
      }
      const route = w.nav.findPath(x, h.z, centre.x, centre.z);
      expect(w.nav.lastPartial).toBe(false);
      expect(pathLength(route, x, h.z)).toBeLessThan(155);
    }
  } finally { cleanup(w, m); }
});
