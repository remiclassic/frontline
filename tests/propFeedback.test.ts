import { expect, it, vi } from 'vitest';
import { InstancedMesh, Matrix4, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { Effects } from '../src/render/Effects';
import type { GameRenderer } from '../src/render/Renderer';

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
