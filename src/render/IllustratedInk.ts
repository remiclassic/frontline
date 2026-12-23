import * as T from 'three/webgpu';
import { cameraViewMatrix, Fn, If, float, luminance, mix, mrt, normalGeometry, output, perspectiveDepthToViewZ,
  positionGeometry, positionView, positionWorld, screenSize, smoothstep, texture, uniform, varying, vec2, vec3, vec4, vertexColor } from 'three/tsl';
import { lab, living } from './LivingWorld';
import { LOOK, NOISE_TEX } from './Look';
import { INK_DISTANCE_PROFILE, readV5Settings, type InkV5Settings } from './InkDepthProfile';

const ring = Array.from({ length: 8 }, (_, i) => vec2(Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)));
const inkColor = vec3(.007, .0045, .008);

const inkV4 = { weapon: 3.8, arms: 3.4, scenery: .8, scratches: .57, hatch: .24, seams: .62, air: .51 };
export const INK_PROFILES = {
  'ink-light': { weapon: 2.8, arms: 2.6, scenery: .65, scratches: .38, hatch: .18, seams: .36, air: .26 },
  'ink-reference': { weapon: 5, arms: 4.4, scenery: 1.05, scratches: .76, hatch: .43, seams: .70, air: .43 },
  'ink-v4': inkV4, 'ink-v5-depth': inkV4, 'ink-v5-colour': inkV4, 'ink-v5': inkV4, 'ink-v6': inkV4,
  'ink-v7-polish': inkV4, 'ink-v7-living': inkV4, 'ink-v7': inkV4, 'ink-v7-mobile': inkV4,
  'ink-heavy': { weapon: 6.3, arms: 5.7, scenery: 1.5, scratches: 1, hatch: .77, seams: .9, air: .58 },
  'ink-mobile': { weapon: 4, arms: 3.4, scenery: 0, scratches: .47, hatch: 0, seams: .42, air: .32 },
};
export type InkPreset = keyof typeof INK_PROFILES;
export type InkSettings = typeof INK_PROFILES[InkPreset];
export function isInkPreset(style: string): style is InkPreset { return Object.hasOwn(INK_PROFILES, style); }

export const INK_SLIDERS = {
  weapon: ['Weapon stroke', 0, 8, .05], arms: ['Arm stroke', 0, 8, .05], scenery: ['Scenery stroke', 0, 4, .05],
  scratches: ['Surface scratches', 0, 1, .01], hatch: ['Shadow hatching', 0, 1, .01],
  seams: ['Detail lines', 0, 1, .01], air: ['Atmospheric fade', 0, 1, .01],
} as const;

export function readInkSettings(value: unknown, preset: InkPreset): InkSettings {
  const settings = { ...INK_PROFILES[preset] };
  if (!value || typeof value !== 'object') return settings;
  const data = value as Record<string, unknown>;
  for (const key of Object.keys(INK_SLIDERS) as (keyof InkSettings)[]) {
    const [, min, max] = INK_SLIDERS[key], n = data[key];
    if (typeof n === 'number' && Number.isFinite(n)) settings[key] = Math.max(min, Math.min(max, n));
  }
  return settings;
}

/** Original stroke patterns packed in one repeatable, mipmapped texture. */
function strokeAtlas() {
  const size = 128, pixels = new Uint8Array(size * size * 4);
  let seed = 29037;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  function stroke(channel: number, x: number, y: number, dx: number, dy: number, strength: number) {
    const steps = Math.ceil(Math.hypot(dx, dy) * 2);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, px = x + t * dx, py = y + t * dy + Math.sin(t * Math.PI) * 1.2;
      for (let v = Math.floor(py); v <= py + 1.1; v++) for (let u = Math.floor(px); u <= px + 1.1; u++) {
        const coverage = Math.max(0, 1 - Math.hypot(px - u, py - v));
        const index = ((v & (size - 1)) * size + (u & (size - 1))) * 4 + channel;
        const taper = Math.min(1, .22 + Math.sin(t * Math.PI) * 1.25);
        pixels[index] = Math.max(pixels[index], strength * coverage * taper);
      }
    }
  }
  for (let i = 0; i < 92; i++) {
    const long = 5 + random() * 19;
    stroke(0, random() * size, random() * size, long, long * (-.18 - random() * .33), 145 + random() * 110);
  }
  for (let i = 0; i < 12; i++) {
    const x = random() * size, y = random() * size;
    for (let line = 0; line < 5; line++) {
      const width = 10 + random() * 16;
      stroke(1, x + random() * 5, y + line * 3.5, width, -width * .71, 180 + random() * 75);
      if (i % 3 === 0) stroke(1, x + line * 3.4, y - 3, 8, 14, 145);
    }
  }
  for (let i = 0; i < 46; i++) {
    const long = 9 + random() * 22;
    stroke(2, random() * size, random() * size, long * .24, long, 185 + random() * 70);
  }
  for (let i = 0; i < 9; i++) {
    const x = random() * size, y = random() * size;
    for (let stitch = 0; stitch < 4; stitch++) {
      stroke(3, x + stitch * 4.6, y + stitch * 1.2, 2.8, .9, 215);
    }
    stroke(3, x - 1, y + 3, 16, 4, 136);
  }
  const map = new T.DataTexture(pixels, size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

function pilotUniform(){return uniform(0);}
export class IllustratedInk {
  pilot?: {line:ReturnType<typeof pilotUniform>;mask:ReturnType<typeof pilotUniform>};
  private readonly atlas = strokeAtlas();
  private readonly contacts = new WeakMap<T.MeshBasicMaterial, T.Material>();
  private readonly scratches = uniform(.76);
  private readonly hatch = uniform(.43);
  private readonly seams = uniform(.70);
  private readonly air = uniform(.43);
  readonly weapon = uniform(5);
  readonly arms = uniform(4.4);
  readonly scenery = uniform(1.05);
  readonly aim = uniform(0);
  readonly depthWidth = uniform(0);
  readonly characterWidth = uniform(4);
  readonly characterDistance = uniform(42);
  readonly characterOpacity = uniform(.97);
  readonly weaponOpacity = uniform(.97);
  readonly showMask = uniform(0);
  readonly v5Depth = uniform(0);
  readonly v5Colour = uniform(0);
  readonly v6 = uniform(0);
  readonly warcamp = uniform(0);
  readonly projectionY = uniform(1);
  private readonly v5 = Object.fromEntries(Object.entries(readV5Settings()).map(([key, value]) => [key, uniform(value)])) as
    Record<keyof InkV5Settings, ReturnType<typeof uniform<'float'>>>;

  private readonly coverageClass = uniform(new T.Vector4()).onObjectUpdate(({ object, material }, node) => {
    const value = node.value;
    if (!object || !material || !material.depthWrite || material.transparent) return value.set(0, 0, 0, 0);
    const isFoliage = material.userData.celSurface === 'foliage';
    const actorMaterial = material.userData.celSurface === 'actor';
    const depth = this.v5Depth.value > .5;
    let height = 0, hero = false, blade = false, prop: number | undefined;
    for (let part: T.Object3D | null = object; part; part = part.parent) {
      if (part.userData.inkWeapon) return value.set(1, 1, 0, 1);
      if (!depth && part.userData.celActor) return value.set(1, 0, 0, 1);
      if (!depth) continue;
      if (part.userData.celActor || part.userData.inkActor) {
        const scale = part.matrixWorld.elements;
        if (!height || part.userData.inkActorHeight) {
          height = (part.userData.inkActorHeight ?? 1.8) * Math.hypot(scale[4], scale[5], scale[6]);
        }
        hero ||= !!part.userData.inkHero;
      }
      blade ||= !!part.userData.inkGrass || (this.v6.value > .5 && !!part.userData.inkAvenueGrass);
      prop ??= part.userData.inkProp;
    }
    if (depth) {
      if (height) return value.set(height, 0, hero ? 3 : 2, 1);
      // Non-actor mask values encode structural stroke strength. Reserve >1
      // on that channel for foliage so the colour grade can identify it.
      if (isFoliage) return value.set(0, 0, blade ? 1.01 : 1 + (prop ?? .25), 1);
      if (prop !== undefined || actorMaterial) return value.set(0, 0, -(prop ?? .30), 1);
      return value.set(0, 0, material.userData.celSurface === 'terrain' ? .10 : .25, 1);
    }
    return value.set(Number(actorMaterial), 0, Number(isFoliage), 1);
  });

  // Only materials participating in ally clipping supply a visibility
  // node. Hold it weakly so pool disposal does not retain a material.
  readonly allyCoverage = new WeakMap<T.Material, T.Node<'float'>>();
  private readonly visibleInk = lab ? Fn((builder: T.NodeBuilder) =>
    this.allyCoverage.get(builder.material as T.Material) ?? float(1))() : float(1);
  readonly worldMask = mrt({
    output,
    inkMask: vec4(this.coverageClass.xz.mul(this.visibleInk), positionView.z.negate().max(0), output.a),
  }).setBlendMode('inkMask', new T.BlendMode(T.MaterialBlending)).setClearColor('inkMask', 0, 0);

  readonly handsMask = mrt({
    output,
    inkMask: vec4(this.coverageClass.w, this.coverageClass.y, 0, output.a),
  }).setBlendMode('inkMask', new T.BlendMode(T.MaterialBlending)).setClearColor('inkMask', 0, 0);

  configure(s: InkSettings) {
    this.scratches.value = s.scratches;
    this.hatch.value = s.hatch;
    this.seams.value = s.seams;
    this.air.value = s.air;
    this.weapon.value = s.weapon;
    this.arms.value = s.arms;
    this.scenery.value = s.scenery;
  }

  configureV5(settings: InkV5Settings) {
    for (const key of Object.keys(settings) as (keyof InkV5Settings)[]) this.v5[key].value = settings[key];
  }

  contactMaterial(source: T.MeshBasicMaterial, disc: boolean) {
    const existing = this.contacts.get(source);
    if (existing) {
      if (lab && !disc) existing.opacity = source.opacity * 1.27 * living.contact.value;
      return existing;
    }
    const material = disc ? new T.MeshBasicNodeMaterial({
      color: source.color, transparent: true, depthWrite: false, fog: source.fog,
    }) : source.clone();
    if (material instanceof T.MeshBasicNodeMaterial) {
      const radius = positionGeometry.xy.length();
      const opacity = mix(.64, .23, smoothstep(.12, .54, radius))
        .mul(smoothstep(.44, 1, radius).oneMinus());
      material.opacityNode = lab ? opacity.mul(living.contact) : opacity;
      if (lab) material.colorNode = mix(uniform(source.color), vec3(.027,.012,.048), living.enabled.mul(.46));
    } else {
      material.opacity *= 1.27 * (lab ? living.contact.value : 1);
    }
    this.contacts.set(source, material);
    source.addEventListener('dispose', () => { material.dispose(); this.contacts.delete(source); });
    return material;
  }

  /** Reuse the sun transform, character mask and depth fade for all lights. */
  softRim(facing: T.Node<'float'>) {
    const sun = cameraViewMatrix.mul(vec4(LOOK.sunDir, 0)).xyz;
    const character = smoothstep(.05, .65, this.coverageClass.x);
    const viewEdge = smoothstep(.54, .91, facing);
    const strength = lab
      ? mix(.075, smoothstep(14, 25, positionView.z.negate()).oneMinus().mul(living.rim).mul(.075), living.enabled)
      : .075;
    return (incidence: T.Node<'float'>, direction: T.Node<'vec3'>) => {
      const key = smoothstep(.975, .999, sun.dot(direction));
      return viewEdge.mul(smoothstep(-.15, .55, incidence)).mul(key)
        .mul(character).mul(LOOK.sunVis).mul(this.v6).mul(strength);
    };
  }

  surface(color: T.Node<'vec3'>, luma: T.Node<'float'>, foreground: boolean, ground: boolean,
    v4: boolean, foliage: boolean, finish: T.Node<'float'>) {
    // Bind-pose coordinates keep strokes attached to moving and skinned meshes.
    const p = varying(positionGeometry);
    const n = varying(normalGeometry).abs();
    const coordinates = n.y.greaterThan(n.x.max(n.z)).select(p.xz, n.x.greaterThan(n.z).select(p.zy, p.xy));
    const marks = texture(this.atlas, coordinates.mul(foreground ? 6.2 : ground ? .78 : 1.65)).toVar();
    const shadow = smoothstep(.055, .36, luma).oneMinus();
    const near = foreground ? float(1) : smoothstep(14, 48, positionView.z.negate()).oneMinus();
    const wear = marks.r.mul(this.scratches).mul(foreground ? .79 : ground ? .29 : .53);
    const hatch = marks.g.mul(shadow).mul(this.hatch).mul(foreground ? .61 : .31);
    const fine = marks.b.mul(this.seams).mul(foreground ? .38 : ground ? .09 : .31);
    if (v4) {
      const metal = smoothstep(.35, .75, finish).oneMinus();
      const grain = ground ? .17 : foliage ? .20 : .40;
      const folds = marks.b.mul(this.seams).mul(foreground ? .55 : grain).mul(metal.oneMinus()).mul(shadow.mul(.8).add(.2));
      const stitching = marks.a.mul(this.seams).mul(foreground ? .33 : ground || foliage ? 0 : .12)
        .mul(smoothstep(.42, .68, finish)).mul(smoothstep(.025, .24, luma).oneMinus());
      const chips = marks.r.mul(metal).mul(this.scratches).mul(foreground ? .22 : .08).mul(near);
      const etched = wear.mul(foreground ? .58 : grain).add(hatch.mul(.54)).add(folds).add(stitching).clamp().mul(near);
      const ink = color.mul(vec3(1).sub(vec3(.79, .86, .82).mul(etched))).add(color.mul(chips).mul(.45));
      if (foreground) return ink;
      const distance = smoothstep(30, 155, positionView.z.negate()).mul(this.air);
      const polished = Fn(() => {
        const result = ink.toVar();
        If(this.v6.greaterThan(.5), () => {
          result.assign(this.polishSurface(result, coordinates, marks, luma, finish, near, ground, foliage));
        });
        return result;
      })();
      const reducedContrast = mix(vec3(luminance(polished)), polished, foliage ? .84 : .97);
      return mix(reducedContrast, vec3(luminance(reducedContrast)).mul(vec3(.75, .96, 1.15)), distance.mul(foliage ? .67 : .36));
    }
    const ink = mix(color, color.mul(vec3(.19, .12, .16)), wear.add(hatch).add(fine).clamp().mul(near));
    if (foreground) return ink;
    const distant = smoothstep(20, 165, positionView.z.negate()).mul(this.air);
    return mix(ink, vec3(luminance(ink)).mul(vec3(.74, .94, 1.17)), distant.mul(.52));
  }

  private polishSurface(color: T.Node<'vec3'>, uv: T.Node<'vec2'>, marks: T.Node<'vec4'>,
    luma: T.Node<'float'>, roughness: T.Node<'float'>, near: T.Node<'float'>, ground: boolean, foliage: boolean) {
    const pigment = vertexColor().rgb.toVar();
    const character = smoothstep(.05, .65, this.coverageClass.x);
    if (foliage || ground) {
      const patch = texture(NOISE_TEX, positionWorld.xz.mul(.019)).r.sub(.5);
      const grass = foliage ? float(1) : smoothstep(.01, .08, pigment.g.sub(pigment.b))
        .mul(smoothstep(-.04, .06, pigment.g.sub(pigment.r)));
      return color.mul(vec3(.86, 1.10, 1.20).sub(1).mul(patch.mul(grass).mul(.52)).add(1));
    }
    const grain = texture(NOISE_TEX, uv.mul(vec2(.56, .036))).r.sub(.5);
    const mineral = texture(NOISE_TEX, uv.mul(.18)).g.sub(.5);
    const light = smoothstep(.05, .46, luma);
    const brown = smoothstep(.028, .20, pigment.r.sub(pigment.g))
      .mul(smoothstep(.012, .18, pigment.g.sub(pigment.b))).mul(smoothstep(.34, .65, pigment.r).oneMinus());
    const steel = smoothstep(.35, .65, roughness).oneMinus();
    const masonry = character.oneMinus().mul(brown.oneMinus()).mul(steel.oneMinus());
    const stone = mineral.mul(.155).sub(marks.r.mul(.065)).mul(masonry);
    const timber = grain.mul(.23).sub(marks.b.mul(.035)).mul(brown).mul(character.oneMinus());
    const cloth = character.mul(smoothstep(.49, .86, roughness)).mul(smoothstep(.29, .63, luminance(pigment)).oneMinus());
    const seams = marks.b.mul(.10).add(marks.a.mul(.15)).mul(cloth).mul(mix(.50, 1, light.oneMinus()));
    const metal = marks.r.mul(.17).mul(steel).mul(light);
    const tone = stone.add(timber).add(metal).sub(seams);
    const base = color.mul(tone.mul(near).add(1));
    if (!lab) return base;
    // Shared bind-space marks, with warm brass glints and cool steel.
    const brass = smoothstep(.06,.31,pigment.r.sub(pigment.b)).mul(smoothstep(.15,.52,pigment.r));
    const glint = smoothstep(.28,.44,luma).mul(smoothstep(.58,.81,luma).oneMinus()).mul(steel);
    const accent = mix(vec3(.036,.054,.088), vec3(.105,.068,.019), brass).mul(glint);
    const fold = marks.b.mul(.035).add(marks.a.mul(.054)).mul(character).mul(steel.oneMinus());
    return base.add(accent.add(color.mul(tone.mul(.38).sub(fold))).mul(near).mul(living.detail)).max(0);
  }

  contours(depth: T.TextureNode, uv: T.Node<'vec2'>, near: T.Node<'float'>, far: T.Node<'float'>) {
    const size = vec2(this.depthWidth.max(.6)).div(screenSize);
    const at = (p: T.Node<'vec2'>) => perspectiveDepthToViewZ(depth.sample(p).r, near, far).negate();
    const z = at(uv).toVar(), tolerance = z.mul(.018).max(.12);
    const dx = vec2(size.x, 0), dy = vec2(0, size.y);
    const jumpX = at(uv.add(dx)).add(at(uv.sub(dx))).sub(z.mul(2));
    const jumpY = at(uv.add(dy)).add(at(uv.sub(dy))).sub(z.mul(2));
    const edge = smoothstep(tolerance, tolerance.mul(3.5), jumpX.max(jumpY));
    return edge.mul(smoothstep(21, 112, z).oneMinus()).mul(this.depthWidth.clamp()).mul(.54);
  }

  worldContours(color: T.Node<'vec4'>, mask: T.TextureNode, depth: T.TextureNode, uv: T.Node<'vec2'>,
    near: T.Node<'float'>, far: T.Node<'float'>, drawScenery: boolean, worldColor?: T.TextureNode, portraitHeight?: T.Node<'float'>) {
    return Fn(() => {
      const center = mask.sample(uv).toVar();
      const z = perspectiveDepthToViewZ(depth.sample(uv).r, near, far).negate().toVar();
      const rgb = color.rgb.toVar();
      if (worldColor) rgb.assign(this.polishEdges(rgb, worldColor, uv, z));
      If(this.v5Colour.greaterThan(.5), () => {
        rgb.assign(this.worldColour(rgb, center, z, far));
      });
      const graded = vec4(rgb, color.a);
      const result = graded.toVar();
      If(this.v5Depth.greaterThan(.5), () => {
        result.assign(this.depthContours(graded, mask, depth, uv, center, z, near, far, drawScenery, portraitHeight));
      }).Else(() => {
        result.assign(this.v4Contours(graded, mask, depth, uv, center, z, near, far, drawScenery));
      });
      return result;
    })();
  }

  /** Soften high-contrast colour steps in the world image before the ink
   * and full-resolution first-person layer are composited. */
  private polishEdges(color: T.Node<'vec3'>, image: T.TextureNode, uv: T.Node<'vec2'>, z: T.Node<'float'>) {
    const px = vec2(1).div(screenSize);
    const base = image.sample(uv).rgb.toVar();
    const left = image.sample(uv.sub(vec2(px.x, 0))).rgb.toVar();
    const right = image.sample(uv.add(vec2(px.x, 0))).rgb.toVar();
    const top = image.sample(uv.sub(vec2(0, px.y))).rgb.toVar();
    const bottom = image.sample(uv.add(vec2(0, px.y))).rgb.toVar();
    const horizontal = luminance(left).sub(luminance(right)).abs();
    const vertical = luminance(top).sub(luminance(bottom)).abs();
    const opposite = horizontal.greaterThan(vertical).select(left.add(right), top.add(bottom)).mul(.5);
    const weight = smoothstep(.10, .46, horizontal.max(vertical).div(luminance(base).max(.24)));
    const amount = mix(.20, .33, smoothstep(5, 28, z));
    const baseline = opposite.sub(base).mul(weight).mul(amount);
    if (!lab) return color.add(baseline).max(0);
    // The original axis test misses isolated one-pixel leaves and gold
    // threads (both opposite taps agree). Reuse the same taps to measure
    // curvature and diagonals. Limit HDR spill from lamps into dark edges.
    const y = luminance(base);
    const mean = left.add(right).add(top).add(bottom).mul(.25);
    const curvature = luminance(mean).sub(y).abs();
    const contrast = horizontal.max(vertical).max(curvature.mul(1.8));
    const edge = smoothstep(.055, .38, contrast.div(y.max(.18)));
    const diagonal = horizontal.min(vertical).div(contrast.max(.01));
    const turn = diagonal.add(curvature.div(contrast.max(.01))).clamp();
    const neighbor = mix(opposite, mean, turn).min(base.mul(2.4).add(.56));
    const strength = mix(.26, .41, smoothstep(4, 36, z)).add(turn.mul(.14));
    const filtered = neighbor.sub(base).mul(edge).mul(strength.mul(living.aa).min(.73));
    return color.add(mix(baseline, filtered, living.enabled)).max(0);
  }

  private fogAt(z: T.Node<'float'>) {
    const start = LOOK.fogNear.mul(.28).min(LOOK.fogFar.mul(.45));
    const range = smoothstep(start, LOOK.fogFar.mul(1.08), z);
    const haze = smoothstep(10, LOOK.fogFar.mul(.29).max(58), z).mul(LOOK.aerial);
    return mix(haze, float(.94), range);
  }

  private worldColour(color: T.Node<'vec3'>, center: T.Node<'vec4'>, z: T.Node<'float'>, far: T.Node<'float'>) {
    const sky = z.greaterThan(far.mul(.995));
    const foliage = this.v5Depth.greaterThan(.5).select(center.g.greaterThanEqual(1).select(1, 0), center.g);
    const y = luminance(color);
    const chroma = color.r.max(color.g).max(color.b).sub(color.r.min(color.g).min(color.b));
    const vibrance = this.v5.vibrance.mul(smoothstep(.02, .75, chroma).oneMinus());
    const saturation = mix(this.v5.worldSaturation.add(vibrance).add(this.v5.foliage.sub(1).mul(foliage).mul(.6)),
      this.v5.sky, sky.select(1, 0));
    const mid = smoothstep(.02, .25, y).mul(smoothstep(.52, 1.4, y).oneMinus());
    const sunlight = LOOK.sunVis.mul(LOOK.night.oneMinus());
    const warmth = smoothstep(.17, .82, y).mul(sunlight).mul(this.v5.warmth);
    const shadow = smoothstep(.012, .075, y).mul(smoothstep(.09, .39, y).oneMinus()).mul(this.v5.lavender);
    const tinted = mix(vec3(y), color, saturation).mul(vec3(1.46, 1.05, .61).sub(1).mul(warmth).add(1))
      .mul(vec3(1.10, .78, 1.46).sub(1).mul(shadow).add(1)).mul(this.v5.midtone.sub(1).mul(mid).add(1)).max(0);
    const grass = center.g.greaterThan(.075).and(center.g.lessThan(.125))
      .or(center.g.greaterThan(1).and(center.g.lessThan(1.025))).select(1, 0);
    const yellow = smoothstep(.64, .85, tinted.g.div(tinted.r.max(.05)))
      .mul(smoothstep(.35, .78, tinted.b.div(tinted.g.max(.05)).oneMinus()));
    const olive = tinted.mul(vec3(.79, .955, 1.19)).add(vec3(0, 0, .017));
    const finished = mix(tinted, olive, this.v6.mul(this.warcamp).mul(grass).mul(yellow).mul(.76));
    const weight = sky.select(1, this.fogAt(z).oneMinus().pow(2));
    return mix(color, finished, weight.mul(smoothstep(.03, .6, center.r).oneMinus()));
  }

  private stroke(z: T.Node<'float'>, height: T.Node<'float'>) {
    const widthDepth = z.mul(100).div(this.v5.reach).mul(this.v5.widthFalloff);
    const opacityDepth = z.mul(100).div(this.v5.reach).mul(this.v5.opacityFalloff);
    let width: T.Node<'float'> = float(0), opacity: T.Node<'float'> = float(0);
    let previous: T.Node<'float'> = this.v5.nearWidth;
    const widths = INK_DISTANCE_PROFILE.map(([d, w]) => {
      const far = d > 20;
      previous = (far ? this.v5.farWidth : this.v5.nearWidth).mul(w / (far ? .55 : 3.5)).min(previous);
      return previous;
    });
    for (let i = 0; i < INK_DISTANCE_PROFILE.length - 1; i++) {
      const [start,, a] = INK_DISTANCE_PROFILE[i];
      const [end,, b] = INK_DISTANCE_PROFILE[i + 1];
      // Sum the remaining contribution of each segment. Each is continuous
      // at both endpoints, including when the line becomes subpixel.
      width = width.add(widths[i].sub(widths[i + 1]).mul(widthDepth.sub(start).div(end - start).clamp().oneMinus()));
      opacity = opacity.add(opacityDepth.sub(start).div(end - start).clamp().oneMinus().mul(a - b));
    }
    const projectedCap = height.mul(this.projectionY).mul(540).div(z.max(.1)).mul(this.v5.projectedCap.mul(.01));
    const finalWidth = width.max(0).min(projectedCap);
    const fade = smoothstep(this.v5.reach.mul(.85), this.v5.reach, z).oneMinus();
    return vec2(finalWidth, opacity.mul(fade));
  }

  private atmosphericInk(z: T.Node<'float'>) {
    const brown = mix(inkColor, vec3(.015, .009, .015), smoothstep(2, 11, z));
    const purple = mix(brown, vec3(.064, .046, .084), smoothstep(9, 62, z));
    const fog = this.fogAt(z).mul(.75).add(smoothstep(18, 100, z).mul(.55)).mul(this.v5.fogInk).clamp();
    return mix(mix(inkColor, purple, this.v5.fogInk.clamp()), LOOK.fogCol, fog);
  }

  private depthContours(color: T.Node<'vec4'>, mask: T.TextureNode, depth: T.TextureNode, uv: T.Node<'vec2'>,
    center: T.Node<'vec4'>, z: T.Node<'float'>, near: T.Node<'float'>, far: T.Node<'float'>, drawScenery: boolean,
    portraitHeight?: T.Node<'float'>) {
    // A portrait is a crop of the screen. Keep stroke width in gameplay pixels.
    const scale = (portraitHeight ?? screenSize.y).div(1080);
    const pixel = vec2(1).div(screenSize);
    const strokePx = pixel.mul(scale);
    // Preserve fractional coverage at the edge of the ring. The mask
    // stores height, so normalize actor taps before filtering.
    const membership = (sample: T.Node<'vec4'>) => {
      const base = smoothstep(.025, .60, sample.r);
      return lab ? mix(base, sample.r.div(1.58).clamp(), living.aa.mul(.58).clamp()) : base;
    };
    const occupied = membership(center).toVar();
    const actorStrength = (category: T.Node<'float'>) => mix(this.v5.npcInk, 1, smoothstep(2, 2.8, category));
    const actorOpacity = float(0).toVar();
    const sourceZ = z.toVar();
    If(occupied.greaterThan(.01).and(center.b.lessThan(this.v5.reach)), () => {
      const profile = this.stroke(center.b, center.r).toVar();
      const radius = strokePx.mul(profile.x).mul(.70);
      const interior = profile.x.mul(scale).mul(.70);
      If(interior.greaterThan(.075), () => {
        let eroded: T.Node<'float'> = occupied;
        let mean: T.Node<'float'> = float(0);
        for (const direction of ring) {
          const tap = membership(mask.sample(uv.add(direction.mul(radius)))).toVar();
          eroded = eroded.min(tap);
          if (lab) mean = mean.add(tap.mul(.125));
        }
        if (lab) eroded = mix(eroded, mean.mul(3).sub(2).clamp(), living.aa.mul(.23));
        actorOpacity.assign(occupied.sub(eroded).mul(interior.clamp()).mul(profile.y).mul(actorStrength(center.g)));
        sourceZ.assign(center.b);
      });
    }).ElseIf(occupied.lessThan(.99).and(this.characterOpacity.greaterThan(0)), () => {
      const radius = strokePx.mul(this.v5.nearWidth.mul(.30)).max(pixel.mul(.65));
      const closest = vec4(0, 0, this.v5.reach, 0).toVar();
      const strength = float(0).toVar();
      let density: T.Node<'float'> = float(0);
      for (const direction of ring) {
        const tap = mask.sample(uv.add(direction.mul(radius))).toVar();
        const visible = z.add(z.mul(.009).max(.045)).greaterThanEqual(tap.b);
        const contribution = visible.and(tap.b.lessThan(this.v5.reach)).select(membership(tap), 0);
        closest.assign(contribution.greaterThan(strength).select(tap, closest));
        if (lab) density = density.add(contribution.mul(.125));
        strength.assign(strength.max(contribution));
      }
      If(strength.greaterThan(.01), () => {
        const profile = this.stroke(closest.b, closest.r).toVar();
        const coverage = profile.x.mul(scale).mul(.30).clamp();
        if (lab) strength.assign(mix(strength, density.mul(3).clamp(), living.aa.mul(.36)));
        actorOpacity.assign(strength.sub(occupied).max(0).mul(coverage).mul(profile.y).mul(actorStrength(closest.g)));
        sourceZ.assign(closest.b);
      });
    });
    const actor = actorOpacity.mul(this.characterOpacity);
    const rgb = color.rgb.toVar();
    if (drawScenery) {
      const grass = center.g.greaterThanEqual(1).and(center.g.lessThan(1.025));
      If(grass.not().and(occupied.lessThan(.01)).and(z.lessThan(this.v5.reach))
        .and(this.depthWidth.greaterThan(0)), () => {
        const radius = strokePx.mul(this.depthWidth).mul(smoothstep(3, 65, z).oneMinus());
        const dx = vec2(radius.x, 0), dy = vec2(0, radius.y);
        const at = (p: T.Node<'vec2'>) => perspectiveDepthToViewZ(depth.sample(p).r, near, far).negate();
        const jump = at(uv.add(dx)).add(at(uv.sub(dx))).sub(z.mul(2))
          .max(at(uv.add(dy)).add(at(uv.sub(dy))).sub(z.mul(2)));
        const foliage = center.g.greaterThan(1);
        const span = z.mul(.045).max(.48).mul(foliage.select(2.6, 1));
        const structure = foliage.select(center.g.sub(1), center.g.max(0)).mul(this.v5.sceneryInk.mul(4));
        const prop = center.g.negate().max(0).mul(this.v5.propInk.div(.45));
        const attenuation = smoothstep(this.v5.reach.mul(.12), this.v5.reach.mul(.85), z).oneMinus();
        const detail = smoothstep(span.mul(.45), span.mul(1.7), jump)
          .mul(smoothstep(12, 48, z).oneMinus()).mul(foliage.select(0, 1)).mul(this.v6).mul(.18);
        const line = smoothstep(span, span.mul(3), jump).mul(foliage.select(.27, .72)).add(detail)
          .mul(this.depthWidth.clamp()).mul(attenuation)
          .mul(structure.max(prop));
        rgb.assign(mix(rgb, this.atmosphericInk(z), line));
      });
    }
    If(actor.greaterThan(.0015), () => {
      const ink=this.atmosphericInk(sourceZ);
      const tint=this.pilot?mix(ink,vec3(.089,.035,.029).add(color.rgb.mul(.17)),this.pilot.line):ink;
      rgb.assign(mix(rgb, tint, actor));
    });
    // Outside the silhouette the portrait background has zero alpha. Carry
    // the outer ring through compositing instead of discarding those pixels.
    const alpha = portraitHeight ? color.a.add(color.a.oneMinus().mul(actor.clamp())) : color.a;
    if(this.pilot)rgb.assign(mix(rgb,vec3(actor.mul(3).clamp()),this.pilot.mask));
    return vec4(mix(rgb, vec3(occupied), this.showMask), alpha);
  }

  private v4Contours(color: T.Node<'vec4'>, mask: T.TextureNode, depth: T.TextureNode, uv: T.Node<'vec2'>,
    center: T.Node<'vec4'>, z: T.Node<'float'>, near: T.Node<'float'>, far: T.Node<'float'>, drawScenery: boolean) {
    const px = float(1).div(screenSize).mul(screenSize.y.div(1080).max(.6));
    const distance = this.characterDistance.max(5);
    const fade = smoothstep(distance.mul(.55), distance, z).oneMinus();
    const radius = px.mul(this.characterWidth);
    let eroded = center.r;
    let outside: T.Node<'float'> = float(0);
    for (const direction of ring) {
      eroded = eroded.min(mask.sample(uv.add(direction.mul(radius).mul(.64))).r);
      const tap = mask.sample(uv.add(direction.mul(radius).mul(.36))).toVar();
      const visible = z.add(z.mul(.012).max(.045)).greaterThanEqual(tap.b).select(1, 0);
      const nearTap = smoothstep(distance.mul(.55), distance, tap.b).oneMinus();
      outside = outside.max(tap.r.mul(visible).mul(nearTap));
    }
    const actors = center.r.sub(eroded).mul(fade).add(outside.sub(center.r).max(0)).clamp().mul(this.characterOpacity);
    if (!drawScenery) return vec4(mix(mix(color.rgb, inkColor, actors), vec3(center.r), this.showMask), color.a);

    // A distant depth break earns a quiet structural line. Stricter depth
    // thresholds and a lighter tint keep grass and leaf triangles quiet.
    const dx = vec2(px.x.mul(this.depthWidth), 0), dy = vec2(0, px.y.mul(this.depthWidth));
    const at = (p: T.Node<'vec2'>) => perspectiveDepthToViewZ(depth.sample(p).r, near, far).negate();
    const jump = at(uv.add(dx)).add(at(uv.sub(dx))).sub(z.mul(2))
      .max(at(uv.add(dy)).add(at(uv.sub(dy))).sub(z.mul(2)));
    const span = z.mul(.045).max(.48).mul(mix(1, 2.2, center.g));
    const scenery = smoothstep(span, span.mul(2.8), jump).mul(this.depthWidth.clamp())
      .mul(smoothstep(35, 112, z).oneMinus()).mul(mix(.37, .085, center.g)).mul(center.r.oneMinus());
    const rgb = mix(color.rgb, inkColor, actors.max(scenery));
    return vec4(mix(rgb, vec3(center.r), this.showMask), color.a);
  }

  foregroundContours(fg: T.Node<'vec4'>, mask: T.TextureNode, uv: T.Node<'vec2'>) {
    const center = mask.sample(uv).toVar();
    const weapon = center.g.div(center.r.max(.001)).clamp();
    const aiming = smoothstep(.08, .9, this.aim);
    const baseWidth = mix(this.arms, this.weapon, weapon);
    const px = float(1).div(screenSize).mul(screenSize.y.div(1080).max(.6));
    const inner = px.mul(baseWidth).mul(.7).mul(mix(1, mix(.82, .52, weapon), aiming));
    const outer = px.mul(this.arms).mul(.3).mul(aiming.oneMinus());
    let eroded = center.r, dilated = center.r;
    for (const direction of ring) {
      eroded = eroded.min(mask.sample(uv.add(direction.mul(inner))).r);
      dilated = dilated.max(mask.sample(uv.add(direction.mul(outer))).r);
    }
    const inset = center.r.sub(eroded).clamp().mul(this.weaponOpacity).mul(.92);
    const extension = dilated.sub(center.r).max(0).mul(fg.a.oneMinus()).mul(this.weaponOpacity);
    const alpha = fg.a.add(extension).clamp();
    const rgb = mix(fg.rgb, inkColor.mul(fg.a), inset).add(inkColor.mul(extension));
    return mix(vec4(rgb, alpha), vec4(vec3(center.r), center.r), this.showMask);
  }
}
