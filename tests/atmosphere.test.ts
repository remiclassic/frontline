import { afterEach, expect, it, vi } from 'vitest';
import { Color, Fog, Mesh, Raycaster, Vector3 } from 'three/webgpu';
import { Settings } from '../src/core/Settings';
import { atmosphere, region } from '../src/render/Atmosphere';
import { daylight } from '../src/render/Daylight';
import { GameRenderer, QUALITY } from '../src/render/Renderer';
import { WeatherField } from '../src/render/WeatherField';
import { cloudBanks } from '../src/render/Clouds';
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

function makeRenderer() {
  vi.stubGlobal('location', { search:'' });
  const settings = new Settings();
  settings.data.quality = 'high';
  const gr = new GameRenderer({} as HTMLCanvasElement, settings);
  gr.scene.background = new Color();
  const fog = gr.scene.fog = new Fog(0xffffff);
  Object.assign(gr, { renderer:{ toneMappingExposure:1 }, sky:new Mesh(), clouds:new Mesh() });
  gr.applyQuality();
  return { gr, fog };
}

it('varies the daylight and cloud profile by climate while keeping storm, fog and midnight light', () => {
  const { gr, fog } = makeRenderer(), terrain = new Terrain(), clouds = cloudBanks();
  Object.assign(gr, { clouds });
  const skies = new Set<number>(), profiles = new Set<number>();
  for (const map of [MAPS.valley, MAPS.ironwood, MAPS.coast, MAPS.frost, MAPS.dust,
    MAPS.emberfall, MAPS.iron, MAPS.dreadmarsh]) {
    gr.setLandscape(map, terrain);
    const precip = map.weather.precip;
    const set = (weather:'clear'|'overcast'|'fog'|'rain', hour=8) =>
      gr.setEnvironment('morning', weather, map.lighting, precip, false, hour);
    const positions = clouds.geometry.getAttribute('position');
    expect(positions.count / 3).toBeLessThanOrEqual(24960);
    clouds.geometry.computeBoundingBox();
    profiles.add(clouds.geometry.boundingBox!.max.y);
    set('clear',5.7);
    expect(gr.sun.intensity).toBeGreaterThan(daylight(5.7).sunI);
    for (const hour of [8,16.5]) {
      set('clear', hour);
      const clear = gr.sun.intensity;
      const key=daylight(hour), area=region(map,precip);
      expect(clear).toBeGreaterThan(key.sunI);
      expect(clear).toBeLessThan(key.sunI*1.45);
      const clearAir=atmosphere(area,key,'clear',map.lighting.sky);
      expect(gr.weatherField.density.value).toBeGreaterThan(clearAir.mist*.70);
      set('overcast', hour);
      // A break in cloud should still give softer shadows than open sky.
      expect(gr.sun.intensity).toBeLessThan(key.sunI);
      expect(gr.sun.intensity).toBeGreaterThan(key.sunI*.61);
      const overcast=atmosphere(area,key,'overcast',map.lighting.sky);
      expect(gr.weatherField.density.value).toBeGreaterThan(overcast.mist*.8);
      expect(gr.look.aerial.value).toBeGreaterThan(overcast.depth*.74);
      expect(fog.near).toBeLessThan(QUALITY.high.fogNear*1.21);
      expect(fog.far).toBeCloseTo(QUALITY.high.fogFar * daylight(hour).fog * .85 * map.lighting.fog);
      gr.update(.016,.016,false);
      clouds.updateMatrixWorld();
      for(const dy of [-.035,.035]) for(const dz of [-.035,.035]) {
        const ray = gr.look.sunDir.value.clone().add(new Vector3(0,dy,dz)).normalize();
        expect(new Raycaster(gr.camera.position,ray).intersectObject(clouds), map.id).toHaveLength(0);
      }
    }
    skies.add(gr.look.mid.value.getHex());
    for(const [weather, hour, scale] of [['fog',8,.39],['rain',8,.39],['clear',0,1]] as const) {
      set(weather,hour);
      const light = daylight(hour);
      const air = atmosphere(region(map,precip),light,weather,map.lighting.sky);
      expect(gr.sun.intensity).toBeCloseTo(light.sunI * scale);
      expect(gr.weatherField.density.value).toBeCloseTo(air.mist);
      expect(gr.look.mid.value.getHex()).toBe(air.mid.getHex());
    }
  }
  expect(skies.size).toBe(8);
  expect(profiles.size).toBe(8);
});

it('lights the Kingsfall approach through broken cloud without extending draw distance or changing other skies', () => {
  const { gr, fog } = makeRenderer(), terrain = new Terrain();
  const sample = (map:typeof MAPS.kingsfall) => {
    gr.setLandscape(map, terrain);
    const light = (weather:'clear'|'overcast'|'rain'|'fog', time:'morning'|'night' = 'morning') => {
      gr.setEnvironment(time, weather, map.lighting, map.weather.precip);
      return { sun:gr.sun.intensity, fill:gr.hemi.intensity, mist:gr.weatherField.density.value,
        cover:gr.look.cover.value, far:fog.far };
    };
    return { clear:light('clear'), rain:light('rain'), fog:light('fog'),
      night:light('overcast', 'night'), morning:light('overcast') };
  };
  const original = sample(MAPS.oakheart), market = sample(MAPS.kingsfall);
  expect(market.morning.sun).toBeGreaterThan(original.morning.sun);
  expect(market.morning.fill).toBeLessThan(original.morning.fill);
  expect(market.morning.mist).toBeLessThan(original.morning.mist);
  expect(market.morning.far).toBe(original.morning.far);
  expect(market.morning.cover).toBeGreaterThan(market.clear.cover);
  expect(market.morning.sun).toBeLessThan(market.clear.sun);
  const restored = sample(MAPS.oakheart);
  for (const field of ['sun','fill','mist','cover','far'] as const) {
    for (const key of ['rain','fog','night'] as const) expect(market[key][field]).toBeCloseTo(original[key][field], 8);
    expect(restored.morning[field]).toBeCloseTo(original.morning[field], 8);
  }
});

it('preserves the authored culling distance and keeps dust dry across weather changes', () => {
  const { gr, fog } = makeRenderer(), terrain = new Terrain();
  gr.setLandscape(EMBER_PASS, terrain);
  gr.setEnvironment('morning', 'clear', EMBER_PASS.lighting, 'snow');
  expect(fog.far).toBeCloseTo(QUALITY.high.fogFar * daylight(8).fog * MAPS.frost.lighting.fog);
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

it('keeps the Kingsfall morning sun clear of the cloud banks and retires them on map change', () => {
  const { gr } = makeRenderer(), terrain = new Terrain(), clouds = cloudBanks();
  Object.assign(gr, { clouds });
  const budget = clouds.geometry.getAttribute('position').count;
  const original = vi.spyOn(clouds.geometry,'dispose');
  gr.setLandscape(MAPS.kingsfall, terrain);
  gr.setEnvironment('morning','overcast',MAPS.kingsfall.lighting);
  gr.update(.016,.016,false);
  expect(original).toHaveBeenCalledOnce();
  expect(clouds.geometry.getAttribute('position').count).toBeLessThanOrEqual(budget);
  const bank = vi.spyOn(clouds.geometry,'dispose');
  clouds.updateMatrixWorld();
  const sun = gr.look.sunDir.value;
  for (const dz of [-.035,0,.035]) for (const dy of [-.035,0,.035]) {
    const ray = sun.clone().add(new Vector3(0,dy,dz)).normalize();
    expect(new Raycaster(gr.camera.position,ray).intersectObject(clouds)).toHaveLength(0);
  }
  gr.setLandscape(MAPS.kingsfall, terrain);
  expect(bank).not.toHaveBeenCalled();
  gr.setLandscape(MAPS.oakheart, terrain);
  expect(bank).toHaveBeenCalledOnce();
  expect(clouds.geometry.getAttribute('position').count).toBe(budget);
});
