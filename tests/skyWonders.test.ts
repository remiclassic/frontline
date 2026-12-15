import { afterEach, expect, it, vi } from 'vitest';
import { BufferAttribute, Vector3 } from 'three/webgpu';
import { LOOK } from '../src/render/Look';
import { NorthernLights } from '../src/render/NorthernLights';
import { SkyRays } from '../src/render/SkyRays';
import { WeatherField } from '../src/render/WeatherField';
import { Terrain } from '../src/world/Terrain';
import { MAPS } from '../src/world/maps';

const eye = new Vector3(3, 6, 8);
const polar = LOOK.polarLight.value.clone();
const { night, sunVis, fogHeight, cloudsOn } = LOOK;
const defaults = [night.value, sunVis.value, fogHeight.value, cloudsOn.value];
afterEach(() => {
  [night.value, sunVis.value, fogHeight.value, cloudsOn.value] = defaults;
  LOOK.polarLight.value.copy(polar);
});

it('animates the whole migration with one fixed mesh and releases it on leaving', () => {
  const rays = new SkyRays(MAPS.valley);
  const { geometry, material } = rays.mesh;
  const position = geometry.attributes.position as BufferAttribute;
  const { shoal } = geometry.attributes;
  expect(shoal.count).toBe(position.count);
  expect(position.array.every(Number.isFinite)).toBe(true);
  expect(position.count / 3).toBeLessThan(1800);
  expect(new Set(Array.from({length:shoal.count}, (_, i) => shoal.getW(i))).size).toBe(3);
  expect(rays.mesh.castShadow).toBe(false);
  const version = position.version;
  rays.update(1, eye, true);
  const first = rays.mesh.position.clone();
  rays.update(5, eye, false);
  expect(rays.mesh.visible).toBe(false);
  rays.update(0, eye, true);
  expect(rays.mesh.visible).toBe(true);
  expect(rays.mesh.position).toEqual(first);
  fogHeight.value = .22;
  rays.update(5, eye, true);
  expect(rays.mesh.visible).toBe(false);
  expect(rays.mesh.position).not.toEqual(first);
  expect(position.version).toBe(version);
  const geo = vi.spyOn(geometry, 'dispose'), mat = vi.spyOn(material, 'dispose');
  rays.dispose();
  expect(geo).toHaveBeenCalledTimes(1);
  expect(mat).toHaveBeenCalledTimes(1);
});

it('tints the water with the local aurora, respects motion settings and fades under cloud', () => {
  const lights = new NorthernLights(), { mesh } = lights;
  expect(mesh.material.depthWrite).toBe(false);
  expect(mesh.material.forceSinglePass).toBe(true);
  expect(mesh.geometry.index!.count / 3).toBeLessThan(2000);
  night.value = sunVis.value = 1;
  lights.update(1, eye, 'frost', true, false);
  expect(mesh.visible).toBe(true);
  expect(mesh.position).toEqual(eye);
  const ice = LOOK.polarLight.value.clone(), time = lights['clock'].value;
  expect(ice.g).toBeGreaterThan(ice.b);
  expect(time).toBeGreaterThan(0);
  lights.update(3, eye, 'marsh', true, true);
  expect(lights['clock'].value).toBe(time);
  const marsh = LOOK.polarLight.value.clone();
  expect(marsh.b).toBeGreaterThan(marsh.g);
  sunVis.value = .25;
  lights.update(1, eye, 'marsh', true, false);
  expect(LOOK.polarLight.value.b).toBeCloseTo(marsh.b * .25);
  for (const [n, clear, enabled] of [[1, 0, true], [0, 1, true], [1, 1, false]] as const) {
    night.value = n;
    sunVis.value = clear;
    lights.update(1, eye, 'marsh', enabled, false);
    expect(mesh.visible).toBe(false);
    expect(LOOK.polarLight.value.getHex()).toBe(0);
  }
});

it('shares sunbeam and mist anchors and skips empty passes on changes of light or quality', () => {
  const field = new WeatherField(), beams = field.shafts;
  field.setTerrain(new Terrain());
  field.density.value = .37;
  const draw = (detail = true, reduced = false) => {
    field.update(.016, eye, 'forest', 0, 1, 1, detail, reduced);
    return beams.visible;
  };
  night.value = 0;
  sunVis.value = cloudsOn.value = 1;
  expect(draw()).toBe(true);
  const seed = beams.geometry.attributes.weatherSeed as BufferAttribute;
  const version = seed.version;
  expect(seed).toBe(field.mesh.geometry.attributes.weatherSeed);
  expect(beams.geometry.instanceCount).toBeLessThan(128);
  expect(beams.material.depthWrite).toBe(false);
  expect(draw(false)).toBe(false);
  expect(draw(true, true)).toBe(false);
  night.value = 1;
  expect(draw()).toBe(false);
  night.value = sunVis.value = 0;
  expect(draw()).toBe(false);
  sunVis.value = 1;
  cloudsOn.value = 0;
  expect(draw()).toBe(false);
  expect(seed.version).toBe(version);
});
