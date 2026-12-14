import { expect, it, vi } from 'vitest';
import { InstancedMesh, Matrix4, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { Effects } from '../src/render/Effects';
import type { GameRenderer } from '../src/render/Renderer';
import type { Section } from '../src/world/Dynamic';

it('splits fortress debris towards the edges and keeps a lifted gate free of rubble', () => {
  let quiet = false;
  const fx = new Effects(new Scene(), { particleScale: 1, ambientK: 1 } as GameRenderer, [], () => quiet);
  const spawn = vi.spyOn(fx, 'spawn');
  const section: Section = { id: 1, kind: 'rampart', stage: 3, col: null, color: 0x806755,
    x: -40, y: 9, z: 10, yaw: Math.PI/2, w: 6, h: 5.65, d: 2.2 };
  function open(changes: Partial<Section>) {
    spawn.mockClear();
    fx.fortressOpening({ ...section, ...changes });
    return spawn.mock.calls;
  }
  const stones = open({}).filter(p => p[11] > 5);
  expect(stones.length).toBeGreaterThan(0);
  for (const [,,z,,,vz,life] of stones) {
    expect((z - section.z) * vz).toBeGreaterThanOrEqual(0);
    expect(life).toBeLessThan(1.3);
  }
  const lift = open({ kind: 'gate', raised: true });
  expect(lift.every(p => Math.abs(p[2] - section.z) > 2)).toBe(true);
  expect(lift.some(p => (p[13] ?? 0) > 0)).toBe(true);
  expect(open({ kind: 'gate' }).some(p => (p[14] ?? 1) > 3)).toBe(true);
  expect(open({ x: 340 })).toHaveLength(0);
  quiet = true;
  expect(open({}).length).toBeLessThan(stones.length);
  expect(open({ kind: 'gate', raised: true }).every(p => !p[13])).toBe(true);
});

it('throws straw with the impact and limits feedback for light, distant or reduced-motion contacts', () => {
  const scene = new Scene(), camera = new PerspectiveCamera();
  let reduced = false;
  const fx = new Effects(scene, { particleScale: 1, ambientK: 1 } as GameRenderer, [], () => reduced);
  const particles = scene.getObjectByName('World particles') as InstancedMesh;
  const spawn = vi.spyOn(fx, 'spawn');
  const strike = (speed: number, broken = true, x = 0) => {
    spawn.mockClear();
    fx.propImpact('hay', x, 0, 0, speed, 0, broken);
    return spawn.mock.calls.length;
  };
  const count = strike(15);
  expect(count).toBeGreaterThan(0);
  const forward = spawn.mock.calls.reduce((sum, call) => sum + call[3], 0);
  expect(forward).toBeGreaterThan(0);
  fx.update(.05, camera, null);
  const matrix = new Matrix4(), scale = new Vector3();
  let straw = 0;
  for (let i = 0; i < count; i++) {
    particles.getMatrixAt(i, matrix);
    scale.setFromMatrixScale(matrix);
    if (scale.y > 3 * scale.x) straw++;
  }
  expect(straw).toBeGreaterThan(0);
  strike(-15);
  expect(spawn.mock.calls.reduce((sum, call) => sum + call[3], 0)).toBeLessThan(0);
  expect(strike(2, false)).toBeLessThan(count);
  expect(strike(15, true, 300)).toBe(0);
  reduced = true;
  expect(strike(15)).toBeLessThan(count);
  fx.update(2, camera, null);
  particles.getMatrixAt(0, matrix);
  expect(scale.setFromMatrixScale(matrix).length()).toBe(0);
});
