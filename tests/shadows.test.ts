import { afterEach, expect, it, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { Settings, type Quality } from '../src/core/Settings';
import { daylight, dayMinutes, valleyLight } from '../src/render/Daylight';
import { GameRenderer } from '../src/render/Renderer';

afterEach(() => vi.unstubAllGlobals());

const dt = 1 / 60;
const camp = { sun: 0xfff5e7, sky: 0xfffbef, fog: .9, exposure: 1.045, valley: true };

// Run the real environment and directional shadow camera without a GPU.
function makeRenderer(quality: Quality) {
  vi.stubGlobal('location', { search: '' });
  const settings = new Settings();
  settings.data.quality = quality;
  const gr = new GameRenderer({} as HTMLCanvasElement, settings);
  gr.scene.background = new THREE.Color();
  gr.scene.fog = new THREE.Fog(0xffffff, 1, 100);
  Object.assign(gr, {
    renderer: { toneMappingExposure: 1 },
    sky: new THREE.Mesh(), clouds: new THREE.Mesh(),
    rain: new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 1),
  });
  gr.applyQuality();
  return gr;
}

it.each([17.65, 19.25])('moves long Warcamp shadows continuously at hour %s', start => {
  const gr = makeRenderer('high'), { sun } = gr;
  let previous: THREE.Vector3 | undefined;
  const steps: number[] = [];
  for (let i = 0; i <= 120; i++) {
    const hour = start + i * dt * 24 / (dayMinutes * 60);
    gr.setEnvironment('afternoon', 'clear', camp, 'rain', true, hour);
    sun.shadow.needsUpdate = false;
    gr.update(dt, dt, false);
    expect(sun.shadow.needsUpdate).toBe(true);
    const ray = sun.position.clone().sub(sun.target.position).normalize();
    expect(ray.distanceTo(gr.look.sunDir.value)).toBeLessThan(1e-10);
    // Project a 10 m post onto flat ground, including across colour cache boundaries.
    const tip = ray.multiplyScalar(-10 / ray.y);
    if (previous) steps.push(tip.distanceTo(previous));
    previous = tip;
  }
  expect(Math.min(...steps)).toBeGreaterThan(0);
  expect(Math.max(...steps)).toBeLessThan(Math.min(...steps) * 1.1);
});

it.each(['medium', 'high', 'ultra'] as const)('keeps the %s shadow grid stable while walking with a fixed sun', quality => {
  const gr = makeRenderer(quality), { sun, camera } = gr;
  gr.setEnvironment('afternoon', 'clear', camp, 'rain', false, 17.65);
  const { shadow } = sun;
  let previous: THREE.Vector3 | undefined;
  for (let i = 0; i < 100; i++) {
    camera.position.set(1 + i * .06, 2 + .03 * Math.sin(i * .2), 23 - i * .04);
    gr.update(dt, dt, false);
    sun.updateMatrixWorld();
    sun.target.updateMatrixWorld();
    shadow.updateMatrices(sun);
    const uv = new THREE.Vector3(0, 0, 15).applyMatrix4(shadow.matrix).multiplyScalar(shadow.mapSize.x);
    if (previous) {
      for (const delta of [uv.x - previous.x, uv.y - previous.y]) {
        expect(delta).toBeCloseTo(Math.round(delta), 7);
        expect(Math.abs(delta)).toBeLessThan(3);
      }
    }
    previous = uv;
  }
});

it('retains the battlefield redraw budget and the profiling override', () => {
  const gr = makeRenderer('high');
  gr.setEnvironment('afternoon', 'clear');
  gr.update(dt, dt, false);
  expect(gr.shadowEvery).toBe(2);
  gr.setEnvironment('afternoon', 'clear', camp);
  gr.forceShadowEvery = 3;
  gr.update(dt, dt, false);
  expect(gr.shadowEvery).toBe(3);
});

it('keeps the sky and contact shadows on the exact clock with shadow maps off', () => {
  const gr = makeRenderer('low');
  for (const valley of [false, true]) {
    for (const hour of [17.65, 17.651, 8, 8.001]) {
      gr.setEnvironment('afternoon', 'clear', { ...camp, valley }, 'rain', false, hour);
      gr.update(dt, dt, false);
      const light = valley ? valleyLight(hour) : daylight(hour);
      const direction = new THREE.Vector3().fromArray(light.dir).normalize();
      expect(gr.look.sunDir.value.distanceTo(direction)).toBeLessThan(1e-10);
      expect(gr.sun.castShadow).toBe(false);
    }
  }
});
