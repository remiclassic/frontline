import { expect, test } from 'vitest';
import { Group, Mesh } from 'three/webgpu';
import { GeoAcc } from '../src/world/Geo';
import { fieldWonders } from '../src/world/Wonders';
import { setActiveMap, heightFn } from '../src/world/Layout';
import { MAP_IDS, MAPS } from '../src/world/maps';

test('every battlefield has distinct landmarks in one skyline batch and within the triangle budget', () => {
  const shapes = new Map<number, string>();
  for (const id of MAP_IDS) {
    const map = MAPS[id], group = new Group(), detail = new GeoAcc();
    setActiveMap(map);
    const animate=fieldWonders(group, {
      map, h: heightFn, acc: () => detail,
      smoke: (x, y, z) => expect([x, y, z].every(Number.isFinite), id).toBe(true),
    });
    const meshes: Mesh[] = [];
    group.traverse(child => { if (child instanceof Mesh) meshes.push(child); });
    expect(meshes, id).toHaveLength(1);
    const geometry = meshes[0].geometry;
    const { position, normal, color } = geometry.attributes;
    expect(position.count, id).toBeGreaterThan(0);
    expect(normal.count, id).toBe(position.count);
    expect(color.count, id).toBe(position.count);
    expect(detail.pos.length, id).toBe(detail.nor.length);
    expect(detail.pos.length, id).toBe(detail.col.length);
    for (const buffer of [position.array, normal.array, color.array, detail.pos, detail.nor, detail.col]) {
      expect(buffer.every(Number.isFinite), id).toBe(true);
    }
    const triangles = (position.count + detail.vertexCount) / 3;
    expect.soft(triangles, id).toBeLessThanOrEqual(15000);
    if (['ironwood','frost','coast','alpine','kingsfall','emberfall'].includes(id)) {
      expect(animate,id).toBeDefined();
      const before=position.array.slice();
      animate!(1);
      expect(position.array.some((v,i)=>v!==before[i]),id).toBe(true);
      expect(position.array.every(Number.isFinite),id).toBe(true);
      expect(normal.array.every(Number.isFinite),id).toBe(true);
    }

    // A translated copy of another skyline still has the same sequence of edge vectors.
    let hash = 0;
    for (let i = 3; i < position.array.length; i++) {
      const edge = Math.round((position.array[i] - position.array[i - 3]) * 100);
      hash = Math.imul(hash ^ edge, 16777619);
    }
    expect.soft(shapes.get(hash), id + ' repeats an existing skyline').toBeUndefined();
    shapes.set(hash, id);
    geometry.dispose();
  }
});
