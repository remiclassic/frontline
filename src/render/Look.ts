import * as THREE from 'three/webgpu';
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
  // Broad moving light pools across the valley. Use world coordinates only
  // on fixed scenery so the colour of a moving actor stays attached to it.
  if (kind !== 'actor') {
    const field = nz(positionWorld.xz.mul(0.031).add(vec2(time.mul(0.015),time.mul(0.006))));
    const shadow = smoothstep(-0.24,0.56,field).mul(LOOK.sunVis).mul(LOOK.cloudsOn);
    col = col.mul(vec3(1).sub(vec3(0.37,0.27,0.12).mul(shadow)));
  }
  // Only the lamp glass uses HDR vertex colours in the static world batch.
  if (kind === 'world') m.emissiveNode = vec3(2.2,1.18,0.26).mul(smoothstep(1.55,2.16,base.r));
  if (kind === 'foliage') {
    // sway grows with height above the plant's own base, so trunks stay planted
    const hgt: any = attribute('position', 'vec3').y;
    const ph: any = positionLocal.x.mul(0.21).add(positionLocal.z.mul(0.17));
    const sway = sin(time.mul(1.7).add(ph)).mul(0.6).add(sin(time.mul(0.63).add(ph.mul(0.37))).mul(0.4));
    const amp = min(max(hgt, 0).mul(0.055), 0.34).mul(LOOK.wind).mul(LOOK.windOn);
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
  const glow = pow(sd, 6).mul(0.22).add(pow(sd, 48).mul(0.5)).mul(LOOK.sunVis);
  let col: any = grad.add(LOOK.sunCol.mul(glow));
  const disc = smoothstep(0.9992, 0.9996, sd).mul(LOOK.sunVis);
  col = mix(col, LOOK.sunCol.mul(1.6).add(0.4), disc);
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
  col = mix(col, cloudLight, dens.mul(0.96));
  // horizon haze
  col = mix(col, LOOK.hor, float(1).sub(smoothstep(-0.02,0.14,y)).mul(0.9));
  return col;
});

export function makeSky() {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false });
  m.colorNode = skyColor(normalize(positionLocal));
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 18), m);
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
  const range = smoothstep(LOOK.fogNear, LOOK.fogFar, dist);
  // thinner above the valley floor: mountains keep their outline
  const h = positionWorld.y.sub(LOOK.fogBase);
  const thin = exp(max(h, 0).mul(-0.021)).mul(0.78).add(0.22);
  const aerial = smoothstep(15.0,LOOK.fogFar.mul(0.55),dist).mul(0.19).mul(LOOK.sunVis);
  const factor = clamp(range.add(aerial.mul(float(1).sub(range))).mul(mix(float(1), thin, LOOK.fogHeight)), 0, 1);
  const sd = max(dot(normalize(toFrag), LOOK.sunDir), 0);
  const col = (LOOK.fogCol as any).add((LOOK.sunCol as any).mul(pow(sd, 8).mul(0.18)).mul(LOOK.sunVis));
  return fog(mix(col,LOOK.mid,aerial.mul(float(1).sub(range)).mul(2.8)), factor);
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
  const w1 = mx_noise_float(vec3(p.mul(0.35).add(vec2(t.mul(0.35), t.mul(0.12))), t.mul(0.4)));
  const w2 = mx_noise_float(vec3(p.mul(1.3).sub(vec2(t.mul(0.5), t.mul(0.3))), t.mul(0.7)));
  const eps = 0.35;
  const w1x = mx_noise_float(vec3(p.add(vec2(eps, 0)).mul(0.35).add(vec2(t.mul(0.35), t.mul(0.12))), t.mul(0.4)));
  const w1z = mx_noise_float(vec3(p.add(vec2(0, eps)).mul(0.35).add(vec2(t.mul(0.35), t.mul(0.12))), t.mul(0.4)));
  const nx = w1x.sub(w1).mul(1.1).add(w2.mul(0.06)), nz = w1z.sub(w1).mul(1.1).sub(w2.mul(0.06));
  const nW = normalize(vec3(nx.negate(), 1, nz.negate()));
  m.normalNode = cameraViewMatrix.transformDirection(nW);
  const view = normalize(cameraPosition.sub(positionWorld));
  const fres = pow(float(1).sub(max(dot(view, nW), 0)), 4);
  // depth: 0 at the shore, 1 in deep water
  const depth = shore ? clamp((texture(shore, (p as any).div(worldHalf * 2).add(0.5)) as any).r, 0, 1) : float(1);
  const shallow = LOOK.waterCol.mul(1.35).add(vec3(0.055, 0.14, 0.09));
  const body = mix(shallow, LOOK.waterCol.mul(0.62), smoothstep(0.0, 0.7, depth));
  const sky = mix(LOOK.hor, LOOK.mid, 0.55);
  let col: any = mix(body, sky, fres.mul(0.7)).add(w2.mul(0.02));
  // Broken sunlight on crests, using the existing waves and weather uniforms.
  const reflected = dot(nW, normalize(view.add(LOOK.sunDir)));
  const glint = smoothstep(0.992, 0.999, reflected).mul(smoothstep(-0.2, 0.32, w2)).mul(LOOK.sunVis);
  const ripple = smoothstep(0.41,0.49,w2.add(w1.mul(0.22))).mul(LOOK.waterAnim);
  col = col.add(LOOK.sunCol.mul(glint.mul(0.86))).add(sky.mul(ripple.mul(0.21)));
  // foam where the water meets land, breathing in and out
  const lap = sin(t.mul(1.3).add(w1.mul(6))).mul(0.5).add(0.5);
  const foam = float(1).sub(smoothstep(0.02, 0.16, depth.add(lap.mul(0.05)))).mul(smoothstep(0.25, 0.6, w2.mul(0.5).add(0.5).add(lap.mul(0.3))));
  col = mix(col, vec3(0.92, 0.95, 0.96), foam.mul(0.75));
  m.colorNode = col;
  m.opacityNode = clamp(mix(LOOK.waterAlpha.mul(0.55), float(0.97), max(fres, smoothstep(0.0, 0.5, depth).mul(LOOK.waterAlpha))).add(foam.mul(0.4)), 0, 1);
  m.roughnessNode = float(0.1).add(foam.mul(0.6));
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
