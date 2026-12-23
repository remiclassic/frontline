import { Color } from 'three/webgpu';
import type { Weather } from '../config';
import { smoothstep } from '../core/math';
import type { MapDef } from '../world/MapDef';
import type { skyLight } from './Daylight';

export type Precip = MapDef['weather']['precip'];

// Distinguish the light scattered by air from the light striking surfaces.
// The map's own sky and sun tints still apply, including seasonal overrides.
const regions = {
  meadow: { air:0x75b9db, shade:0x85bfef, moon:0x6355ac, fleck:0xffe196, mist:.31 },
  forest: { air:0x52c0d4, shade:0x60b6db, moon:0x4959b2, fleck:0xffef92, mist:.45 },
  marsh:  { air:0x73c8cd, shade:0x70aed7, moon:0x9250c9, fleck:0x83fff5, mist:.52 },
  sea:    { air:0x71cde5, shade:0x88d0f6, moon:0x446cbe, fleck:0xd8ffff, mist:.29 },
  frost:  { air:0x80cce8, shade:0x569dd6, moon:0x416cca, fleck:0xe6fcff, mist:.38 },
  sand:   { air:0xf2af75, shade:0x9ca8e8, moon:0x995d9e, fleck:0xffce77, mist:.37 },
  cinder: { air:0xe38359, shade:0xb491cb, moon:0x9e4177, fleck:0xff792b, mist:.42 },
  city:   { air:0x8aa7cb, shade:0x90a3e3, moon:0x6257b0, fleck:0xffd0a2, mist:.23 },
};

export type Region = keyof typeof regions;

// Light passing through a break in the weather. Separate the colour of
// the direct beam from the sky reflected in shade, especially on snow.
// Clarity controls how much of the low inversion burns off after sunrise.
const daylightByRegion = {
  meadow: { sun:0xffce8f, fill:0x9ab8ec, sky:0x3b79c7, mist:0x84a7d8, cloud:0xffddca, beam:.95, clarity:.94 },
  forest: { sun:0xffce78, fill:0x99c1e3, sky:0x306db6, mist:0x70abbf, cloud:0xffe5bf, beam:1,   clarity:.79 },
  marsh:  { sun:0xffbf87, fill:0x8bbecb, sky:0x497da2, mist:0x63a8b1, cloud:0xf7c9b3, beam:.73, clarity:.52 },
  sea:    { sun:0xffdb9d, fill:0x91c9fa, sky:0x197fc5, mist:0x77bccf, cloud:0xffebd9, beam:.89, clarity:.96 },
  frost:  { sun:0xffd4b3, fill:0x8daae7, sky:0x416fb8, mist:0x89afdf, cloud:0xffdfdc, beam:.75, clarity:.87 },
  sand:   { sun:0xffce8d, fill:0xa7b4ee, sky:0x426db6, mist:0xe29b71, cloud:0xffcfaa, beam:.81, clarity:.76 },
  cinder: { sun:0xffaf66, fill:0xae9ed1, sky:0x5a557e, mist:0xcc7358, cloud:0xffb089, beam:.90, clarity:.69 },
  city:   { sun:0xffca88, fill:0xa8bbe3, sky:0x4968a9, mist:0x91a7ce, cloud:0xffd7b8, beam:.91, clarity:.88 },
};

/** Blend into the regular sky keys so transitions through dawn and dusk
 * keep their pinks. The mountain tops and foreground stay in clearer air
 * than the lowland mist. Operates on fresh environment targets only. */
export function regionalSun(area: Region, air: ReturnType<typeof atmosphere>,
  sun: Color, strength: number, grazing: number, clear: boolean) {
  const p = daylightByRegion[area];
  const light = p.beam * strength, clarity = p.clarity * strength;
  const sky = new Color(p.sky);
  sun.lerp(new Color(p.sun), .28 * grazing * strength);
  air.fill.lerp(new Color(p.fill), .4 * strength);
  air.ground.lerp(new Color(p.cloud).multiplyScalar(.32), .27 * strength);
  air.hor.lerp(new Color(p.cloud), (.11 + .23 * grazing) * strength);
  air.mid.lerp(sky, (clear ? .48 : .31) * strength);
  air.zen.lerp(sky.multiply(new Color(.43,.31,.48)), .49 * strength);
  air.cloud.lerp(new Color(p.cloud), (.19 + .32 * grazing) * strength);
  air.fog.lerp(new Color(p.mist), .41 * strength);
  // Let horizontal mist collect overnight and burn off with sun altitude.
  // A bright opening in the clouds should not clear an entire valley.
  const burnOff = (clear ? 1 : .55) * (1 - .83 * grazing) * clarity;
  air.mist *= 1 - .59 * burnOff;
  air.depth *= 1 - .25 * clarity;
  return {
    // Avoid washing out pale snow and sand under a high sun.
    direct: 1 + (clear ? .08 + .36 * grazing : .23 + .34 * grazing) * light,
    diffuse: 1 - (clear ? .04 : .10) * light,
    clarity, light,
  };
}

export function region(map: MapDef | undefined, precip: Precip): Region {
  if (precip === 'snow') return 'frost';
  if (precip === 'dust') return map?.id === 'emberfall' ? 'cinder' : 'sand';
  if (map?.id === 'dreadmarsh') return 'marsh';
  if (map?.id === 'hollowlands' || map?.id === 'ironwood') return 'forest';
  switch (map?.audio.ambience) {
    case 'jungle': return 'forest';
    case 'surf': case 'harbour': return 'sea';
    case 'industrial': case 'reactor': case 'city': return 'city';
    default: return 'meadow';
  }
}

/** Sampled on the slow environment clock. The renderer eases these targets
 * together so a passing front never pops the haze or the shadow colour. */
export function atmosphere(area: Region, sky: ReturnType<typeof skyLight>,
  weather: Weather, tint: number) {
  const p = regions[area], night = sky.night, day = 1 - night;
  const clear = weather === 'clear', thick = weather === 'fog', storm = weather === 'rain';
  const dry = area === 'sand' || area === 'cinder';
  const cold = area === 'frost';
  const overcast = clear ? 0 : thick ? .85 : storm ? .9 : .64;
  const lowSun = 1 - smoothstep(.13, .65, sky.dir[1]);
  const morning = (1 - smoothstep(7, 11, sky.hour)) * day;
  const moon = new Color(p.moon);
  const air = new Color(p.air);
  const shade = new Color(p.shade);
  const skyTint = new Color(tint);
  const haze = air.clone().lerp(new Color(sky.hor), dry ? .18 : .13 + .27 * lowSun)
    .lerp(moon.clone().multiplyScalar(.39), night);
  const front = air.clone().lerp(new Color(dry ? 0xf7b372 : cold ? 0xc0eaff : 0xb4c8db), .46)
    .multiplyScalar(thick ? 1.14 : storm ? .72 : .98).lerp(moon.clone().multiplyScalar(.28), night);
  const hor = new Color(sky.hor).lerp(haze, .38).lerp(front, overcast).multiply(skyTint);
  const mid = new Color(sky.mid).lerp(shade, .4 * day).lerp(moon, .12 * night)
    .lerp(front.clone().multiplyScalar(.54), overcast).multiply(skyTint);
  const zen = new Color(sky.zen).multiplyScalar(.68).lerp(mid, overcast * .26);
  const cloud = new Color(sky.cloud).lerp(front, overcast * .85);
  const fog = haze.lerp(hor, thick ? .62 : .19).multiplyScalar(storm ? .8 : 1);
  const fill = new Color(sky.sky).lerp(shade, (.46 + .34 * overcast) * day)
    .lerp(moon, .32 * night).multiply(skyTint);
  const ground = new Color(sky.ground).lerp(fill, .32);
  // A shallow dawn inversion in the valleys, sea spray on the coast,
  // windblown sand on dry maps. Back off as the sun climbs.
  const mist = p.mist * (.58 + .52 * morning + .31 * lowSun + .47 * night + .65 * overcast);
  const depth = (dry ? .13 : .105) + .07 * overcast + .045 * morning + .035 * night;
  const fleck = new Color(p.fleck).lerp(new Color(0x76faff), dry || cold ? 0 : night)
    .multiplyScalar(area === 'cinder' ? 3.4 : 1.9);
  return { hor, mid, zen, cloud, fog, fill, ground, mist, depth, fleck };
}
