import * as THREE from 'three/webgpu';
import { lightField } from './LightField';
import { roadSurface } from '../world/Roads';
import {
  Fn, uniform, vec2, vec3, vec4, float, mix, smoothstep, dot, max, pow, exp, normalize, clamp, length, abs, sin,
  positionGeometry, positionLocal, positionWorld, normalWorld, cameraPosition, cameraViewMatrix, vertexColor, texture, time, screenUV,
  mx_noise_float, mx_fractal_noise_float, fog, luminance, attribute, min,
} from 'three/tsl';

/**
 * Frontline's shared look: every lit surface, the sky, the fog and the water read from the uniforms below,
 * so time of day, weather and quality settings change the whole picture from one place.
 */
export const LOOK = {
  /** strength of the painted surface grain (0 = flat vertex colour) */
  detail: uniform(1),
  night: uniform(0),
  worldSpan: uniform(800),
  storm: uniform(0),
  lightning: uniform(0),
  ice: uniform(0),
  /** wind strength on vegetation (weather) and its quality switch */
  wind: uniform(1),
  windOn: uniform(1),
  /** 0 dry … 1 soaked: darker, glossier ground */
  wet: uniform(0),
  /** 0 … 1: snow settling on upward faces */
  snow: uniform(0),
  sunDir: uniform(new THREE.Vector3(-0.55, 0.62, 0.56).normalize()),
  sunCol: uniform(new THREE.Color(0xfff1d6)),
  /** 0 hides the sun disc and halo (overcast) */
  sunVis: uniform(1),
  hor: uniform(new THREE.Color(0xc9d8dc)),
  mid: uniform(new THREE.Color(0x8fb9dc)),
  zen: uniform(new THREE.Color(0x4f86c2)),
  cloudCol: uniform(new THREE.Color(0xffffff)),
  cloudShade: uniform(new THREE.Color(0x9fb0c2)),
  /** 0 clear sky … 1 fully overcast */
  cover: uniform(0.42),
  /** 0 = plain gradient sky (low quality) */
  cloudsOn: uniform(1),
  stars: uniform(0),
  fogCol: uniform(new THREE.Color(0xc9d8dc)),
  fogNear: uniform(120),
  fogFar: uniform(520),
  /** how strongly fog pools in low ground (0 = uniform distance fog) */
  fogHeight: uniform(1),
  fogBase: uniform(0),
  waterCol: uniform(new THREE.Color(0x3c7c8a)),
  waterAlpha: uniform(0.8),
  waterAnim: uniform(1),
  /** colour grade */
  sat: uniform(1.08),
  contrast: uniform(1.06),
  tint: uniform(new THREE.Color(0xffffff)),
  vignette: uniform(0.22),
};

// ---------------------------------------------------------------------------- shared noise texture

/**
 * One tiling 256 x 256 texture of smooth value noise (32 lattice cells across, so one cell is 8 texels). Sampling it
 * costs one texture fetch, against dozens of arithmetic instructions for a procedural 3D gradient noise per pixel;
 * the terrain, the snow cover and the cloud deck all read it. Values are 0..1; `nz()` returns -1..1 like
 * mx_noise_float, with one lattice cell per world unit at frequency 1.
 */
const NOISE_N = 256, NOISE_CELLS = 32;
function makeNoiseTexture() {
  let seed = 0x9e3779b9;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const L = NOISE_CELLS, lat = new Float32Array(L * L * 2);
  for (let i = 0; i < lat.length; i++) lat[i] = rnd();
  const data = new Uint8Array(NOISE_N * NOISE_N * 4), k = NOISE_N / L;
  const sm = (t: number) => t * t * (3 - 2 * t);
  for (let y = 0; y < NOISE_N; y++) for (let x = 0; x < NOISE_N; x++) {
    const fx = x / k, fy = y / k, ix = Math.floor(fx), iy = Math.floor(fy), tx = sm(fx - ix), ty = sm(fy - iy);
    const o = (y * NOISE_N + x) * 4;
    for (let c = 0; c < 2; c++) {
      const g = (i: number, j: number) => lat[(((j % L) + L) % L * L + (((i % L) + L) % L)) * 2 + c];
      const v = (g(ix, iy) * (1 - tx) + g(ix + 1, iy) * tx) * (1 - ty) + (g(ix, iy + 1) * (1 - tx) + g(ix + 1, iy + 1) * tx) * ty;
      data[o + c] = Math.round(v * 255);
    }
    // The blue channel stores planar facets for clouds. Split each lattice
    // square along a diagonal and interpolate within the two triangles.
    const u = fx-ix, v = fy-iy;
    const at = (i:number,j:number) => lat[((j % L)*L + i % L)*2];
    const plane = u+v < 1
      ? (1-u-v)*at(ix,iy) + u*at(ix+1,iy) + v*at(ix,iy+1)
      : (u+v-1)*at(ix+1,iy+1) + (1-u)*at(ix,iy+1) + (1-v)*at(ix+1,iy);
    data[o + 2] = Math.round(plane*255); data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, NOISE_N, NOISE_N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
export const NOISE_TEX = makeNoiseTexture();
/** Smooth noise in -1..1 at 2D point q (one feature per unit); channel 0 or 1 gives two unrelated fields. */
const nz = (q: any, ch: 0 | 1 = 0): any => { const s = (texture(NOISE_TEX, q.div(NOISE_CELLS)) as any); return (ch ? s.g : s.r).mul(2).sub(1); };

const grain = Fn(([p]: [any]) => {
  // two octaves of value noise in object space: broad mottling plus fine grain
  const a = mx_noise_float(p.mul(0.55));
  const b = mx_noise_float(p.mul(2.6).add(17.0));
  return a.mul(0.085).add(b.mul(0.05));
});

function surface(kind: 'actor' | 'world' | 'terrain' | 'foliage') {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0 });
  const base = vertexColor().rgb;
  // BatchedMesh applies each part's world matrix to positionLocal before shading.
  // Sample the original geometry so paint follows the chassis and rotating parts.
  const p = kind === 'actor' ? positionGeometry : kind === 'terrain' ? positionLocal.mul(0.6) : positionLocal;
  // the terrain is by far the largest surface on screen, so its grain comes from the shared noise texture (two fetches)
  const tgrain = kind === 'terrain' ? nz(p.xz.mul(0.55)).mul(0.085).add(nz(p.xz.mul(2.6).add(17.0), 1).mul(0.05)) : null;
  let col: any = base.mul(float(1).add((tgrain ?? grain(p)).mul(LOOK.detail).mul(kind === 'terrain' ? 1.6 : 1)));
  if (kind === 'terrain') {
    // large-scale colour drift so wide open ground never reads as one flat sheet
    // both waves are far longer than the 2.5 m between terrain vertices, so they are worked out per vertex, not per pixel
    const drift = (mx_noise_float(positionLocal.xz.mul(0.018)).mul(0.1).add(mx_noise_float(positionLocal.xz.mul(0.11).add(40.0)).mul(0.06)) as any).toVarying('vDrift').mul(LOOK.detail);
    // Reuse the grain samples for broken patches of sun-dried turf and packed soil.
    const flecks = smoothstep(0.026, 0.045, tgrain!.add(drift.mul(0.3))).mul(LOOK.detail);
    col = col.mul(float(1).add(drift)).mul(vec3(1,1,1).add(vec3(0.13,0.065,-0.055).mul(flecks)));
  }
  if (kind === 'terrain') col = roadSurface(col, LOOK.detail, tgrain!, texture(NOISE_TEX, positionWorld.xz.mul(.33)));
  // Broad moving light pools across the valley. Use world coordinates only
  // on fixed scenery so the colour of a moving actor stays attached to it.
  if (kind !== 'actor') {
    const field = nz(positionWorld.xz.mul(0.031).add(vec2(time.mul(0.015),time.mul(0.006))));
    const shadow = smoothstep(-0.24,0.56,field).mul(LOOK.sunVis).mul(LOOK.cloudsOn);
    col = col.mul(vec3(1).sub(vec3(0.37,0.27,0.12).mul(shadow)));
  }
  if (kind === 'terrain' || kind === 'world') {
    const field: any = texture(lightField,positionWorld.xz.div(LOOK.worldSpan).add(.5));
    if(kind === 'terrain') col = col.mul(float(1).sub(field.r.mul(.56)));
    const dy = field.b.mul(127.5).sub(8).sub(positionWorld.y);
    const flicker = sin(time.mul(13).add(positionWorld.x.mul(.5))).mul(.105)
      .add(sin(time.mul(7)).mul(.13)).mul(field.a).add(1);
    const pool = field.g.mul(flicker).div(dy.mul(dy).mul(.33).add(1));
    const lamplight = vec3(1,.36,.061).mul(pool).mul(LOOK.night.mul(2.3).add(.56))
      .mul(col.add(.056));
    m.emissiveNode = kind === 'world'
      ? lamplight.add(vec3(3.55,1.32,.18).mul(smoothstep(1.55,2.16,base.r)).mul(flicker))
      : lamplight;
  }
  if (kind === 'foliage') {
    // sway grows with height above the plant's own base, so trunks stay planted
    const hgt: any = attribute('position', 'vec3').y;
    const ph: any = positionLocal.x.mul(0.21).add(positionLocal.z.mul(0.17));
    const sway = sin(time.mul(1.7).add(ph)).mul(0.6).add(sin(time.mul(0.63).add(ph.mul(0.37))).mul(0.4));
    const bend = smoothstep(.1,.65,hgt).mul(.035).add(smoothstep(1.35,10,hgt).mul(.25));
    const amp = bend.mul(LOOK.wind).mul(LOOK.windOn);
    // Light transmitted through leaves, concentrated on the sun-facing edges.
    const rim = max(dot(normalize(positionWorld.sub(cameraPosition)), LOOK.sunDir), 0);
    m.emissiveNode = base.mul(LOOK.sunCol).mul(pow(rim,4)).mul(LOOK.sunVis)
      .mul(smoothstep(.18,3,hgt)).mul(.42)
      .add(base.mul(vec3(.13,.17,.2)).mul(LOOK.night.mul(-.79).add(1)));
    m.positionNode = positionLocal.add(vec3(sway.mul(amp), 0, sway.mul(amp).mul(0.55)));
  }
  // Paint and dark leather take a broader highlight than cloth and soil.
  let rough: any = kind === 'actor' ? mix(float(0.56),float(0.87),smoothstep(0.03,0.34,luminance(base))) : float(0.92);
  if (kind !== 'actor') {
    const up = smoothstep(0.55, 0.9, normalWorld.y);
    // rain: darker and glossier where water can sit
    const wetK = LOOK.wet.mul(kind === 'terrain' ? 1 : up.mul(0.6).add(0.4));
    col = col.mul(float(1).sub(wetK.mul(0.28)));
    rough = rough.sub(wetK.mul(kind === 'terrain' ? 0.5 : 0.38));
    // snow settles on upward faces, patchy at the edges
    const patch = nz(positionWorld.xz.mul(0.35)).mul(0.5).add(0.5);
    const snowK = LOOK.snow.mul(up).mul(smoothstep(0.15, 0.6, patch.add(LOOK.snow.mul(0.6))));
    col = mix(col, vec3(0.74, 0.83, 0.98), snowK.mul(kind === 'terrain' ? 0.55 : 0.85));
  } else {
    // The same program works for standalone, instanced and batched actors.
    // Unpainted geometry keeps the luminance-based material above.
    const coat: any = Fn((builder: any) => builder.hasGeometryAttribute('finish')
      ? attribute('finish','vec2') : vec2(0,0))();
    const amount = smoothstep(.01,.2,coat.y);
    rough = mix(rough,abs(coat.x),amount);
    col = col.mul(mix(float(1),coat.y,amount));
    m.metalnessNode = smoothstep(.02,.35,coat.x.negate()).mul(.35);
  }
  m.colorNode = col;
  m.roughnessNode = rough;
  return m;
}

/** Soldiers, vehicles, weapons and anything else that moves. */
export const actorMat = surface('actor');
/** Buildings, props, trees: static world geometry (gets wet and snowed on). */
export const worldMat = surface('world');
export const terrainMat = surface('terrain');
/** Trees, bushes, grass: world surface that also sways in the wind. */
export const foliageMat = surface('foliage');

// ---------------------------------------------------------------------------- sky

/** Sky colour for a view direction: gradient, sun, halo, drifting cloud deck, stars. */
const skyColor = Fn(([dir]: [any]) => {
  const y = dir.y;
  const grad = mix(mix(LOOK.hor, LOOK.mid, smoothstep(0.0, 0.36, y)), LOOK.zen, smoothstep(0.18, 0.85, y));
  const sd = max(dot(dir, LOOK.sunDir), 0);
  // atmospheric scattering, cheaply: a wide warm glow and a tight halo around the sun
  const glow = pow(sd, 6).mul(0.25).add(pow(sd, 46).mul(0.8)).add(pow(sd,280).mul(1.64))
    .mul(LOOK.sunVis).mul(LOOK.night.mul(-.85).add(1));
  let col: any = grad.add(LOOK.sunCol.mul(glow));
  const disc = smoothstep(0.99924, 0.99938, sd).mul(LOOK.sunVis);
  col = mix(col, LOOK.sunCol.mul(3.4).add(.7), disc);
  // stars
  const st = pow(max(nz(dir.xz.div(max(y, 0).add(0.35)).mul(148)), 0), 21).mul(LOOK.stars).mul(smoothstep(0.05, 0.33, y)).mul(1.7);
  col = col.add(st);
  // cloud deck projected on a flat layer overhead
  const uv = dir.xz.div(max(y, 0.0).add(0.12)).mul(1.28).add(vec2(time.mul(0.006), time.mul(0.0025)));
  // three octaves from the shared noise texture, each drifting at its own pace so the deck slowly changes shape
  const facets = (q:any): any => (texture(NOISE_TEX,q.div(NOISE_CELLS)) as any).b.mul(2).sub(1);
  const big = facets(uv.mul(1.3).add(vec2(time.mul(0.0011), 0)));
  const small = facets(uv.mul(3.7).sub(vec2(4, time.mul(0.0019))));
  const detail = facets(uv.mul(7.4).add(vec2(time.mul(0.003), 3.7)));
  const n = big.mul(0.36).add(small.mul(0.125)).add(detail.mul(0.046)).add(0.5);
  const thr = mix(float(0.825), float(0.26), LOOK.cover);
  const dens = smoothstep(thr, thr.add(0.012), n).mul(smoothstep(-0.02, 0.16, y)).mul(LOOK.cloudsOn);
  const lit = mix(LOOK.cloudShade, LOOK.cloudCol, smoothstep(thr.add(0.04), thr.add(0.064), n.add(small.mul(0.1)).add(detail.mul(0.05)))).add(LOOK.sunCol.mul(pow(sd, 10).mul(0.25)).mul(LOOK.sunVis));
  // Bright upper facets and cool bases use the already sampled deck.
  const crest = smoothstep(0.02,0.13,n.sub(thr).add(small.mul(0.05))).mul(LOOK.sunVis);
  const cloudLight = mix(lit.mul(vec3(0.76,0.84,1.0)),lit.mul(vec3(1.18,1.08,0.96)),crest);
  // A broken high veil above the sculpted, lower cumulus banks.
  const veil = LOOK.cover.mul(.9).sub(.18).clamp(.16,.95);
  col = mix(col, cloudLight.mul(LOOK.storm.mul(-.38).add(1)), dens.mul(veil).mul(sd.pow(64).oneMinus()));
  col = col.add(LOOK.lightning.mul(.52));
  // horizon haze
  col = mix(col, LOOK.hor, float(1).sub(smoothstep(-0.02,0.14,y)).mul(0.9));
  return col;
});

export function makeSky() {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false });
  m.colorNode = skyColor(normalize(positionLocal));
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(2480, 40, 20), m);
  // drawn after everything solid: the depth test then skips the sky shader for every pixel the world already covers
  mesh.renderOrder = 10;
  mesh.frustumCulled = false;
  return mesh;
}

// ---------------------------------------------------------------------------- fog

/** Distance fog that pools in low ground and warms towards the sun. */
export function makeFog() {
  const toFrag = positionWorld.sub(cameraPosition);
  const dist = length(toFrag);
  const range = smoothstep(LOOK.fogNear.mul(.5), LOOK.fogFar.mul(1.28), dist);
  const h = max(positionWorld.y.sub(LOOK.fogBase),0);
  const thin = exp(h.mul(-.013)).mul(.49).add(.29);
  const aerial = smoothstep(4,LOOK.fogFar.mul(.7),dist).mul(.145);
  const ray = normalize(toFrag);
  const sd = max(dot(ray, LOOK.sunDir), 0);
  const low = float(1).sub(smoothstep(6,42,h));
  const mist = smoothstep(80,310,dist).mul(low).mul(.06);
  const factor = clamp(range.add(aerial.mul(float(1).sub(range))).mul(mix(float(1), thin, LOOK.fogHeight)).add(mist),0,1);
  // Warm aerial perspective towards the sun, cool slate on the opposite ridge.
  const blue = mix(LOOK.mid,LOOK.hor,low.mul(.15).add(.1));
  const base = mix(LOOK.fogCol, blue, LOOK.fogHeight.mul(.85));
  const shaft = pow(sd,18).mul(.26).add(pow(sd,160).mul(.6)).mul(LOOK.sunVis)
    .mul(LOOK.night.mul(-.87).add(1));
  // Angular streaks appear below a low sun, only through a thickness of air.
  const delta=ray.sub(LOOK.sunDir);
  const across=delta.x.mul(LOOK.sunDir.z).sub(delta.z.mul(LOOK.sunDir.x));
  const fan=across.div(delta.y.abs().add(.1));
  const gaps=sin(fan.mul(24)).add(sin(fan.mul(41))).mul(.38);
  const bloom=pow(sd,12).mul(.25).add(pow(sd,120).mul(.5));
  const shafts=bloom.mul(gaps.mul(.28).add(.72)).mul(LOOK.sunVis)
    .mul(LOOK.night.oneMinus()).mul(LOOK.cloudsOn).mul(smoothstep(5,120,dist));
  const col = base.add(LOOK.sunCol.mul(shaft)).add(LOOK.lightning.mul(.1));
  return fog(mix(col,vec3(1.85,1.67,1.26).mul(LOOK.sunCol),shafts), factor.add(shafts.mul(.56)).clamp(0,1));
}

// ---------------------------------------------------------------------------- water

/**
 * Animated water. `shore` is a height map of the terrain (R = metres above the water line, scaled) used for
 * depth colouring and the foam line where water meets land.
 */
export function makeWater(shore: THREE.Texture | null, worldHalf: number) {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, roughness: 0.12, metalness: 0 });
  const p: any = positionWorld.xz;
  const t: any = time.mul(LOOK.waterAnim);
  const bed: any = shore ? texture(shore,p.div(worldHalf*2).add(.5)) : vec4(1,.5,.5,0);
  const ice = LOOK.ice.mul(smoothstep(.02,.27,bed.r).oneMinus().mul(.25).add(.75));
  const current = bed.gb.mul(2).sub(1);
  const flow = current.mul(t.mul(.78).sin().mul(.46));
  const q = p.sub(flow).sub(vec2(t.mul(.16),t.mul(.65)));
  const wave = (uv:any):any => nz(uv.mul(vec2(.61,1.22)));
  const w1 = wave(q);
  const w2 = nz(p.mul(vec2(1.67,3.35)).add(vec2(t.mul(.36),t.mul(-1.8))).sub(flow),1);
  const chop = ice.oneMinus().mul(LOOK.wet.mul(.028).add(.069)).mul(LOOK.waterAnim);
  const nx = wave(q.add(vec2(.32,0))).sub(w1).add(w2.mul(.35)).mul(chop);
  const nzWave = wave(q.add(vec2(0,.18))).sub(w1).sub(w2.mul(.29)).mul(chop);
  const nW = normalize(vec3(nx.negate(), 1, nzWave.negate()));
  m.normalNode = cameraViewMatrix.transformDirection(nW);
  const view = normalize(cameraPosition.sub(positionWorld));
  const fres = pow(float(1).sub(max(dot(view, nW), 0)), 4);
  // depth: 0 at the shore, 1 in deep water
  const depth = clamp(bed.r, 0, 1);
  const shallow = LOOK.waterCol.mul(1.35).add(vec3(0.055, 0.14, 0.09));
  const body: any = mix(shallow, LOOK.waterCol.mul(0.62), smoothstep(0.0, 0.7, depth));
  const bounce = nW.mul(dot(view,nW).mul(2)).sub(view);
  const skyline = nz(bounce.xz.mul(16)).mul(.07).add(.14);
  const reflectedSky = mix(LOOK.hor, LOOK.mid, smoothstep(.12,.56,bounce.y));
  const sky = mix(vec3(.38,.54,.51).mul(LOOK.mid),reflectedSky,smoothstep(skyline,skyline.add(.05),bounce.y));
  let col: any = mix(body, sky, fres.mul(.54)).add(w2.mul(.014));
  // Broken sunlight on crests, using the existing waves and weather uniforms.
  const reflected = dot(nW, normalize(view.add(LOOK.sunDir)));
  const glint = smoothstep(0.992, 0.999, reflected).mul(smoothstep(-0.2, 0.32, w2)).mul(LOOK.sunVis);
  const ripple = smoothstep(.58,.72,w2.add(w1.mul(.12))).mul(LOOK.waterAnim).mul(ice.oneMinus());
  col = col.add(LOOK.sunCol.mul(glint.mul(0.86))).add(sky.mul(ripple.mul(0.21)));
  // foam where the water meets land, breathing in and out
  const lap = sin(t.mul(1.3).add(w1.mul(6))).mul(0.5).add(0.5);
  const fringe = float(1).sub(smoothstep(0.02, 0.16, depth.add(lap.mul(0.05)))).mul(smoothstep(0.25, 0.6, w2.mul(0.5).add(0.5).add(lap.mul(0.3))));
  const foam = max(fringe,bed.a.mul(smoothstep(.02,.46,w2.add(w1.mul(.51))))).mul(ice.oneMinus());
  col = mix(col, vec3(0.92, 0.95, 0.96), foam.mul(0.75));
  const cracks = nz(p.mul(.46)).abs();
  col = mix(col, vec3(.46,.72,.89).add(cracks.mul(.15)).add(smoothstep(.0,.04,cracks).oneMinus().mul(.22)), ice);
  m.colorNode = col;
  m.emissiveNode = sky.mul(fres.mul(.36).add(.055)).add(LOOK.sunCol.mul(glint).mul(.6));
  m.opacityNode = clamp(mix(LOOK.waterAlpha.mul(0.55), float(0.97), max(fres, smoothstep(0.0, 0.5, depth).mul(LOOK.waterAlpha))).add(foam.mul(0.4)), 0, 1);
  m.roughnessNode = float(0.21).add(foam.mul(0.52)).add(ice.mul(.22));
  return m;
}

// ---------------------------------------------------------------------------- grade

/** Final colour treatment applied to the lit scene before tone mapping. */
export const grade = Fn(([c]: [any]) => {
  const l = luminance(c.rgb);
  let rgb: any = mix(vec3(l), c.rgb, LOOK.sat);
  rgb = rgb.sub(0.18).mul(LOOK.contrast).add(0.18).max(0).mul(LOOK.tint);
  const d = screenUV.sub(0.5);
  const vig = float(1).sub(dot(d, d).mul(LOOK.vignette).mul(1.6));
  return vec4(rgb.mul(vig), c.a);
});

void abs; void vec4;
