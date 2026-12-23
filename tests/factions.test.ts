import { describe, it, expect, afterAll } from 'vitest';
import { FACTIONS, FACTION_IDS, DEFAULT_FACTIONS, factionPair, insigniaSvg } from '../src/sim/Factions';
import { TEAMS, setFactions, DEFAULT_BATTLE } from '../src/config';
import { world, match, run, seed, cleanup, sane } from './harness';
import { SoldierRig } from '../src/render/SoldierRig';
import { BATTLEGROUPS, BATTLEGROUP_IDS, bgFor, battlegroupsFor, signatureOf } from '../src/sim/Battlegroups';

afterAll(() => setFactions(DEFAULT_FACTIONS));

describe('factions', () => {
  it('six fictional factions, each with its own look and voice', () => {
    expect(FACTION_IDS.length).toBe(6);
    const uniq = (k: (f: typeof FACTIONS[keyof typeof FACTIONS]) => unknown) => new Set(FACTION_IDS.map((id) => JSON.stringify(k(FACTIONS[id])))).size;
    expect(uniq((f) => f.name)).toBe(6);
    expect(uniq((f) => f.short)).toBe(6);
    expect(uniq((f) => f.css)).toBe(6);
    expect(uniq((f) => f.helmet)).toBe(6);
    expect(uniq((f) => f.torso)).toBe(6);
    expect(uniq((f) => f.insignia)).toBe(6);
    expect(uniq((f) => [f.uniform, f.gear])).toBe(6);
    expect(uniq((f) => f.radio)).toBe(6);
    for (const id of FACTION_IDS) {
      const f = FACTIONS[id];
      expect(f.description.length).toBeGreaterThan(60);
      expect(insigniaSvg(f)).toMatch(/^<svg/);
    }
  });

  it('the original two keep their exact colours', () => {
    expect(FACTIONS.nwc).toMatchObject({ name: 'Northwind Coalition', uniform: 0x5b6b4a, gear: 0x39422f, accent: 0x3f7fc4, vehicle: 0x5f6e4e });
    expect(FACTIONS.mdp).toMatchObject({ name: 'Meridian Pact', uniform: 0xa08a5e, gear: 0x5b4a33, accent: 0xc4562f, vehicle: 0xa3916a });
    expect(DEFAULT_BATTLE.factions).toEqual(['nwc', 'mdp']);
  });

  it('pairs are cleaned up: unknown ids fall back, a side never mirrors the other', () => {
    expect(factionPair(undefined)).toEqual(['nwc', 'mdp']);
    expect(factionPair(['bogus', 'nope'])).toEqual(['nwc', 'mdp']);
    expect(factionPair(['karst', 'aurora'])).toEqual(['karst', 'aurora']);
    const [a, b] = factionPair(['mdp', 'mdp']);
    expect(a).toBe('mdp'); expect(b).not.toBe('mdp');
    const [c, d] = factionPair(['nwc', 'nwc']);
    expect(c).toBe('nwc'); expect(d).toBe('mdp');
  });

  it('a battle sets both sides, keeping team ids', () => {
    const w = world('valley');
    const m = match(w, { factions: ['tidewater', 'ironwood'], teamSize: 4, minutes: 1 });
    expect(TEAMS[0]).toMatchObject({ id: 0, faction: 'tidewater', name: 'Tidewater League' });
    expect(TEAMS[1]).toMatchObject({ id: 1, faction: 'ironwood' });
    cleanup(w, m);
    const m2 = match(w, { teamSize: 4, minutes: 1 });
    expect(TEAMS.map((t) => t.faction)).toEqual(['nwc', 'mdp']);
    cleanup(w, m2);
  });

  it('factions are presentation only: the same seed plays out identically whoever fights', () => {
    const w = world('valley');
    const play = (f: [string, string]) => {
      seed(77);
      const m = match(w, { factions: f, teamSize: 6, minutes: 3 });
      run(m, 45);
      const out = { tickets: [...m.tickets], pos: m.soldiers.map((s) => [Math.round(s.pos.x * 100), Math.round(s.pos.z * 100), s.hp]), owners: m.objectives.map((o) => o.owner) };
      cleanup(w, m);
      return out;
    };
    const base = play(['nwc', 'mdp']);
    expect(play(['aurora', 'karst'])).toEqual(base);
    expect(play(['ironwood', 'tidewater'])).toEqual(base);
  });

  it('every pairing runs, and every faction dresses every class', () => {
    const w = world('valley');
    for (const a of FACTION_IDS) for (const b of FACTION_IDS) {
      if (a === b) continue;
      seed(FACTION_IDS.indexOf(a) * 7 + FACTION_IDS.indexOf(b));
      const m = match(w, { factions: [a, b], teamSize: 4, minutes: 1 });
      run(m, 4);
      expect(sane(m)).toBe('');
      if (b === FACTION_IDS.find((x) => x !== a)) {
        // both close-range models build for each side's soldiers, whatever their class
        for (const s of m.soldiers) expect(() => new SoldierRig(s, null)).not.toThrow();
      }
      cleanup(w, m);
    }
  });

  it('each faction has one signature battlegroup; other factions field its general counterpart', () => {
    const general = BATTLEGROUP_IDS.filter((id) => !BATTLEGROUPS[id].faction);
    expect(general.length).toBe(7);
    for (const f of FACTION_IDS) {
      const sig = signatureOf(f)!;
      expect(sig).toBeTruthy();
      expect(BATTLEGROUP_IDS.filter((id) => BATTLEGROUPS[id].faction === f).length).toBe(1);
      expect(BATTLEGROUPS[sig.base!].faction).toBeUndefined();
      expect(sig.doctrine?.length).toBeGreaterThan(10);
      expect(battlegroupsFor(f)).toEqual([...general, sig.id]);
      expect(bgFor(sig.id, f).id).toBe(sig.id);
      for (const other of FACTION_IDS) if (other !== f) expect(bgFor(sig.id, other).id).toBe(sig.base);
    }
    expect(bgFor('nonsense', 'nwc').id).toBe('combined');
  });

  it('a signature battlegroup only takes the field with its own faction', () => {
    const w = world('valley');
    const m = match(w, { factions: ['mdp', 'ironwood'], battlegroups: ['strike', 'strike'], teamSize: 6, minutes: 1 });
    expect(m.bgs.map((b) => b.id)).toEqual(['strike', 'mechanized']);
    // the strike column swaps transports for carriers; the rangers field no armour at all
    cleanup(w, m);
    const m2 = match(w, { factions: ['mdp', 'ironwood'], battlegroups: ['strike', 'rangers'], teamSize: 6, minutes: 1 });
    expect(m2.vehicles.filter((v) => v.home.team === 1 && (v.type === 'tank' || v.type === 'apc')).length).toBe(0);
    expect(m2.vehicles.filter((v) => v.home.team === 0 && v.type === 'apc').length).toBeGreaterThan(0);
    seed(5); run(m2, 20); expect(sane(m2)).toBe('');
    cleanup(w, m2);
  });
});
