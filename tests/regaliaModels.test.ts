import { describe, expect, it } from 'vitest';
import { Color, type BufferGeometry } from 'three/webgpu';
import { DEFAULT_LOOK } from '../src/core/Career';
import { dress, fullSet, REGALIA, sets } from '../src/core/Regalia';
import { characterKit, CLASS_CHARACTER } from '../src/render/creatures/Species';

function hasDye(mesh: BufferGeometry, hex: number) {
  const { r, g, b } = new Color(hex);
  const colors = mesh.attributes.color.array;
  for (let i = 0; i < colors.length; i += 3) {
    if (Math.abs(colors[i]-r) + Math.abs(colors[i+1]-g) + Math.abs(colors[i+2]-b) < 1e-6) return true;
  }
  return false;
}

function validMesh(mesh: BufferGeometry) {
  const bounds = mesh.boundingSphere;
  const { position, normal, color, finish } = mesh.attributes;
  return !!bounds && bounds.radius > 0 && Number.isFinite(bounds.radius) &&
    bounds.center.toArray().every(Number.isFinite) &&
    [position, normal, color, finish].every(attr =>
      attr.count === position.count && attr.array.every(Number.isFinite));
}

describe('Regalia on the playable character rigs', () => {
  for (const lod of [0, 1] as const) {
    it.each(Object.values(CLASS_CHARACTER))(`builds distinct, reusable outfits for %s at LOD ${lod}`, species => {
      const build = (look = DEFAULT_LOOK) => characterKit(species, lod, 'nwc', false, look);
      const base = build();
      const variants = sets.map(id => {
        const look = dress(DEFAULT_LOOK, fullSet(id));
        const kit = build(look);
        const [cloth, lining, trim, gem] = REGALIA[id].dyes;
        const meshes = [kit.head, kit.torso, kit.foreArm, kit.thigh, kit.shin, kit.boot, ...kit.cape];
        expect(meshes.every(validMesh), id).toBe(true);
        expect(hasDye(kit.head, gem), id).toBe(true);
        expect(hasDye(kit.torso, cloth), id).toBe(true);
        expect(hasDye(kit.foreArm, lining), id).toBe(true);
        expect(kit.cape.every(g => hasDye(g, lining) && hasDye(g, trim)), id).toBe(true);
        return { id, look, kit };
      });

      for (const [i, { id, look, kit }] of variants.entries()) {
        const again = build(look);
        for (const part of ['head', 'torso'] as const) {
          const shape = kit[part].attributes.position.array;
          expect(shape.length, id).toBeGreaterThan(base[part].attributes.position.array.length);
          for (const prev of variants.slice(0, i)) {
            const prior = prev.kit[part].attributes.position.array;
            expect(shape.length !== prior.length || shape.some((v, j) => v !== prior[j]), id).toBe(true);
          }
          expect(again[part]).toBe(kit[part]);
        }
        expect(again.cape[0]).toBe(kit.cape[0]);
      }
      const restored = build();
      expect(restored.head).toBe(base.head);
      expect(restored.torso).toBe(base.torso);
      expect(restored.cape[0]).toBe(base.cape[0]);
    });
  }
});
