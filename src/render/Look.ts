import { lab, living } from './LivingWorld';
import { streetMotion, windPlants } from './Wind';
import * as THREE from 'three/webgpu';
import { lightField } from './LightField';
import { pilgrimStone } from './PilgrimStone';
import { canopyMask } from './CanopyMask';
import { roadSurface, pilgrimSurface } from '../world/Roads';
import {
  floor, fract, Fn, uniform, renderGroup, vec2, vec3, vec4, float, mix, smoothstep, dot, max, pow, normalize, clamp, length, abs, sin,
  positionGeometry, positionLocal, positionWorld, normalGeometry, normalWorld, cameraPosition, cameraViewMatrix, vertexColor, texture, time, screenUV,
  mx_noise_float, fog, luminance, attribute, min, varying,
} from 'three/tsl';

/**
 * Frontline's shared look: every lit surface, the sky, the fog and the water read from the uniforms below,
 * so time of day, weather and quality settings change the whole picture from one place.
 */
export const LOOK = {
  /** Fine details such as paving, canopy openings and highlights. */
  detail: uniform(1),
  /** Soil moisture, wind scour, frost and masonry from the active landscape. */
  ground: uniform(new THREE.Vector4(.38,0,0,0)),
  night: uniform(0),
  winterCity: uniform(0),
  worldSpan: uniform(800),
  storm: uniform(0),
  lightning: uniform(0),
  ice: uniform(0),
  /** wind strength on vegetation (weather) and its quality switch */
  wind: uniform(1),
  windOn: uniform(1),
  breeze: uniform(0),
  meadowTime: uniform(0),
  gust: uniform(0),
  walker: uniform(new THREE.Vector3(0,-999,0)),
  // World-space centre, wave radius, strength.
  bloomWave: uniform(new THREE.Vector4(0,0,0,0)),
  bloomTint: uniform(new THREE.Color(0x67ffdb)),
  crossing: uniform(0),
  flight: uniform(new THREE.Vector4(0,0,0,0)),
  // Projected centre of the leading ray and travel direction.
  rayShadow: uniform(new THREE.Vector4(0,0,1,0)),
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
  polarLight: uniform(new THREE.Color(0)),
  fogCol: uniform(new THREE.Color(0xc9d8dc)),
  fogNear: uniform(120),
  fogFar: uniform(520),
  aerial: uniform(.12),
  /** how strongly fog pools in low ground (0 = uniform distance fog) */
  fogHeight: uniform(1),
  fogBase: uniform(0),
  waterCol: uniform(new THREE.Color(0x3c7c8a)),
  waterAlpha: uniform(0.8),
  waterAnim: uniform(1),
  submerged: uniform(0),
  /** colour grade */
  sat: uniform(1.08),
  contrast: uniform(1.06),
  tint: uniform(new THREE.Color(0xffffff)),
  vignette: uniform(0.22),
};
// Scene-wide values change once per render. Keep them out of the per-object
// buffer so WebGL instanced props get the same fog as the terrain.
for (const value of Object.values(LOOK)) value.setGroup(renderGroup);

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
    data[o + 2] = Math.round(plane*255);
    // The spare channel holds sparse stellar magnitudes. Linear filtering
    // and mipmaps keep the smallest stars stable when the view turns.
    data[o + 3] = rnd() < .0022 ? 25 + Math.floor(230 * rnd() ** 3) : 0;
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

/** Face-aligned planar coordinates. Choose the plane at each vertex of
 * flat-shaded scenery so oblique masonry never stretches into streaks. */
function faceUV(p:any) {
  const n=normalGeometry.abs();
  const wall=vec2(n.x.greaterThan(n.z).select(p.z,p.x),p.y);
  return varying(n.y.greaterThan(max(n.x,n.z)).select(p.xz,wall));
}

/** Keep the joints between stone blocks on the wall as it moves. All
 * other sections retain their own flat colours, including the wood trim. */
function sectionSurface() {
  const m=new THREE.MeshLambertNodeMaterial();
  const size:any=attribute('sectionSize','vec4');
  const uv=faceUV(positionGeometry.mul(size.xyz));
  const stone=texture(pilgrimStone(),uv.yx.mul(.16));
  const textureValue=stone.b.sub(.5).mul(1.76).mul(size.w.max(0));
  const local=smoothstep(16,68,length(positionWorld.sub(cameraPosition))).oneMinus().mul(LOOK.detail);
  const occlusion=smoothstep(-.48,-.17,positionGeometry.y).mul(.21).add(.79);
  const face=textureValue.mul(local).add(1).mul(occlusion).mul(LOOK.wet.mul(-.19).add(1));
  m.colorNode=vec3(face).add(vec3(.64,.77,1).mul(LOOK.snow).mul(smoothstep(.55,.96,normalWorld.y)));
  return m;
}
export const sectionMat=sectionSurface();

/** Independent venues keep their own lights and painted vertex colours. */
export const venueMat=new THREE.MeshStandardNodeMaterial({vertexColors:true,roughness:.83});

let plainActorColor: THREE.MeshStandardNodeMaterial['colorNode'] = null;
function surface(kind: 'actor' | 'world' | 'terrain' | 'foliage', market=false, dressed=false, tree=false) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0 });
  m.userData.celSurface = kind;
  const base = vertexColor().rgb;
  // BatchedMesh applies each part's world matrix to positionLocal before shading.
  // Sample the original geometry so paint follows the chassis and rotating parts.
  let col:any=kind==='actor' ? base.mul(grain(positionGeometry).mul(LOOK.detail).add(1)) : base;
  let finish:any;
  if(dressed){
    // Project a staggered stone bond only onto pale, masonry-coloured faces.
    // WorldBuilder merges these fixed batches in world space. Moving parts
    // keep their own finish, so the texture cannot slide across a lift.
    const p=positionGeometry,n=normalGeometry;
    const wall=vec2(mix(p.x,p.z,smoothstep(.4,.75,abs(n.x))),p.y);
    const uv=mix(wall,p.xz,smoothstep(.56,.85,abs(n.y))).mul(vec2(.58,1.07));
    const tile=vec2(uv.x.add(fract(floor(uv.y).mul(.5))),uv.y);
    const border=abs(fract(tile).sub(.5));
    const bevel=max(border.x,border.y);
    const lightness=luminance(base);
    const stone=smoothstep(.18,.47,lightness).mul(smoothstep(.36,.69,max(base.r,base.b).sub(min(base.g,base.b))).oneMinus());
    const band=smoothstep(62,140,length(positionWorld.sub(cameraPosition))).oneMinus();
    const edge=smoothstep(.445,.487,bevel).mul(-.24).add(smoothstep(.407,.448,bevel).mul(.061));
    const blocks=nz(floor(tile).mul(5.2)).mul(.13);
    const tone=nz(uv.mul(1.6)).mul(.085).add(nz(uv.mul(11),1).mul(.052));
    // Separate ochre alloys from brown timber and unsaturated stone.
    const brass=smoothstep(.35,.69,base.r).mul(smoothstep(.085,.22,base.g.sub(base.b)))
      .mul(smoothstep(.18,.39,base.r.sub(base.b))).mul(smoothstep(.13,.38,base.b).oneMinus());
    const wood=smoothstep(.04,.21,base.r.sub(base.g)).mul(smoothstep(.42,.7,base.r).oneMinus());
    const knots=nz(uv.mul(vec2(.92,2.6)),1);
    const fibres=sin(uv.y.mul(93).add(knots.mul(8)).add(tone.mul(5))).mul(.102).mul(wood);
    const eroded=edge.mul(1.47).add(blocks.mul(1.48)).mul(stone);
    const fine=band.mul(smoothstep(13,38,length(positionWorld.sub(cameraPosition))).oneMinus());
    col=col.mul(eroded.add(tone.mul(1.5)).mul(band).add(fibres.mul(fine)).add(1));
    const mortar=smoothstep(.42,.49,bevel).mul(stone).mul(band);
    const grain=nz(uv.mul(27)).mul(.042).mul(fine);
    const slope=vec2(fract(tile).sub(.5)).mul(mortar).mul(.48);
    const flat=smoothstep(.5,.85,abs(n.y)),axis=smoothstep(.4,.75,abs(n.x));
    const offset=mix(vec3(slope.x.mul(axis.oneMinus()),slope.y,slope.x.mul(axis)),vec3(slope.x,0,slope.y),flat);
    m.normalNode=cameraViewMatrix.transformDirection(normalize(normalWorld.add(offset).add(vec3(grain,grain.mul(.47),grain.negate()))));
    finish=brass.mul(smoothstep(1.01,1.6,base.r).oneMinus());
    m.metalnessNode=finish.mul(.48);
  }
  let pools, damp;
  if (kind === 'terrain') {
    // Broad shifts in the painted ground colour. Only the road shape uses
    // finer variation, leaving turf, snow, sand and cliff faces clean.
    const drift=varying(mx_noise_float(positionLocal.xz.mul(.024)).mul(.088));
    col=base.mul(drift.mul(LOOK.detail).add(1));
    const verge=nz(positionWorld.xz.mul(.33)).mul(.085);
    const ordinary=roadSurface(col,LOOK.detail,verge,NOISE_TEX,LOOK.ground,LOOK.wet);
    const street=market ? pilgrimSurface(col,ordinary,verge,NOISE_TEX,LOOK.detail) : ordinary;
    col=street.color;
    pools=street.wet;
    damp=street.damp;
    m.normalNode=cameraViewMatrix.transformDirection(normalWorld.add(vec3(street.slope.x,0,street.slope.y)));
  }
  // Broad moving light pools across the valley. Use world coordinates only
  // on fixed scenery so the colour of a moving actor stays attached to it.
  if (kind !== 'actor') {
    const field = nz(positionWorld.xz.mul(.024).sub(vec2(.054,.022).mul(LOOK.breeze)));
    const shadow = smoothstep(-.26,.51,field).mul(LOOK.sunVis).mul(LOOK.cloudsOn).mul(LOOK.night.oneMinus());
    col = col.mul(vec3(1).sub(vec3(.5,.33,.095).mul(shadow)));
    // A broad umbra with swept-back wing tips. No shadow-map expansion.
    const d = positionWorld.xz.sub(LOOK.rayShadow.xy);
    const forward = dot(d,LOOK.rayShadow.zw);
    const wing = d.x.mul(LOOK.rayShadow.w).sub(d.y.mul(LOOK.rayShadow.z)).abs().mul(.017);
    const tail = forward.add(wing.mul(wing).mul(19)).mul(.04);
    const shade = smoothstep(.26,1.3,tail.mul(tail).add(wing.mul(wing))).oneMinus();
    col = col.mul(varying(shade.mul(LOOK.crossing).mul(LOOK.sunVis).mul(-.51).add(1)));
  }
  const waveDist = length(positionWorld.xz.sub(LOOK.bloomWave.xy)).sub(LOOK.bloomWave.z).abs();
  const wave = varying(smoothstep(1,14,waveDist).oneMinus().mul(LOOK.bloomWave.w));
  if (kind === 'terrain' || kind === 'world') {
    const field: any = texture(lightField,positionWorld.xz.div(LOOK.worldSpan).add(.5));
    if(kind === 'terrain') col = col.mul(float(1).sub(field.r.mul(.78)));
    const dy = field.b.mul(127.5).sub(8).sub(positionWorld.y);
    let flicker = sin(time.mul(13).add(positionWorld.x.mul(.5))).mul(.105)
      .add(sin(time.mul(7)).mul(.13)).mul(field.a).add(1);
    if (lab) {
      const pulse = sin(living.clock.mul(5.3).add(positionWorld.z.mul(.83)).add(positionWorld.x.mul(.41)));
      flicker = flicker.add(pulse.mul(.062).mul(living.animate).mul(field.a));
    }
    const pool = field.g.mul(flicker).div(dy.mul(dy).mul(.33).add(1));
    const plant = smoothstep(.0,.083,field.a).oneMinus();
    const cool = vec3(.065,.66,1).mul(LOOK.night).mul(LOOK.detail).mul(.85);
    const warm = vec3(1,.36,.061).mul(LOOK.night.mul(2.3).add(.56));
    const lamplight = mix(warm,cool,plant).mul(pool).mul(col.add(.056));
    const radiance = LOOK.bloomTint.mul(wave);
    // A sun-facing bevel at grazing angles on the faceted rock silhouettes.
    const view = normalize(cameraPosition.sub(positionWorld));
    const edge = smoothstep(.04,.49,dot(normalWorld,view).abs()).oneMinus();
    const gold = varying(edge.mul(dot(normalWorld,LOOK.sunDir).max(0)).mul(LOOK.sunVis)
      .mul(LOOK.detail).mul(LOOK.night.oneMinus()).mul(.15));
    let reflection:any=vec3(0);
    if(pools) {
      // A grazing view catches the bright sky between ridges of wet earth.
      const bounce=vec3(view.x.negate(),view.y,view.z.negate());
      const glint=max(dot(bounce,LOOK.sunDir),0).pow(64).mul(LOOK.sunVis);
      const water=mix(LOOK.hor,LOOK.mid,smoothstep(.035,.36,bounce.y));
      reflection=water.mul(dot(view,normalWorld).abs().oneMinus().pow(2).mul(.69).add(.12))
        .add(LOOK.sunCol.mul(glint.mul(.39))).mul(pools);
    }
    m.emissiveNode = kind === 'world'
      ? lamplight.add(vec3(3.55,1.32,.18).mul(smoothstep(1.55,2.16,base.r)).mul(flicker)
          .mul(LOOK.night.mul(.36).add(.64)))
        .add(vec3(1,.58,.21).mul(LOOK.sunCol).mul(gold))
        .add(radiance.mul(smoothstep(.48,1.42,max(base.g,base.b))))
      : lamplight.add(radiance.mul(.14)).add(reflection);
  }
  if (kind === 'foliage') {
    // sway grows with height above the plant's own base, so trunks stay planted
    const hgt: any = attribute('position', 'vec3').y;
    const ph: any = positionLocal.x.mul(0.21).add(positionLocal.z.mul(0.17));
    const sweep = sin(ph.mul(.66).sub(LOOK.breeze.mul(1.37)));
    const gust = smoothstep(.14,.95,sweep).mul(LOOK.gust);
    const sway = sin(LOOK.breeze.mul(1.7).add(ph)).mul(.5).add(sweep.mul(.4)).add(gust.mul(.88));
    const bend = smoothstep(.1,.65,hgt).mul(.035).add(smoothstep(1.35,10,hgt).mul(.25));
    const blade = smoothstep(.025,.39,hgt).mul(smoothstep(.68,1.85,hgt).oneMinus());
    const amp = bend.add(blade.mul(gust).mul(.097)).mul(LOOK.wind).mul(LOOK.windOn);
    // Push leaves away from the character's feet. The camera can be well
    // behind the actor in third person, so use the actual walker position.
    const away = positionLocal.sub(LOOK.walker);
    const touch = smoothstep(.04,1.87,dot(away,away)).oneMinus().mul(blade).mul(LOOK.windOn);
    // Light transmitted through leaves, concentrated on the sun-facing edges.
    const rim = max(dot(normalize(positionWorld.sub(cameraPosition)), LOOK.sunDir), 0);
    const coverage=texture(canopyMask(),faceUV(positionGeometry).mul(.43)).r;
    const near=smoothstep(8,34,length(positionWorld.sub(cameraPosition))).oneMinus().mul(LOOK.detail);
    const leaf=smoothstep(.013,.106,base.g.sub(base.b));
    const canopy=smoothstep(.51,1.37,hgt);
    // Cut small gaps between nearby sprays. Close them as the texture
    // filters down, keeping distant trees, bare wood and blossoms solid.
    const green=smoothstep(.002,.025,base.g.sub(base.r).add(.014)).mul(smoothstep(.015,.06,base.g));
    // Copper and gold leaves have much less blue pigment than pale bark.
    // Keep gaps between those leaves as the woodland turns in autumn.
    const copper=smoothstep(.16,.28,base.r.sub(base.b.mul(5)));
    // Tree crowns use modeled negative space. The grass cutout perforates their solid leaf banks.
    if(!tree) m.maskNode=coverage.greaterThan(near.mul(canopy).mul(max(green,copper)).mul(.31).sub(.21));
    const lit=leaf.mul(LOOK.detail).mul(smoothstep(.02,.66,hgt)).mul(LOOK.sunVis).mul(LOOK.night.oneMinus());
    // Only the tips of pendulous flowers and the fig's seed lanterns
    // are painted with HDR blue. Compute their evening glow per vertex.
    const bloom = varying(smoothstep(1.3,2.24,base.b).mul(LOOK.night).mul(.79));
    m.emissiveNode = base.mul(LOOK.sunCol).mul(pow(rim,4)).mul(LOOK.sunVis)
      .mul(smoothstep(.18,3,hgt)).mul(.42)
      .add(base.mul(vec3(.64,.44,.11)).mul(lit).mul(rim.mul(.83).add(.17)))
      .add(base.mul(vec3(.13,.17,.2)).mul(LOOK.night.mul(-.79).add(1)))
      .add(base.mul(bloom))
      .add(LOOK.bloomTint.mul(wave).mul(smoothstep(.1,.94,max(base.b,base.r)).mul(1.65).add(.085)));
    const press = vec3(away.x.mul(.69),hgt.mul(-.48),away.z.mul(.69)).mul(touch);
    const original = positionLocal.add(vec3(sway.mul(amp), 0, sway.mul(amp).mul(.55))).add(press);
    if(tree){
      // The instance transform supplies world-space phase. Only canopy tips
      // pick up the fast ripple. Boots never push a woody stem aside.
      const weights=attribute('treeMotion','vec2');
      const distance=length(positionLocal.sub(cameraPosition));
      const fade=smoothstep(40,115,distance).oneMinus();
      const ripple=sin(ph.mul(8).add(LOOK.breeze.mul(5))).mul(weights.y)
        .mul(LOOK.detail).mul(.024).mul(smoothstep(14,40,distance).oneMinus());
      const drift=sway.mul(weights.x).mul(.23).add(ripple).mul(fade).mul(LOOK.wind).mul(LOOK.windOn);
      const normal=positionLocal.add(vec3(drift,ripple.mul(drift),drift.mul(.45)));
      m.positionNode=lab?windPlants(normal,press,weights):normal;
    } else m.positionNode = lab ? windPlants(original, press) : original;
  }
  // Paint and dark leather take a broader highlight than cloth and soil.
  let rough: any = kind === 'actor' ? mix(float(0.56),float(0.87),smoothstep(0.03,0.34,luminance(base))) : float(0.92);
  if (kind !== 'actor') {
    const up = smoothstep(0.55, 0.9, normalWorld.y);
    if(kind==='world'){
      // Keep soffits and lintels legible without a shadow map. A surface
      // facing straight down gets less diffuse sky bounce than a wall.
      const underside=varying(smoothstep(.08,.92,normalWorld.y.negate()));
      col=col.mul(underside.mul(-.32).add(1));
      rough=rough.sub(varying(smoothstep(.03,.56,luminance(base))).mul(.1));
    }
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
    const paint = mix(float(1),coat.y,amount);
    plainActorColor = base.mul(paint);
    col = col.mul(paint);
    m.metalnessNode = smoothstep(.02,.35,coat.x.negate()).mul(.35);
  }
  if(pools && damp) rough=mix(rough.sub(damp.mul(.22)).max(.31),float(.31),pools);
  if(kind==='terrain'){
    // Refracted light gathers along the intersections of two moving wave fields.
    const t=time.mul(LOOK.waterAnim);
    const uv=positionWorld.xz.add(LOOK.sunDir.xz.mul(positionWorld.y));
    const a=nz(uv.mul(1.64).add(vec2(t.mul(.29),t.mul(.58))));
    const b=nz(uv.mul(2.16).sub(vec2(t.mul(.47),t.mul(.22))),1);
    const line=smoothstep(.012,.14,a.add(b.mul(.58)).abs()).oneMinus();
    const light=line.mul(LOOK.submerged).mul(LOOK.sunVis).mul(LOOK.night.oneMinus())
      .mul(smoothstep(0,.6,positionWorld.y.negate()));
    col=col.add(vec3(.26,.49,.36).mul(light));
  }
  m.colorNode = col;
  m.roughnessNode = dressed?mix(rough,float(.34),finish):rough;
  return m;
}

/** Soldiers, vehicles, weapons and anything else that moves. */
export const actorMat = surface('actor');
/** Skip compiling two 3D noise samples per actor variant when their weight is zero.
 * Apply to derived materials too, including the hero, face and indoor props.
 * Never replace custom colour graphs. */
export function syncActorPaint(material: THREE.NodeMaterial) {
  if (material.colorNode !== actorMat.colorNode && material.colorNode !== plainActorColor) return;
  const color = LOOK.detail.value === 0 ? plainActorColor : actorMat.colorNode;
  if (material.colorNode === color) return;
  material.colorNode = color;
  material.needsUpdate = true;
}
/** Buildings, props, trees: static world geometry (gets wet and snowed on). */
export const worldMat = surface('world');
let streetArt: THREE.MeshStandardNodeMaterial | undefined;
export function streetMaterial() {
  if (streetArt) return streetArt;
  const m = streetArt = worldMat.clone();
  m.positionNode = streetMotion();
  const tag = attribute('streetDetail','float');
  const stone = varying(tag.greaterThan(4).select(tag.sub(5),0));
  m.colorNode = (worldMat.colorNode as THREE.Node<'vec3'>).mul(stone.mul(living.detail).add(1));
  return m;
}
export const atlasStone = surface('world',false,true);
export const terrainMat = surface('terrain');
let hillside: THREE.MeshStandardNodeMaterial | undefined;
export function meadowTerrain(){
  if(hillside) return hillside;
  const m=hillside=terrainMat.clone();
  // Begin under the thinning grass and finish before the last tufts disappear.
  const distance=length(positionLocal.sub(cameraPosition));
  const tint=attribute('meadowTint','vec3').mul(smoothstep(10,48,distance));
  m.colorNode=(terrainMat.colorNode as THREE.Node<'vec3'>).mul(varying(tint.add(1)));
  return m;
}
let street: THREE.MeshStandardNodeMaterial | undefined;
export const marketTerrain = () => street ??= surface('terrain',true);
/** Trees, bushes, grass: world surface that also sways in the wind. */
export const foliageMat = surface('foliage');
let meadowArt: THREE.MeshStandardNodeMaterial | undefined;
export function meadowMaterial(){
  if(meadowArt) return meadowArt;
  const m=meadowArt=foliageMat.clone();
  // Move the crest across tuft boundaries. The base shader still handles footsteps.
  const x=positionLocal.x, z=positionLocal.z;
  const phase=x.mul(1.18).add(z.mul(.62)).add(sin(z.mul(1.38).add(x.mul(.21))))
    .sub(LOOK.meadowTime.mul(2.35));
  const crest=sin(phase).mul(.5).add(.5);
  const strength=LOOK.windOn.mul(LOOK.wind.clamp(0,1.35)).mul(living.grass);
  const tip=positionGeometry.y.max(0).mul(2.65).min(1);
  const bend=tip.mul(tip).mul(crest.mul(.25).add(.045)).mul(strength);
  // Evaluate against the live camera, even between vegetation buffer updates.
  const ranges=attribute('meadowRanges','vec2');
  const fill=attribute('meadowFill','float');
  const distance=length(positionLocal.sub(cameraPosition));
  const fine=smoothstep(ranges.x.mul(.46),ranges.x,distance).mul(fill);
  const distant=smoothstep(ranges.y.mul(.68),ranges.y,distance);
  const sink=max(fine,distant).mul(.86);
  m.positionNode=(foliageMat.positionNode as THREE.Node<'vec3'>)
    .add(vec3(bend,bend.mul(-.24).sub(sink),bend.mul(.32)));
  const glint=varying(crest.mul(crest).mul(tip).mul(strength).mul(LOOK.sunVis));
  m.colorNode=(foliageMat.colorNode as THREE.Node<'vec3'>)
    .mul(vec3(.54,.38,.13).mul(glint).add(1));
  return m;
}
export const treeMat = surface('foliage',false,false,true);

// ---------------------------------------------------------------------------- sky

/** Sky colour for a view direction: gradient, sun, halo, drifting cloud deck, stars. */
const skyColor = Fn(([dir]: [any]) => {
  const y = dir.y;
  const grad = mix(mix(LOOK.hor, LOOK.mid, smoothstep(0.0, .32, y)), LOOK.zen, smoothstep(.13, .76, y));
  const sd = max(dot(dir, LOOK.sunDir), 0);
  // atmospheric scattering, cheaply: a wide warm glow and a tight halo around the sun
  const glow = pow(sd, 6).mul(.34).add(pow(sd, 46).mul(.76)).add(pow(sd,280).mul(1.07))
    .mul(LOOK.sunVis).mul(LOOK.night.mul(-.82).add(1));
  let col: any = grad.add(LOOK.sunCol.mul(glow));
  const lunar = smoothstep(.62,.96,LOOK.night);
  // Fade the solar disc completely before revealing the larger lunar disc.
  const disc = smoothstep(0.99924, 0.99938, sd).mul(LOOK.sunVis).mul(smoothstep(.42,.62,LOOK.night).oneMinus());
  col = mix(col, LOOK.sunCol.mul(5.6).add(1.8), disc);
  // Stereographic projection keeps pinpoints round down to the horizon.
  const stars = texture(NOISE_TEX, dir.xz.div(max(y, 0).add(1)).mul(3.4));
  const st = stars.a.mul(LOOK.stars).mul(smoothstep(.06, .34, y)).mul(1.85);
  col = col.add(st);
  // The moon follows the actual light direction. Cut a tilted crescent
  // out of the disk, leaving cool reflected light on the shadowed face.
  const arc = dir.x.mul(LOOK.sunDir.z).sub(dir.z.mul(LOOK.sunDir.x)).mul(.053)
    .add(y.sub(LOOK.sunDir.y).mul(.021));
  const edge = smoothstep(.9961,.99632,sd);
  const litFace = smoothstep(.997,.99746,sd.add(arc)).oneMinus();
  const moon = mix(vec3(.049,.069,.17),vec3(2.15,3.12,3.63),litFace)
    .mul(stars.r.mul(.44).add(.82));
  col = mix(col,moon,edge.mul(lunar).mul(LOOK.sunVis));
  // cloud deck projected on a flat layer overhead
  const uv = dir.xz.div(max(y, 0.0).add(0.12)).mul(1.28).add(vec2(time.mul(0.006), time.mul(0.0025)));
  // three octaves from the shared noise texture, each drifting at its own pace so the deck slowly changes shape
  // The city's low ceiling uses the smooth noise channels of the same
  // three taps. Leave the faceted deck in place for the other maps.
  const facets = (q:any): any => {
    const texel:any=texture(NOISE_TEX,q.div(NOISE_CELLS));
    return mix(texel.b,texel.r,LOOK.winterCity).mul(2).sub(1);
  };
  const big = facets(uv.mul(1.3).add(vec2(time.mul(0.0011), 0)));
  const small = facets(uv.mul(3.7).sub(vec2(4, time.mul(0.0019))));
  const detail = facets(uv.mul(7.4).add(vec2(time.mul(0.003), 3.7)));
  const n = big.mul(0.36).add(small.mul(0.125)).add(detail.mul(0.046)).add(0.5);
  const thr = mix(float(0.825), float(0.26), LOOK.cover);
  const dens = smoothstep(thr.sub(.045), thr.add(.098), n).mul(smoothstep(-0.02, 0.16, y)).mul(LOOK.cloudsOn);
  const lit = mix(LOOK.cloudShade, LOOK.cloudCol, smoothstep(thr, thr.add(.17), n.add(small.mul(.1)).add(detail.mul(.05)))).add(LOOK.sunCol.mul(pow(sd, 10).mul(.25)).mul(LOOK.sunVis));
  // Bright upper facets and cool bases use the already sampled deck.
  const crest = smoothstep(0.02,0.13,n.sub(thr).add(small.mul(0.05))).mul(LOOK.sunVis);
  const cloudLight = mix(lit.mul(vec3(0.76,0.84,1.0)),lit.mul(vec3(1.18,1.08,0.96)),crest);
  // A broken high veil above the sculpted, lower cumulus banks.
  const veil = LOOK.cover.mul(.74).sub(.14).clamp(.16,.75);
  const ceiling=smoothstep(.045,.44,n.add(small.mul(.065))).mul(.64).add(.27)
    .mul(smoothstep(-.01,.22,y)).mul(LOOK.cloudsOn);
  const snowLight=mix(LOOK.cloudShade,LOOK.cloudCol,smoothstep(.08,.86,n.add(small.mul(.14)).add(detail.mul(.08))))
    .add(LOOK.sunCol.mul(pow(sd,12)).mul(.34).mul(LOOK.sunVis));
  const light=mix(cloudLight,snowLight,LOOK.winterCity).mul(LOOK.storm.mul(-.38).add(1));
  col = mix(col, light, mix(dens.mul(veil),ceiling,LOOK.winterCity).mul(sd.pow(64).mul(LOOK.sunVis).oneMinus()));
  // Frayed bands of reflected firelight under the city cloud deck.
  // The veil and the moon share the existing noise and sky samples.
  const afterglow = smoothstep(.013,.15,y).mul(smoothstep(.14,.43,y).oneMinus())
    .mul(smoothstep(.23,.81,n.add(small.mul(.18)))).mul(LOOK.night).mul(LOOK.winterCity);
  col = col.add(vec3(.132,.051,.024).mul(afterglow))
    .add(vec3(.072,.16,.18).mul(pow(sd,18)).mul(LOOK.night).mul(LOOK.sunVis).mul(LOOK.winterCity));
  col = col.add(LOOK.lightning.mul(vec3(.37,.45,.79)));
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

/** Layer the foothills before the horizon, while keeping the foreground
 * clear. Use the map's relief for the inversion and preserve the far range
 * used by culling. No depth pass, extra texture reads or ray marching. */
export function makeFog() {
  const toFrag = positionWorld.sub(cameraPosition);
  const dist = length(toFrag);
  const start = min(LOOK.fogNear.mul(.28), LOOK.fogFar.mul(.45));
  const range = smoothstep(start, LOOK.fogFar.mul(1.08), dist);
  const h = positionWorld.y.sub(LOOK.fogBase);
  const low = smoothstep(-6, 18, h).oneMinus();
  const peaks = smoothstep(6, 76, h).mul(LOOK.fogHeight);
  const depth = smoothstep(10, max(58, LOOK.fogFar.mul(.29)), dist);
  const haze = depth.mul(LOOK.aerial.add(low.mul(.11)));
  const factor = mix(haze, float(.94), range).mul(peaks.mul(-.72).add(1));
  const ray = normalize(toFrag);
  const sd = max(dot(ray, LOOK.sunDir), 0);
  // Reuse the forward-scattering lobe for the light shafts. The strongest
  // light is below the sun, where the long shadows cross the mist.
  const lobe = sd.mul(sd).mul(sd).mul(sd);
  const halo = lobe.mul(lobe);
  const glare = halo.mul(halo);
  const sun = LOOK.sunVis.mul(LOOK.night.mul(-.86).add(1));
  const glow = halo.mul(.31).add(glare.mul(glare).mul(.58)).mul(sun);
  const across = ray.x.mul(LOOK.sunDir.z).sub(ray.z.mul(LOOK.sunDir.x));
  const below = LOOK.sunDir.y.sub(ray.y);
  const fan = across.div(max(below, 0).add(.18));
  const gaps = sin(fan.mul(21)).add(sin(fan.mul(35))).mul(.22).add(.54);
  const shafts = glare.mul(sun).mul(gaps).mul(LOOK.cloudsOn).mul(smoothstep(0, .22, below)).mul(smoothstep(6, 105, dist));
  const base = mix(LOOK.fogCol, LOOK.mid, peaks.mul(.68));
  const col = base.add(LOOK.sunCol.mul(glow)).add(LOOK.lightning.mul(.14));
  const air = mix(col, vec3(1.9,1.67,1.26).mul(LOOK.sunCol), shafts);
  const pool = mix(vec3(.009,.074,.094),vec3(.04,.32,.34),smoothstep(-.6,1,ray.y))
    .mul(LOOK.night.mul(-.72).add(1));
  const density = smoothstep(.1,22,dist).mul(.86).add(.14);
  return fog(mix(air,pool,LOOK.submerged),mix(factor.add(shafts.mul(.33)).clamp(0,1),density,LOOK.submerged));
}

// ---------------------------------------------------------------------------- water

/**
 * Animated water. `shore` is a height map of the terrain (R = metres above the water line, scaled) used for
 * depth colouring and the foam line where water meets land.
 */
export function makeWater(shore: THREE.Texture | null, worldHalf: number, skyline?:{texture:THREE.DataTexture;scale:number;origin:number}) {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, transparent: true, roughness: 0.12, metalness: 0 });
  m.forceSinglePass = true;
  const p: any = positionWorld.xz;
  const t: any = time.mul(LOOK.waterAnim);
  const bed: any = shore ? texture(shore,p.div(worldHalf*2).add(.5)) : vec4(1,.5,.5,0);
  const ice = LOOK.ice.mul(smoothstep(.02,.27,bed.r).oneMinus().mul(.25).add(.75));
  const current = bed.gb.mul(2).sub(1);
  // Crossfade staggered advection cycles so water follows bends without stretching.
  const phase = fract(t.mul(.31));
  const other = fract(phase.add(.5));
  const weight = phase.mul(2).sub(1).abs();
  const flow = current.mul(phase.sub(.5).mul(4));
  const q = p.sub(flow).sub(vec2(t.mul(.16),t.mul(.65)));
  const shift = current.mul(phase.sub(other).mul(4));
  const wave = (uv:any):any => mix(nz(uv.mul(vec2(.61,1.22))),
    nz(uv.add(shift).mul(vec2(.61,1.22))),weight);
  const w1 = wave(q);
  const w2 = nz(p.mul(vec2(1.67,3.35)).add(vec2(t.mul(.36),t.mul(-1.8))),1);
  const chop = ice.oneMinus().mul(LOOK.wet.mul(.028).add(.069)).mul(LOOK.waterAnim);
  const nx = wave(q.add(vec2(.32,0))).sub(w1).add(w2.mul(.35)).mul(chop);
  const nzWave = wave(q.add(vec2(0,.18))).sub(w1).sub(w2.mul(.29)).mul(chop);
  const nW = normalize(vec3(nx.negate(), 1, nzWave.negate()));
  m.normalNode = cameraViewMatrix.transformDirection(nW);
  const view = normalize(cameraPosition.sub(positionWorld));
  const fres = pow(float(1).sub(abs(dot(view, nW))), 4);
  // depth: 0 at the shore, 1 in deep water
  const depth = clamp(bed.r, 0, 1);
  const shallow = LOOK.waterCol.mul(1.35).add(vec3(0.055, 0.14, 0.09));
  // Shallow sunlit sand catches a moving net of light. Cross the two wave
  // fields already sampled for the normal, then fade under deep water or ice.
  const net=smoothstep(.022,.121,w1.add(w2.mul(.38)).abs()).oneMinus()
    .add(smoothstep(.013,.083,w2.sub(w1.mul(.36)).abs()).oneMinus().mul(.62));
  const caustic=net.mul(smoothstep(.05,.54,depth).oneMinus()).mul(LOOK.sunVis)
    .mul(ice.oneMinus()).mul(LOOK.night.oneMinus()).mul(LOOK.detail);
  const body: any = mix(shallow, LOOK.waterCol.mul(0.62), smoothstep(0.0, 0.7, depth))
    .add(LOOK.sunCol.mul(caustic.mul(.23)));
  const bounce = nW.mul(dot(view,nW).mul(2)).sub(view);
  const horizonLine = nz(bounce.xz.mul(16)).mul(.07).add(.14);
  const reflectedSky = mix(LOOK.hor, LOOK.mid, smoothstep(.12,.56,bounce.y));
  const sky = mix(vec3(.38,.54,.51).mul(LOOK.mid),reflectedSky,smoothstep(horizonLine,horizonLine.add(.05),bounce.y));
  let col: any = mix(body, sky, fres.mul(.54)).add(w2.mul(.014));
  // Broken sunlight on crests, using the existing waves and weather uniforms.
  const reflected = dot(nW, normalize(view.add(LOOK.sunDir)));
  const glint = smoothstep(0.992, 0.999, reflected).mul(smoothstep(-0.2, 0.32, w2)).mul(LOOK.sunVis);
  const ripple = smoothstep(.58,.72,w2.add(w1.mul(.12))).mul(LOOK.waterAnim).mul(ice.oneMinus());
  col = col.add(LOOK.sunCol.mul(glint.mul(0.86))).add(sky.mul(ripple.mul(0.21)));
  if(skyline){
    // Trace rippled reflection rays against the baked street silhouette.
    // Broad marble streaks and recessed blue shadow vary with tide height.
    let silhouette:any=float(0);
    for(const distance of [5,11,19,31,47,69]){
      const end=p.add(bounce.xz.mul(distance));
      const roof=texture(skyline.texture,end.mul(skyline.scale).add(skyline.origin)).r.mul(127.5);
      const rise=positionWorld.y.add(bounce.y.mul(distance));
      const covered=smoothstep(.6,4,roof.sub(rise));
      silhouette=max(silhouette,covered.mul(1-distance*.008));
    }
    const fleck=smoothstep(.12,.54,w1.add(w2.mul(.38)));
    const reflection=mix(vec3(.014,.081,.105),vec3(.59,.64,.46),fleck);
    col=mix(col,reflection,silhouette.mul(fres.mul(.26).add(.29)));
    col=col.add(vec3(.018,.24,.23).mul(net.mul(.32).add(.57)).mul(fres.oneMinus()));
  }
  // foam where the water meets land, breathing in and out
  const lap = sin(t.mul(1.3).add(w1.mul(6))).mul(0.5).add(0.5);
  const fringe = float(1).sub(smoothstep(0.02, 0.16, depth.add(lap.mul(0.05)))).mul(smoothstep(0.25, 0.6, w2.mul(0.5).add(0.5).add(lap.mul(0.3))));
  const lace=smoothstep(.017,.064,depth.add(w2.mul(.034)).sub(lap.mul(.048)).sub(.12).abs())
    .oneMinus().mul(smoothstep(-.3,.6,w1)).mul(.63).mul(LOOK.detail);
  const flecks = smoothstep(.49,.76,w1.add(w2.mul(.24))).mul(length(current))
    .mul(smoothstep(.14,.58,depth).oneMinus()).mul(.72);
  const foam = max(max(max(lace,fringe),flecks),bed.a.mul(smoothstep(.02,.46,w2.add(w1.mul(.51))))).mul(ice.oneMinus());
  col = mix(col, vec3(0.92, 0.95, 0.96), foam.mul(0.75));
  const cracks = nz(p.mul(.46)).abs();
  col = mix(col, vec3(.46,.72,.89).add(cracks.mul(.15)).add(smoothstep(.0,.04,cracks).oneMinus().mul(.22)), ice);
  m.colorNode = col;
  // Luminous plankton follow breaking waves and wet sand. The foam,
  // currents and wave crests already carry all the detail needed here.
  const shine = max(foam.mul(.57),ripple.mul(w1.mul(.27).add(.32))).add(smoothstep(.21,.84,w2).mul(.14));
  const glow = shine.mul(LOOK.night).mul(smoothstep(.1,.5,ice).oneMinus()).mul(LOOK.waterAnim);
  // Reuse the wave normals to break the polar light into vertical streaks.
  const bands = sin(bounce.x.mul(13).add(bounce.z.mul(7))).mul(.48).add(.52);
  const sheen = bands.mul(bands).mul(smoothstep(.1,.42,bounce.y)).mul(fres.mul(.33).add(.11));
  const ring = smoothstep(0,12,length(p.sub(LOOK.bloomWave.xy)).sub(LOOK.bloomWave.z).abs()).oneMinus();
  m.emissiveNode = sky.mul(fres.mul(.36).add(.055)).add(LOOK.sunCol.mul(glint).mul(.6))
    .add(LOOK.polarLight.mul(sheen))
    .add(LOOK.bloomTint.mul(LOOK.bloomWave.w).mul(ring).mul(w2.mul(.16).add(.31)))
    .add(LOOK.lightning.mul(fres).mul(.58))
    .add(vec3(.014,1.17,1.56).mul(glow));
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
