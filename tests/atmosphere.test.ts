import { afterEach, expect, it, vi } from 'vitest';
import { Color, Fog, Mesh, Vector3 } from 'three/webgpu';
import { Settings } from '../src/core/Settings';
import { atmosphere, region } from '../src/render/Atmosphere';
import { daylight } from '../src/render/Daylight';
import { GameRenderer, QUALITY } from '../src/render/Renderer';
import { WeatherField } from '../src/render/WeatherField';
import { MAPS } from '../src/world/maps';
import { EMBER_PASS } from '../src/world/MountainMaps';
import { Terrain } from '../src/world/Terrain';

afterEach(() => vi.unstubAllGlobals());

it('uses seasonal precipitation and local light, including at midnight', () => {
  expect(region(MAPS.dreadmarsh, 'rain')).toBe('marsh');
  expect(region(MAPS.emberfall, 'dust')).toBe('cinder');
  expect(region(MAPS.emberfall, 'snow')).toBe('frost');
  const air = (hour: number) => atmosphere('forest', daylight(hour), 'clear', 0xffffff);
  expect(air(8).mist).toBeGreaterThan(air(12).mist);
  expect(air(0)).toEqual(air(24));
  const ice = atmosphere('frost', daylight(8), 'rain', 0xffffff);
  const sand = atmosphere('sand', daylight(8), 'fog', 0xffffff);
  expect(ice.fog.b).toBeGreaterThan(ice.fog.r);
  expect(sand.fog.r).toBeGreaterThan(sand.fog.b);
});

it('keeps mist anchored to the same land and water as the camera travels, without per-frame uploads', () => {
  const field = new WeatherField(), terrain = new Terrain(), eye = new Vector3();
  const sample = vi.spyOn(terrain, 'heightAt').mockImplementation(x => x < 0 ? -12 : 42);
  field.setTerrain(terrain);
  field.density.value = .4;
  const move = (x: number) => field.update(.016, eye.set(x, 40, 2), 'meadow', 0, 1, 1, true, false);
  move(1);
  const seeds = field.mesh.geometry.getAttribute('weatherSeed');
  const anchors = () => {
    const values = new Map<number, number>();
    for (let i = 0; i < seeds.count; i++) {
      if (seeds.getW(i) >= 0) continue;
      const x = seeds.getX(i), y = seeds.getY(i), base = x < 0 ? 0 : 42;
      expect(y).toBeGreaterThan(base);
      expect(y).toBeLessThan(base + 3);
      values.set(x, y);
    }
    return values;
  };
  const before = anchors(), version = seeds.version;
  expect(before.size).toBeGreaterThan(0);
  sample.mockClear();
  for (let i = 1; i <= 20; i++) move(i);
  expect(sample).not.toHaveBeenCalled();
  expect(seeds.version).toBe(version);
  move(28);
  const after = anchors();
  expect(after.size).toBe(before.size);
  expect([...after].filter(([x,y]) => before.get(x) === y).length).toBeGreaterThan(before.size * .8);
  field.setTerrain(terrain);
  sample.mockClear();
  move(28);
  expect(sample).toHaveBeenCalled();
});

it('caps the shared draw, scales storms and drops ambient work on low and reduced motion', () => {
  const field = new WeatherField(), eye = new Vector3(), mesh = field.mesh;
  const draw = (storm: number, scale: number, detail: boolean, reduced = false) => {
    field.update(.016, eye, 'frost', storm, 1, scale, detail, reduced);
    return mesh.visible ? mesh.geometry.instanceCount : 0;
  };
  const full = draw(1, 1, true);
  expect(mesh.geometry.index?.count).toBe(6);
  expect(mesh.material.depthWrite).toBe(false);
  expect(full).toBeLessThanOrEqual(mesh.geometry.getAttribute('weatherSeed').count);
  expect(full).toBeLessThan(850);
  expect(draw(1, .5, false)).toBeLessThan(full);
  expect(draw(1, 1, true, true)).toBeLessThan(full);
  expect(draw(0, .5, false)).toBe(0);
  expect(draw(0, 1, true, true)).toBe(0);
  expect(draw(0, 1, true)).toBeGreaterThan(0);
  field.sheltered = true;
  expect(draw(1, 1, true)).toBe(0);
  field.setTerrain(new Terrain());
  field.density.value = .35;
  expect(draw(1, 1, true)).toBeGreaterThan(0);
  expect(draw(1, 1, true)).toBe(draw(0, 1, true));
});

it('preserves the authored culling distance and keeps dust dry across weather changes', () => {
  vi.stubGlobal('location', { search:'' });
  const settings = new Settings();
  settings.data.quality = 'high';
  const gr = new GameRenderer({} as HTMLCanvasElement, settings);
  const terrain = new Terrain();
  gr.scene.background = new Color();
  gr.scene.fog = new Fog(0xffffff);
  Object.assign(gr, { renderer:{ toneMappingExposure:1 }, sky:new Mesh(), clouds:new Mesh() });
  gr.applyQuality();
  gr.setLandscape(EMBER_PASS, terrain);
  gr.setEnvironment('morning', 'clear', EMBER_PASS.lighting, 'snow');
  expect(gr.scene.fog.far).toBeCloseTo(QUALITY.high.fogFar * daylight(8).fog * MAPS.frost.lighting.fog);
  gr.setLandscape(MAPS.dust, terrain);
  gr.setEnvironment('morning', 'fog', MAPS.dust.lighting, 'dust');
  gr.update(.016, .016, false);
  expect(gr.dusty).toBe(true);
  expect(gr.look.wet.value).toBe(0);
  expect(gr.look.snow.value).toBe(0);
  const start = gr.look.fogFar.value;
  gr.setEnvironment('morning', 'clear', MAPS.dust.lighting, 'dust', true);
  gr.update(.016, .016, false);
  expect(gr.dusty).toBe(true);
  expect(gr.look.fogFar.value).toBeGreaterThan(start);
  gr.setEnvironment('morning', 'clear', MAPS.dust.lighting, 'dust', false);
  gr.update(.016, .016, false);
  expect(gr.dusty).toBe(false);
  expect(gr.look.fogFar.value).toBeCloseTo(QUALITY.high.fogFar * daylight(8).fog * MAPS.dust.lighting.fog);
});
