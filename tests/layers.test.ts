import { describe, it, expect } from 'vitest';
import { world, match, seed, cleanup, run } from './harness';
import { MAPS } from '../src/world/maps';
import { standardLayers, layersFor, pickLayer, cleanLayer, layerSpawns } from '../src/world/Layers';
import { BATTLEGROUPS, BATTLEGROUP_IDS, battlegroupSpawns, forceValue, bgOf } from '../src/sim/Battlegroups';
import { normalizeMap } from '../src/world/MapStore';
import { SQUAD_TEMPLATES } from '../src/config';

describe('map layers', () => {
  it('every built-in map has at least six layers, giving 30 or more layouts', () => {
    let total = 0;
    for (const m of Object.values(MAPS)) {
      const ls = standardLayers(m);
      expect(ls.length).toBeGreaterThanOrEqual(6);
      expect(new Set(ls.map((l) => l.id)).size).toBe(ls.length);
      for (const l of ls) { expect(cleanLayer(l, m.objectives.length)).toEqual(JSON.parse(JSON.stringify(l))); if (l.owners) expect(l.owners.length).toBe(l.objectives!.length); }
      total += ls.length;
    }
    expect(total).toBeGreaterThanOrEqual(30);
  });

  it('the standard layer and settings saved before layers existed play exactly as before', () => {
    const w = world('valley');
    const go = (extra: object) => { seed(42); const m = match(w, extra); run(m, 30); const r = [m.tickets.join(), m.objectives.map((o) => o.owner).join(), m.vehicles.map((v) => v.type).join(), m.soldiers.map((s) => s.cls).join()].join('|'); cleanup(w, m); return r; };
    expect(go({ layer: 'standard', battlegroups: ['combined', 'combined'] })).toBe(go({ layer: undefined, battlegroups: undefined }));
  });

  it('a layer picks the objectives, starting owners, order, tickets and vehicles', () => {
    seed(3); const w = world('valley'), def = MAPS.valley;
    const armour = standardLayers(def).find((l) => l.id === 'armour')!;
    const m = match(w, { layer: 'armour', mode: 'aas' });
    expect(m.layer!.id).toBe('armour');
    expect(m.objectives.map((o) => o.defIdx)).toEqual(armour.objectives);
    expect(m.objectives.map((o) => o.owner)).toEqual(armour.owners);
    expect(m.chain).toEqual(armour.order!.map((d) => m.objectives.find((o) => o.defIdx === d)!.idx));
    expect(m.tickets[0]).toBe(Math.round(m.ticketsStart));
    cleanup(w, m);
    const c = match(w, { layer: 'centre' });
    expect(c.objectives.length).toBe(3); expect(c.objectives.every((o) => o.owner === -1));
    expect(c.vehicles.some((v) => v.type === 'tank' || v.type === 'apc')).toBe(false);
    cleanup(w, c);
    expect(layerSpawns([{ type: 'tank' }, { type: 'rover' }], { id: 'x', name: '', desc: '', vehicles: 'none' })).toEqual([]);
  });

  it('random picks only layers that suit the mode; unknown ids fall back to Standard', () => {
    const def = MAPS.dust;
    for (let i = 0; i < 40; i++) { const l = pickLayer(def, 'random', 'invasion', () => i / 40); expect(!l.modes || l.modes.includes('invasion')).toBe(true); }
    expect(pickLayer(def, 'no-such-layer', 'conquest').id).toBe('standard');
  });

  it('custom layers are cleaned when a map is loaded or imported and override standard ones with the same id', () => {
    const raw = JSON.parse(JSON.stringify(MAPS.frost));
    raw.layers = [{ id: 'Dawn', name: '<b>Early</b>', desc: 'x', objectives: [0, 1, 99, -1], owners: [1, 7], tickets: 50, vehicles: 'lots', modes: ['conquest', 'hack'], battlegroups: ['armored', 'nope'], script: 'alert(1)' }, { name: 'no id' }];
    const def = normalizeMap(raw)!;
    expect(def.layers!.length).toBe(1);
    const l = def.layers![0];
    expect(l).toEqual({ id: 'dawn', name: 'bEarly/b', desc: 'x', objectives: [0, 1], owners: [1, -1], tickets: 3, modes: ['conquest'] });
    expect(layersFor(def).filter((q) => q.id === 'dawn')).toEqual([l]);
  });
});

describe('battlegroups', () => {
  it('each battlegroup sets squad roles, vehicles, cargo and tickets', () => {
    seed(5); const w = world('valley');
    const m = match(w, { teamSize: 12, battlegroups: ['armored', 'light'] });
    const vals = [forceValue(m.vehicles.map((v) => ({ team: v.home.team, type: v.type })), 0), forceValue(m.vehicles.map((v) => ({ team: v.home.team, type: v.type })), 1)];
    expect(m.vehicles.filter((v) => v.home.team === 0 && v.type === 'tank').length).toBeGreaterThan(1);
    expect(m.vehicles.some((v) => v.home.team === 1 && (v.type === 'tank' || v.type === 'apc'))).toBe(false);
    expect(vals[0]).toBeGreaterThan(vals[1]);
    expect(m.tickets[1]).toBeGreaterThan(m.tickets[0]); // light infantry gets more reinforcements
    expect(m.teams[0].filter((s) => s.cls === 'crewman').length).toBeGreaterThan(m.teams[1].filter((s) => s.cls === 'crewman').length);
    cleanup(w, m);
    const g = match(w, { battlegroups: ['logistics', 'combined'] });
    const t0 = g.vehicles.find((v) => v.type === 'truck' && v.home.team === 0)!, t1 = g.vehicles.find((v) => v.type === 'truck' && v.home.team === 1)!;
    expect(t0.cargo).toBe(t1.cargo * 1.5);
    cleanup(w, g);
  });

  it('combined arms is the original force, every battlegroup has full templates, and swaps keep aircraft and boats', () => {
    expect(BATTLEGROUPS.combined.templates).toBe(SQUAD_TEMPLATES);
    for (const id of BATTLEGROUP_IDS) { const b = BATTLEGROUPS[id]; expect(b.templates.length).toBe(3); for (const t of b.templates) { expect(t.length).toBeGreaterThanOrEqual(6); expect(t[0]).toBe('leader'); } }
    const bays = ['rover', 'apc', 'truck', 'atv', 'medic', 'tank', 'heli', 'boat'].map((type) => ({ team: 0, type }));
    for (const id of BATTLEGROUP_IDS) { const out = battlegroupSpawns(bays, [BATTLEGROUPS[id], BATTLEGROUPS.combined]); expect(out.filter((s) => s.type === 'heli' || s.type === 'boat').length).toBe(2); }
    expect(bgOf('nonsense').id).toBe('combined');
  });

  it('balance: tickets make up for weaker vehicles, within limits', () => {
    const bays = MAPS.valley.vehicles.map((type) => ({ team: 0, type }));
    const score = (id: keyof typeof BATTLEGROUPS) => forceValue(battlegroupSpawns(bays, [BATTLEGROUPS[id], BATTLEGROUPS[id]]), 0);
    const ids = BATTLEGROUP_IDS;
    // the weaker a force's vehicles, the more tickets it gets
    for (const a of ids) for (const b of ids) if (score(a) < score(b) - 4) expect(BATTLEGROUPS[a].tickets).toBeGreaterThanOrEqual(BATTLEGROUPS[b].tickets);
    for (const id of ids) { expect(BATTLEGROUPS[id].tickets).toBeGreaterThanOrEqual(0.8); expect(BATTLEGROUPS[id].tickets).toBeLessThanOrEqual(1.25); }
  });
});
