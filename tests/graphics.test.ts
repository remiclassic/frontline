import { afterEach, expect, it, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { Settings } from '../src/core/Settings';
import { AutoQuality, detailScale } from '../src/render/Graphics';
import { Terrain } from '../src/world/Terrain';

afterEach(() => vi.unstubAllGlobals());

it('shows stowed weapons by default and remembers hiding them across presets and reloads', () => {
  const key = 'frontline.settings.v1';
  const storage = new Map([[key, JSON.stringify({ thirdPerson: false })]]);
  vi.stubGlobal('localStorage', { getItem: storage.get.bind(storage), setItem: storage.set.bind(storage) });
  const settings = new Settings();
  expect(settings.data.showCarriedWeapons).toBe(true);
  settings.set('showCarriedWeapons', false);
  expect(new Settings().data.showCarriedWeapons).toBe(false);
  settings.chooseQuality('max');
  expect(new Settings().data).toMatchObject({ thirdPerson: false, showCarriedWeapons: false });
  settings.reset();
  expect(new Settings().data.showCarriedWeapons).toBe(true);
  storage.set(key, JSON.stringify({ showCarriedWeapons: 'false' }));
  expect(new Settings().data.showCarriedWeapons).toBe(true);
});

it('rechecks Auto each launch, preserves fixed choices, and resets to this device', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: storage.get.bind(storage), setItem: storage.set.bind(storage) });
  const first = new Settings();
  first.detectQuality('low');
  expect(first.data).toMatchObject({ quality: 'low', autoQuality: true, dynRes: true });
  first.set('fxAO', false);
  const second = new Settings();
  second.detectQuality('ultra');
  expect(second.data.quality).toBe('ultra');
  second.set('lod', 'full');
  second.chooseQuality('max');
  const fixed = new Settings();
  fixed.detectQuality('medium');
  fixed.adaptQuality('low');
  expect(fixed.data).toMatchObject({ quality: 'max', autoQuality: false, lod: 'full', dynRes: false, renderScale: 1.25, fxAO: true });
  fixed.chooseQuality('auto');
  expect(fixed.data).toMatchObject({ quality: 'medium', autoQuality: true, dynRes: true, lod: 'preset', renderScale: 1 });
  fixed.set('quality', 'high');
  fixed.reset();
  expect(fixed.data).toMatchObject({ quality: 'medium', autoQuality: true });
});

it('preserves graphics preferences from before Auto was available', () => {
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ quality: 'ultra', renderScale: .9, dynRes: false }) });
  const s = new Settings();
  s.detectQuality('low');
  expect(s.data).toMatchObject({ quality: 'ultra', autoQuality: false, renderScale: .9, dynRes: false });
});

it('waits for sustained performance and avoids retrying an unsustainable tier', () => {
  const auto = new AutoQuality('high');
  for (let i = 0; i < 7; i++) expect(auto.sample('high', 38, 60, .6)).toBe('high');
  auto.pause();
  for (let i = 0; i < 29; i++) expect(auto.sample('high', 16.7, 60, 1)).toBe('high');
  expect(auto.sample('high', 16.7, 60, 1)).toBe('ultra');
  for (let i = 0; i < 7; i++) expect(auto.sample('ultra', 16.7, 60, .7)).toBe('ultra');
  expect(auto.sample('ultra', 16.7, 60, .7)).toBe('high');
  const low = new AutoQuality('low');
  for (let i = 0; i < 60; i++) {
    expect(auto.sample('high', 10, 60, 1)).toBe('high');
    expect(low.sample('low', 10, 60, 1)).toBe('low');
  }
});

it('switches distant terrain in place and returns to the original thresholds', () => {
  const terrain = new Terrain();
  const lod = new THREE.LOD().addLevel(new THREE.Group(), 0).addLevel(new THREE.Group(), Terrain.LOD_DIST);
  terrain.meshes.push(lod);
  const camera = new THREE.PerspectiveCamera();
  camera.position.z = 900;
  camera.updateMatrixWorld();
  for (const mode of ['preset', 'full', 'preset'] as const) {
    terrain.setDetailScale(detailScale('high', mode));
    lod.update(camera);
    expect(lod.getCurrentLevel()).toBe(mode === 'full' ? 0 : 1);
  }
  expect(detailScale('max', 'preset')).toBeGreaterThan(detailScale('ultra', 'preset'));
  expect(detailScale('high', 'extended')).toBe(2);
});
