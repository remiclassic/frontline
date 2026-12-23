import { describe, it, expect } from 'vitest';
import { characterKit, characterMid, CLASS_CHARACTER } from '../src/render/creatures/Species';
import type { CharacterId } from '../src/render/creatures/Fox';
import type * as THREE from 'three/webgpu';

/**
 * The six signature characters (docs/ART_DIRECTION.md): every character builds, stays within the agreed triangle
 * ceilings (§16: the fox's measured 3,732 / 1,553 is the ceiling, the stag's antlers are the one recorded exception),
 * and the classes map to the characters of the master reference.
 */
const ROSTER: CharacterId[] = ['fox', 'badger', 'rabbit', 'otter', 'stag', 'owl', 'squirrel', 'beaver'];
const tris = (g: THREE.BufferGeometry) => g.getAttribute('position').count / 3;

function count(id: CharacterId, level: 0 | 1) {
  const k = characterKit(id, level);
  const parts = [k.torso, k.head, k.gun, k.upperArm, k.upperArm, k.foreArm, k.foreArm, k.thigh, k.thigh, k.shin, k.shin, k.boot, k.boot, ...k.ears, ...k.tail, ...k.cape];
  return parts.reduce((n, g) => n + tris(g), 0) + (level === 0 ? tris(k.lids) : 0);
}

describe('signature characters', () => {
  for (const id of ROSTER) {
    it(`${id} builds within budget at every level of detail`, () => {
      const l0 = count(id, 0), l1 = count(id, 1);
      const mid = characterMid(id);
      const l2 = tris(mid.torso) + tris(mid.leg) * 2 + tris(mid.arms);
      expect(l0).toBeGreaterThan(2500);
      expect(l0).toBeLessThanOrEqual(id === 'stag' ? 3850 : 3750);
      expect(l1).toBeLessThanOrEqual(id === 'stag' ? 1650 : 1560);
      expect(l1).toBeLessThan(l0 / 2);
      expect(l2).toBeLessThanOrEqual(id === 'stag' ? 360 : 300);
    });
  }

  it('builds each character in its own colours, not the fox crimson', () => {
    const fox = characterKit('fox', 0).cape[0], badger = characterKit('badger', 0).cape[0];
    expect(badger).not.toBe(fox);
    const c0 = Array.from((fox.getAttribute('color').array as Float32Array).slice(0, 3)), c1 = Array.from((badger.getAttribute('color').array as Float32Array).slice(0, 3));
    expect(c1).not.toEqual(c0);
  });

  it('maps classes to the master reference roles', () => {
    expect(CLASS_CHARACTER).toMatchObject({ leader: 'fox', rifleman: 'badger', medic: 'rabbit', engineer: 'otter', support: 'stag', marksman: 'owl', scout: 'squirrel', crewman: 'beaver' });
  });

  it('gives each species its own ears, cloak and tail', () => {
    expect(characterKit('owl', 0).ears).toHaveLength(0);
    expect(characterKit('owl', 0).capeRoll).toBe(0);
    expect(characterKit('stag', 0).tail).toHaveLength(1);
    expect(characterKit('otter', 0).tail).toHaveLength(3);
    // the squirrel's tail curls up behind the head, the beaver's paddle hangs and trails
    expect(characterKit('squirrel', 0).tailBias[0]).toBeLessThan(-1);
    expect(characterKit('beaver', 0).tail).toHaveLength(2);
  });
});
