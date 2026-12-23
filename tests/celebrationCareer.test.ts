import { describe, expect, it } from 'vitest';
import { Career } from '../src/core/Career';
import { signaturesFor } from '../src/core/Celebrations';
import { exportSaves, importSaves } from '../src/core/SaveData';
import { CLASS_CHARACTER, type CharacterId } from '../src/sim/CreatureMovement';

const key = 'frontline.career.v1';
const animals = Object.values(CLASS_CHARACTER);
const [fox, trot, crown] = signaturesFor('fox');
const [owl, peek] = signaturesFor('owl');

function memory(save?: unknown) {
  const db = new Map<string, string>();
  if (save) db.set(key, JSON.stringify(save));
  return {
    get length() { return db.size; },
    key: (i: number) => [...db.keys()][i] ?? null,
    getItem: (k: string) => db.get(k) ?? null,
    setItem: (k: string, v: string) => { db.set(k, v); },
    removeItem: (k: string) => { db.delete(k); },
  };
}

describe('Career celebrations', () => {
  it('gives each animal a free starter on new and old default careers', () => {
    for (const store of [memory(), memory({xp: 62}), memory({look: {celebration: 'cheer'}})]) {
      const c = new Career(store);
      expect(new Set(animals.map(id => c.celebrationFor(id))).size).toBe(animals.length);
      for (const animal of animals) {
        const [starter, second, third] = signaturesFor(animal);
        expect(c.celebrationFor(animal)).toBe(starter.id);
        expect(c.ownsCelebration(starter.id)).toBe(true);
        expect(c.buyCelebration(starter.id)).toBe(false);
        expect(c.ownsCelebration(second.id)).toBe(false);
        expect(c.equipCelebration(animal, third.id)).toBe(false);
      }
      expect(c.laurels).toBe(0);
    }
  });

  it('preserves legacy choices and supports both shared and individual universal poses', () => {
    const db = memory({achievements: {first: 500}, look: {celebration: 'salute'}});
    const c = new Career(db);
    expect(animals.every(id => c.celebrationFor(id) === 'salute')).toBe(true);
    expect(c.equipCelebration('fox', fox.id)).toBe(true);
    expect(c.equipCelebration('owl', 'cheer')).toBe(true);
    expect(c.equipCelebration('owl', 'bow')).toBe(false);
    expect(c.setLook('celebration', 'bow')).toBe(false);
    expect(c.setLook('cape', 'brook')).toBe(true);
    const restored = new Career(db);
    expect(restored.celebrationFor('fox')).toBe(fox.id);
    expect(restored.celebrationFor('owl')).toBe('cheer');
    expect(restored.celebrationFor('rabbit')).toBe('salute');
    expect(restored.setLook('celebration', 'wave')).toBe(true);
    expect(restored.data.celebrations.equipped).toEqual({});
    expect(animals.every(id => new Career(db).celebrationFor(id) === 'wave')).toBe(true);
    expect(restored.setLook('celebration', 'cheer')).toBe(true);
    expect(restored.data.celebrations.equipped).toEqual({});
    expect(restored.equipCelebration('owl', owl.id)).toBe(true);
    expect(new Career(db).celebrationFor('fox')).toBe('cheer');
    expect(new Career(db).celebrationFor('owl')).toBe(owl.id);
  });

  it('can collect every signature and switch poses at no further cost', () => {
    const db = memory({totals: {matches: 28}}), c = new Career(db);
    for (const animal of animals) {
      const moves = signaturesFor(animal);
      expect(moves.map(m => m.cost)).toEqual([0, 100, 250]);
      for (const move of moves.slice(1)) expect(c.buyCelebration(move.id)).toBe(true);
    }
    expect(c.laurels).toBe(0);
    const restored = new Career(db);
    for (const animal of animals) for (const move of signaturesFor(animal)) {
      expect(restored.ownsCelebration(move.id)).toBe(true);
      expect(restored.equipCelebration(animal, move.id)).toBe(true);
      expect(restored.celebrationFor(animal)).toBe(move.id);
    }
    expect(restored.setLook('celebration', 'wave')).toBe(true);
    expect(new Career(db).laurels).toBe(0);
    expect(new Career(db).data.celebrations.owned).toHaveLength(16);
  });

  it('unlocks without equipping, keeps choices separate and cannot double-spend armour funds', () => {
    const db = memory({totals: {matches: 8}}), c = new Career(db);
    expect(c.buyCelebration(crown.id)).toBe(true);
    expect(c.celebrationFor('fox')).toBe(fox.id);
    expect(c.buySet('dawn')).toBe(false);
    expect(c.buySet('wildwood')).toBe(true);
    expect(c.laurels).toBe(100);
    expect(c.buyCelebration(crown.id)).toBe(false);
    expect(c.buyCelebration(peek.id)).toBe(true);
    expect(c.buyCelebration(trot.id)).toBe(false);
    expect(c.equipCelebration('fox', crown.id)).toBe(true);
    expect(c.equipCelebration('owl', peek.id)).toBe(true);
    expect(c.equipCelebration('owl', crown.id)).toBe(false);
    expect(c.equipCelebration('fox', owl.id)).toBe(false);
    expect(c.equipCelebration('fox', trot.id)).toBe(false);
    expect(c.setLook('celebration', crown.id)).toBe(false);
    const other = memory();
    expect(importSaves(exportSaves(db), other).ok).toBe(true);
    const restored = new Career(other);
    expect(restored.laurels).toBe(0);
    expect(restored.celebrationFor('fox')).toBe(crown.id);
    expect(restored.celebrationFor('owl')).toBe(peek.id);
    expect(restored.data.regalia.owned).toEqual(['wildwood']);
    restored.reset();
    const reset = new Career(other);
    expect(reset.laurels).toBe(0);
    expect(reset.ownsCelebration(peek.id)).toBe(false);
    expect(reset.celebrationFor('fox')).toBe(fox.id);
  });

  it('rejects unknown IDs, stale writes, quota errors and stores that ignore a write', () => {
    const db = memory({totals: {matches: 8}}), c = new Career(db), stale = new Career(db);
    for (const id of ['__proto__', 'unknown', 'salute', 'wave']) expect(c.buyCelebration(id)).toBe(false);
    expect(c.equipCelebration('__proto__' as CharacterId, 'wave')).toBe(false);
    expect(c.buyCelebration(trot.id)).toBe(true);
    expect(stale.buyCelebration(peek.id)).toBe(false);
    expect(stale.ownsCelebration(peek.id)).toBe(false);
    db.setItem = () => { throw Error('quota'); };
    expect(c.equipCelebration('fox', trot.id)).toBe(false);
    expect(c.buyCelebration(peek.id)).toBe(false);
    db.setItem = () => {};
    expect(c.buyCelebration(crown.id)).toBe(false);
    expect(c.celebrationFor('fox')).toBe(fox.id);
    expect(c.laurels).toBe(700);
    expect(new Career(db).data.celebrations.owned).toEqual([trot.id]);
  });

  it('repairs malformed local unlocks after armour and rejects damaged backups atomically', () => {
    const db = memory({totals: {matches: 6}, regalia: {owned: ['wildwood'], equipped: {}},
      celebrations: {owned: [fox.id, trot.id, 'missing', trot.id, crown.id],
        equipped: {fox: trot.id, owl: trot.id, beaver: 'bow', stag: 'wave', unknown: 'wave'}}});
    const c = new Career(db);
    expect(c.laurels).toBe(50);
    expect(c.data.celebrations).toEqual({owned: [trot.id], equipped: {fox: trot.id, stag: 'wave'}});
    expect(c.celebrationFor('owl')).toBe(owl.id);
    const target = memory({xp: 45}), before = target.getItem(key);
    expect(importSaves(exportSaves(db), target).ok).toBe(false);
    for (const celebrations of [
      {owned: [trot.id, trot.id], equipped: {}},
      {owned: [crown.id], equipped: {}},
      {owned: [trot.id], equipped: {owl: trot.id}},
      {owned: [], equipped: {owl: 'bow'}},
      {owned: [], equipped: {fox: trot.id}},
      {owned: [], equipped: {unknown: 'wave'}},
      {owned: [fox.id], equipped: {}}, null,
    ]) {
      const invalid = memory({totals: {matches: 6}, regalia: {owned: ['wildwood'], equipped: {}}, celebrations});
      expect(importSaves(exportSaves(invalid), target).ok).toBe(false);
      expect(target.getItem(key)).toBe(before);
    }
  });
});
