import * as THREE from 'three/webgpu';
import {
  Fn, uniform, vec2, vec3, vec4, float, mix, smoothstep, dot, max, pow, exp, normalize, clamp, length, abs, sin,
  positionLocal, positionWorld, normalWorld, cameraPosition, cameraViewMatrix, vertexColor, texture, time, screenUV,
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

const grain = Fn(([p]: [any]) => {
  // two octaves of value noise in object space: broad mottling plus fine grain
  const a = mx_noise_float(p.mul(0.55));
  const b = mx_noise_float(p.mul(2.6).add(17.0));
  return a.mul(0.085).add(b.mul(0.05));
});

function surface(kind: 'actor' | 'world' | 'terrain' | 'foliage') {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0 });
  const base = vertexColor().rgb;
  const p = kind === 'terrain' ? positionLocal.mul(0.6) : positionLocal;
  let col: any = base.mul(float(1).add(grain(p).mul(LOOK.detail).mul(kind === 'terrain' ? 1.6 : 1)));
  if (kind === 'terrain') {
    // large-scale colour drift so wide open ground never reads as one flat sheet
    // both waves are far longer than the 2.5 m between terrain vertices, so they are worked out per vertex, not per pixel
    const drift = (mx_noise_float(positionLocal.xz.mul(0.018)).mul(0.1).add(mx_noise_float(positionLocal.xz.mul(0.11).add(40.0)).mul(0.06)) as any).toVarying('vDrift').mul(LOOK.detail);
    col = col.mul(float(1).add(drift));
  }
  if (kind === 'foliage') {
    // sway grows with height above the plant's own base, so trunks stay planted
    const hgt: any = attribute('position', 'vec3').y;
    const ph: any = positionLocal.x.mul(0.21).add(positionLocal.z.mul(0.17));
    const sway = sin(time.mul(1.7).add(ph)).mul(0.6).add(sin(time.mul(0.63).add(ph.mul(0.37))).mul(0.4));
    const amp = min(max(hgt, 0).mul(0.055), 0.34).mul(LOOK.wind).mul(LOOK.windOn);
    m.positionNode = positionLocal.add(vec3(sway.mul(amp), 0, sway.mul(amp).mul(0.55)));
  }
  let rough: any = float(0.92);
  if (kind !== 'actor') {
    const up = smoothstep(0.55, 0.9, normalWorld.y);
    // rain: darker and glossier where water can sit
    const wetK = LOOK.wet.mul(kind === 'terrain' ? 1 : up.mul(0.6).add(0.4));
    col = col.mul(float(1).sub(wetK.mul(0.28)));
    rough = rough.sub(wetK.mul(kind === 'terrain' ? 0.5 : 0.38));
    // snow settles on upward faces, patchy at the edges
    const patch = mx_noise_float(positionWorld.xz.mul(0.35)).mul(0.5).add(0.5);
    const snowK = LOOK.snow.mul(up).mul(smoothstep(0.15, 0.6, patch.add(LOOK.snow.mul(0.6))));
    col = mix(col, vec3(0.9, 0.93, 0.97), snowK.mul(kind === 'terrain' ? 0.55 : 0.85));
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
  const grad = mix(mix(LOOK.hor, LOOK.mid, smoothstep(0.0, 0.3, y)), LOOK.zen, smoothstep(0.3, 0.9, y));
  const sd = max(dot(dir, LOOK.sunDir), 0);
  // atmospheric scattering, cheaply: a wide warm glow and a tight halo around the sun
  const glow = pow(sd, 6).mul(0.22).add(pow(sd, 48).mul(0.5)).mul(LOOK.sunVis);
  let col: any = grad.add(LOOK.sunCol.mul(glow));
  const disc = smoothstep(0.9992, 0.9996, sd).mul(LOOK.sunVis);
  col = mix(col, LOOK.sunCol.mul(1.6).add(0.4), disc);
  // stars
  const st = pow(max(mx_noise_float(dir.mul(190)), 0), 14).mul(LOOK.stars).mul(smoothstep(0.02, 0.3, y)).mul(6);
  col = col.add(st);
  // cloud deck projected on a flat layer overhead
  const uv = dir.xz.div(max(y, 0.0).add(0.16)).mul(0.9).add(vec2(time.mul(0.006), time.mul(0.0025)));
  const n = mx_fractal_noise_float(vec3(uv, time.mul(0.004)), 4, 2.1, 0.5, 1).mul(0.5).add(0.5);
  const thr = mix(float(0.78), float(0.26), LOOK.cover);
  const dens = smoothstep(thr, thr.add(0.22), n).mul(smoothstep(-0.02, 0.16, y)).mul(LOOK.cloudsOn);
  const lit = mix(LOOK.cloudShade, LOOK.cloudCol, smoothstep(thr.add(0.3), thr, n).mul(0.75).add(0.25)).add(LOOK.sunCol.mul(pow(sd, 10).mul(0.25)).mul(LOOK.sunVis));
  col = mix(col, lit, dens.mul(0.94));
  // horizon haze
  col = mix(col, LOOK.hor, smoothstep(0.1, -0.02, y).mul(0.9));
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
  const thin = exp(max(h, 0).mul(-0.018)).mul(0.55).add(0.45);
  const factor = clamp(range.mul(mix(float(1), thin, LOOK.fogHeight)), 0, 1);
  const sd = max(dot(normalize(toFrag), LOOK.sunDir), 0);
  const col = (LOOK.fogCol as any).add((LOOK.sunCol as any).mul(pow(sd, 8).mul(0.18)).mul(LOOK.sunVis));
  return fog(col, factor);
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
  const shallow = LOOK.waterCol.mul(1.35).add(vec3(0.04, 0.08, 0.06));
  const body = mix(shallow, LOOK.waterCol.mul(0.62), smoothstep(0.0, 0.7, depth));
  const sky = mix(LOOK.hor, LOOK.mid, 0.55);
  let col: any = mix(body, sky, fres.mul(0.7)).add(w2.mul(0.02));
  // foam where the water meets land, breathing in and out
  const lap = sin(t.mul(1.3).add(w1.mul(6))).mul(0.5).add(0.5);
  const foam = smoothstep(0.16, 0.02, depth.add(lap.mul(0.05))).mul(smoothstep(0.25, 0.6, w2.mul(0.5).add(0.5).add(lap.mul(0.3))));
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
