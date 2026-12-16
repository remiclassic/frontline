import { attribute, cameraPosition, float, length, mix, normalWorld, positionWorld, smoothstep, texture, vec2, vec3 } from 'three/tsl';
import { pilgrimStone } from '../render/PilgrimStone';
import type { DataTexture } from 'three/webgpu';
import { clamp, lerp, smoothstep as ease } from '../core/math';
import { MAP, ROADS, SITES } from './Layout';
import { region } from '../render/Atmosphere';
import type { MapDef } from './MapDef';

const PAVED_SITES = new Set(['village', 'court', 'blocks', 'compound', 'plaza', 'harbour', 'depot', 'plant', 'temple']);

/** Soil moisture, wind scour, frost and masonry coverage. Kept separate from
 * the current weather so a rain shower can temporarily fill dry tracks. */
export function groundFinish(map:MapDef): [number, number, number, number] {
  const area=region(map,map.weather.precip);
  const cold=area==='frost' || map.season==='Winter';
  const water=cold || area==='sand' || area==='cinder' ? 0
    : area==='marsh' ? .94 : area==='forest' ? .67 : area==='sea' ? .52 : .38;
  const scour=area==='sand' ? 1 : cold ? .72 : area==='cinder' ? .43 : 0;
  return [water,scour,cold?1:0,map.buildings.urban || area==='city'?1:0];
}

/** Sample the road network only in a narrow strip around each segment.
 * Render bends pass through all the points used for editor handles and
 * navigation, bowing at most a vehicle width away from the centre line. */
export function surveyRoads(n: number, half: number, step: number) {
  const data = new Int8Array(n * n * 4);
  const pavedSites = SITES.filter(site => PAVED_SITES.has(site.kind));
  const distance = new Float32Array(n * n).fill(7 * 7);
  const grid = (x: number) => clamp(Math.round((x + half) / step), 0, n - 1);
  function segment(ax: number, az: number, bx: number, bz: number, width: number) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    if (l2 < 1e-6) return;
    const i0 = grid(Math.min(ax, bx) - 7), i1 = grid(Math.max(ax, bx) + 7);
    const j0 = grid(Math.min(az, bz) - 7), j1 = grid(Math.max(az, bz) + 7);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * step - half, z = j * step - half;
      const t = clamp(((x-ax)*dx + (z-az)*dz) / l2, 0, 1);
      const rx = x - ax - t * dx, rz = z - az - t * dz;
      const k = i + n * j, d2 = rx * rx + rz * rz;
      if (distance[k] <= d2) continue;
      distance[k] = d2;
      let paving = MAP.buildings.urban ? 0.67 : 0;
      for (const s of pavedSites) {
        const d = Math.hypot(x - s.x, z - s.z);
        paving = Math.max(paving, ease(s.r + 2, s.r * 0.65, d));
      }
      if(MAP.id==='valley' && x<4 && z>-26 && z<2)
        paving=Math.max(paving,ease(-46,-37,x));
      data[k*4] = Math.round(18 * rx);
      data[k*4+1] = Math.round(18 * rz);
      // Broaden the stone bed under the merchant rows. The signed byte
      // for width stores at most 4.2m. Add the outer course in the shader.
      data[k*4+2] = Math.round(30 * lerp(width, 4.2, paving));
      data[k*4+3] = Math.round(127 * paving);
    }
  }
  for (let r = 0; r < ROADS.length; r++) {
    const road = ROADS[r];
    const width = MAP.buildings.urban ? 4.1 : r === 0 ? 3.45 : r === 1 ? 2.84 : MAP.terrain.ridge ? 2.14 : 2.35;
    for (let i = 1; i < road.length; i++) {
      const a = road[i-1], b = road[i], prev = road[i-2] ?? a, next = road[i+1] ?? b;
      let x = a[0], z = a[1];
      const steps = Math.ceil(Math.hypot(b[0] - x, b[1] - z) / 10);
      for (let j = 1; j <= steps; j++) {
        const u = j / steps;
        const value = (k: number) => {
          const m0 = (a[k]-prev[k]) - (b[k]-a[k]);
          const m1 = (b[k]-a[k]) - (next[k]-b[k]);
          const bend = MAP.buildings.urban ? 0 : clamp(lerp(m0, m1, u) * 0.2, -6, 6);
          return lerp(a[k], b[k], u) + bend * u * (1 - u);
        };
        const nx = value(0), nz = value(1);
        segment(x, z, nx, nz, width);
        x = nx; z = nz;
      }
    }
  }
  return data;
}

/**
 * xy is the vector from the road centre to this point. Interpolating that
 * vector before taking its length preserves both ruts even across a 2.5 m
 * triangle. z is half-width in metres, w is the local fraction of paving.
 */
export function roadSurface(col:any, detail:any, verge:any, noise:DataTexture, ground:any, rain:any) {
  const road:any=attribute('road','vec4'), p:any=positionWorld.xz;
  const d=length(road.xy).mul(127/18), width=road.z.mul(127/30);
  // Keep the same packed tile on Low, with a shorter reach. Its colour
  // and edge slope share a single lookup; avoid a second normal texture.
  const close=smoothstep(10,detail.mul(36).add(28),length(positionWorld.sub(cameraPosition))).oneMinus();
  // Keep the stone faces flat. The verge wanders, but the joints between
  // laid stones stay straight and the surrounding terrain keeps its palette.
  const tile:any=texture(pilgrimStone(),p.div(6.84));
  const courses=smoothstep(.86,1,road.w);
  const edge=d.add(verge.mul(3.3)).sub(width).sub(courses.mul(1.48));
  const wear=smoothstep(-.54,.65,edge).oneMinus().mul(smoothstep(.9,1.9,width));
  const crown=smoothstep(-1.13,-.24,edge).oneMinus();
  const paving=smoothstep(.16,.87,road.w.add(ground.w.mul(.14)))
    .mul(crown).mul(ground.z.mul(-.55).add(1));
  const wheel=d.sub(width.mul(.22).add(.65)).add(verge.mul(.88)).abs();
  const rut=smoothstep(.09,.45,wheel).oneMinus();
  const gutter=smoothstep(.11,.49,edge.add(.7).abs()).oneMinus();
  // The cut banks on winter tracks stay blue in shade. Dry tracks have a
  // light windblown lip, damp earth a darker channel under the wheel.
  const bank=smoothstep(.18,.62,wheel).mul(smoothstep(.62,.83,wheel).oneMinus());
  const lip=bank.mul(ground.y).mul(.13);
  const channelColor=mix(vec3(1.02,.94,.88),vec3(.71,.86,1.04),ground.z);
  const track=col.mul(mix(vec3(1),channelColor,rut)).mul(float(1).add(lip)
    .sub(rut.mul(ground.y.mul(-.07).add(.19))).sub(gutter.mul(.16)));
  const stone=col.mul(vec3(.72,.81,1.03)).mul(tile.b.mul(2));
  const color=mix(col,mix(track,stone,paving),wear.mul(close));
  // Water follows wheel tracks on wet roads. Snow and wind-scoured
  // dry sand have no standing water. Keep reflections out of dry paving.
  const flat=smoothstep(.956,.996,normalWorld.y);
  const moisture=ground.x.add(rain.mul(.65)).min(1).mul(ground.z.oneMinus());
  const pool=texture(noise,p.mul(vec2(.038,.083))).r;
  const channel=rut.mul(.56).add(gutter.mul(.52)).add(pool.mul(.34))
    .sub(verge.mul(2.8)).sub(paving.mul(tile.a).mul(.42));
  // At low points in the paved wheel tracks water bridges neighbouring
  // joints. A lap of dark stones marks each pool instead of uniform gloss.
  const puddle=pool.mul(.74).add(rut.mul(.35)).add(gutter.mul(.32))
    .sub(tile.a.mul(.12)).mul(paving);
  const wet=smoothstep(.81,.91,channel.max(puddle).add(moisture.mul(.42))).mul(moisture.mul(2).min(1))
    .mul(flat).mul(wear).mul(close);
  const damp=channel.max(0).min(1).mul(moisture).mul(wear).mul(close);
  const slope=tile.rg.sub(.5).mul(.97).mul(paving).mul(wear).mul(close).mul(wet.oneMinus());
  return { color, wet, damp, slope, tile };
}

/** The older market road narrows into the village with a stone spine
 * between its wheel tracks. Match the regular road at the tile edges. */
export function pilgrimSurface(base:any, ordinary:any, verge:any, noise:DataTexture, detail:any) {
  const road:any=attribute('road','vec4'), p:any=positionWorld.xz;
  const envelope=smoothstep(-254,-242,p.x).mul(smoothstep(-126,-102,p.x).oneMinus())
    .mul(smoothstep(28,35,p.y.sub(36).abs()).oneMinus());
  const close=smoothstep(14,detail.mul(36).add(30),length(positionWorld.sub(cameraPosition))).oneMinus();
  const town=smoothstep(-201,-162,p.x);
  const d=length(road.xy).mul(127/18);
  const stone=ordinary.tile;
  const bank=d.add(verge.mul(3.3));
  const mask=smoothstep(.2,1.7,road.z.mul(127/30)).mul(envelope)
    .mul(smoothstep(3.06,4.58,bank).oneMinus());
  const clay=texture(noise,p.mul(vec2(.027,.147)));
  const wheel=d.sub(1.94).add(clay.r.sub(.5).mul(.53)).add(verge.mul(.98)).abs();
  const rut=smoothstep(.13,.71,wheel).oneMinus().mul(town.mul(-.84).add(1));
  const bed=base.mul(vec3(.67,.71,.9)).mul(float(1).sub(rut.mul(.18)));
  const poolDepth=rut.mul(.63).add(clay.g.mul(.49)).sub(wheel.mul(.27));
  const wet=smoothstep(.86,.95,poolDepth).mul(mask).mul(close);
  const exposed=smoothstep(2.48,3.36,bank.sub(town.mul(1.16))).oneMinus();
  const paving=base.mul(vec3(.69,1.03,1.9)).mul(stone.b.mul(2));
  const face=exposed.mul(rut.mul(-.32).add(1)).mul(close);
  const roadBed=mix(bed,paving,face);
  const slope=stone.rg.sub(.5).mul(1.19).mul(face).mul(mask).mul(wet.oneMinus());
  return {
    color:mix(ordinary.color,roadBed,mask),
    wet:ordinary.wet.mul(mask.oneMinus()).add(wet),
    slope:ordinary.slope.mul(mask.oneMinus()).add(slope),
    damp:ordinary.damp.mul(mask.oneMinus()).add(rut.mul(mask).mul(close)),
  };
}
