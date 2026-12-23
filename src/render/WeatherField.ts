import { lab, living } from './LivingWorld';
import * as THREE from 'three/webgpu';
import {
  attribute, cameraPosition, cameraWorldMatrix, cross, dot, float, fract, length, max, mix,
  sin, smoothstep, step, texture, uniform, uv, varying, vec2, vec3,
} from 'three/tsl';
import { hash2, lerp, mulberry32 } from '../core/math';
import type { Terrain } from '../world/Terrain';
import type { Region } from './Atmosphere';
import { LOOK, NOISE_TEX } from './Look';

const CELL = 26, RADIUS = 5, BANKS = (RADIUS * 2 + 1) ** 2, PARTICLES = 700;

/** Two batches share a grid. The first entries are ribbons of valley mist,
 * the rest are world-space specks or precipitation. Only the mist anchors
 * change on the CPU, when the camera crosses a cell boundary. */
export class WeatherField {
  private readonly pollen = new THREE.Color(1.84,1.14,.39);
  private geometry = new THREE.InstancedBufferGeometry();
  private seeds = new THREE.InstancedBufferAttribute(new Float32Array((BANKS + PARTICLES) * 4), 4);
  private terrain?: Terrain;
  private cellX = NaN;
  private cellZ = NaN;
  private clock = uniform(0);
  private drift = uniform(new THREE.Vector3());
  private size = uniform(new THREE.Vector2());
  private lean = uniform(0);
  private alpha = uniform(0);
  private mist = uniform(0);
  private tint = uniform(new THREE.Color());
  readonly fleck = new THREE.Color();
  readonly density = { value: 0 };
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.SpriteNodeMaterial>;
  readonly shafts: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.MeshBasicNodeMaterial>;
  sheltered = false;

  constructor() {
    const random = mulberry32(43561);
    for (let i = 0; i < BANKS; i++) this.seeds.setW(i, -1);
    for (let i = BANKS; i < BANKS + PARTICLES; i++) {
      this.seeds.setXYZW(i, random(), random(), random(), random());
    }
    const quad = new THREE.PlaneGeometry();
    this.geometry.setIndex(quad.index);
    this.geometry.setAttribute('position', quad.attributes.position);
    this.geometry.setAttribute('uv', quad.attributes.uv);
    this.geometry.setAttribute('weatherSeed', this.seeds);
    this.geometry.instanceCount = 0;
    const m = new THREE.SpriteNodeMaterial({ transparent:true, depthWrite:false, fog:false, side:THREE.FrontSide });
    const seed = attribute('weatherSeed', 'vec4');
    const bank = step(0, seed.w).oneMinus(), r = seed.w.abs();
    const phase = this.clock.mul(r.mul(.63).add(.53)).add(r.mul(317));
    // Wrap a volume around the observer without dragging it with the camera.
    // Fade to zero inside the wrap planes, including on very fast flyovers.
    const span = vec3(27, 16, 27);
    const curl = vec3(sin(phase), sin(phase.mul(.86)).mul(.39), sin(phase.mul(.53)));
    const offset = this.drift.add(curl).sub(cameraPosition);
    const local = fract(seed.xyz.add(offset.div(span)).add(.5)).sub(.5).mul(span);
    const puff = seed.xyz.add(vec3(sin(phase.mul(.19)).mul(4), 0, 0));
    const distance = length(puff.sub(cameraPosition));
    const veil = smoothstep(16, 38, distance).mul(smoothstep(91, 126, distance).oneMinus());
    const box = local.div(span).abs();
    const fade = smoothstep(1.6, 3.8, length(local)).mul(smoothstep(.32, .5, max(max(box.x, box.z), box.y)).oneMinus());
    m.positionNode = mix(local.add(cameraPosition), puff, bank);
    const width = r.mul(25).add(24), height = fract(r.mul(97)).mul(3.4).add(2.7);
    // Collapse inactive ribbons in the vertex shader, especially those
    // between the camera and the near fade where fill cost would be highest.
    const dimensions = vec2(width, height).mul(step(.001, veil.mul(this.mist)));
    m.scaleNode = mix(this.size.mul(r.mul(.86).add(.6)), dimensions, bank);
    // Project the wind onto the camera's right axis for slanting rain.
    const right = cameraWorldMatrix.transformDirection(vec3(1, 0, 0));
    m.rotationNode = this.lean.mul(right.x).mul(bank.oneMinus());
    const intensity = fade.mul(this.alpha).mul(sin(phase).mul(.19).add(.8));
    // The lowest anchors sit just above the water line. Let the denser
    // inversion collect here instead of painting every slope equally.
    const pool = smoothstep(2.4,10,puff.y).oneMinus().mul(.71).add(.94);
    const opacity = varying(mix(intensity, veil.mul(this.mist).mul(pool), bank));
    const light = max(dot(puff.sub(cameraPosition), LOOK.sunDir).div(max(1, distance)), 0);
    const glow = light.mul(light).mul(LOOK.sunVis).mul(LOOK.night.oneMinus());
    const vapour = LOOK.fogCol.mul(1.13).add(LOOK.sunCol.mul(glow).mul(.42));
    m.colorNode = varying(mix(this.tint, vapour, bank));
    const q = uv().mul(2).sub(1), edge = max(float(1).sub(dot(q, q)), 0);
    const flow = uv().mul(vec2(.22, .095)).add(r).sub(vec2(this.clock.mul(.0035), 0));
    const ripple = texture(NOISE_TEX, flow);
    const wisps = smoothstep(.32, .92, ripple.r.mul(.72).add(ripple.g.mul(.46)));
    m.opacityNode = opacity.mul(edge).mul(mix(smoothstep(.05, .83, edge), wisps, bank));
    this.mesh = new THREE.Mesh(this.geometry, m);
    this.mesh.name = 'Ground mist and airborne particles';
    this.mesh.frustumCulled = this.mesh.visible = false;
    this.mesh.renderOrder = 1;
    this.shafts = this.makeShafts();
  }

  // Dappled light through breaks in the canopy. Reuse the mist anchors,
  // including their terrain heights. Only sparse, mid-distance banks
  // unfold into ribbons perpendicular to both the sun and the sightline.
  private makeShafts() {
    const g = new THREE.InstancedBufferGeometry();
    g.setIndex(this.geometry.index);
    for (const name of ['position', 'uv', 'weatherSeed']) g.setAttribute(name, this.geometry.getAttribute(name));
    g.instanceCount = BANKS;
    const m = new THREE.MeshBasicNodeMaterial({ transparent:true, depthWrite:false, fog:false,
      blending:THREE.AdditiveBlending, side:THREE.DoubleSide, forceSinglePass:true });
    const seed = attribute('weatherSeed', 'vec4'), r = seed.w.abs();
    const view = seed.xyz.sub(cameraPosition), distance = length(view);
    const axis = cross(LOOK.sunDir, view), separation = length(axis);
    const side = axis.div(max(.1, separation));
    const fade = smoothstep(22, 47, separation).mul(smoothstep(92, 128, distance).oneMinus());
    const u = uv().x, v = uv().y;
    const spread = fract(r.mul(123)).mul(12).add(13).mul(v.mul(-.45).add(1));
    const width = spread.mul(step(.79, r)).mul(step(.001, fade));
    const reach = fract(r.mul(67)).mul(27).add(36);
    m.positionNode = seed.xyz.sub(vec3(0, 3.6, 0)).add(LOOK.sunDir.mul(v.mul(reach)))
      .add(side.mul(u.sub(.5).mul(width)));
    const pulse = sin(this.clock.mul(.32).add(r.mul(320))).mul(.26).add(.74);
    const daylight = LOOK.sunVis.mul(LOOK.night.oneMinus());
    const intensity = varying(fade.mul(pulse).mul(daylight).mul(this.mist).mul(1.35));
    const gap = texture(NOISE_TEX, vec2(u.mul(.32).add(r), r.add(this.clock.mul(.004))));
    const striations = smoothstep(.25, .85, gap.r.mul(.67).add(gap.g.mul(.5)));
    const edge = smoothstep(.05, .5, u.sub(.5).abs()).oneMinus();
    const ends = smoothstep(0, .22, v).mul(smoothstep(.34, 1, v).oneMinus());
    m.colorNode = vec3(1, .91, .65).mul(LOOK.sunCol);
    m.opacityNode = intensity.mul(ends).mul(edge).mul(striations);
    const mesh = new THREE.Mesh(g, m);
    mesh.name = 'Sunbeams in the mist';
    mesh.frustumCulled = mesh.visible = false;
    mesh.renderOrder = 2;
    return mesh;
  }

  setTerrain(terrain: Terrain) {
    this.terrain = terrain;
    this.cellX = NaN;
  }

  private anchor(eye: THREE.Vector3) {
    const cx = Math.floor(eye.x / CELL), cz = Math.floor(eye.z / CELL);
    if (!this.terrain || (cx === this.cellX && cz === this.cellZ)) return;
    this.cellX = cx;
    this.cellZ = cz;
    let i = 0;
    for (let z = cz - RADIUS; z <= cz + RADIUS; z++) {
      for (let x = cx - RADIUS; x <= cx + RADIUS; x++) {
        const u = (x + .1 + hash2(x, z, 31) * .8) * CELL;
        const v = (z + .1 + hash2(x, z, 67) * .8) * CELL;
        const r = hash2(x, z, 71);
        const y = Math.max(0, this.terrain.heightAt(u, v)) + 1.3 + r * 1.18;
        this.seeds.setXYZW(i++, u, y, v, -r - .001);
      }
    }
    this.seeds.addUpdateRange(0, BANKS * 4);
    this.seeds.needsUpdate = true;
  }

  update(dt: number, eye: THREE.Vector3, area: Region, shower: number,
    strength: number, scale: number, detail: boolean, reduced: boolean) {
    const snow = area === 'frost', dust = area === 'sand' || area === 'cinder';
    const storm = shower > .03, ambient = detail && !reduced;
    this.mist.value = ambient && this.terrain ? this.density.value * scale * .72 : 0;
    this.shafts.visible = this.mist.value > 0 && LOOK.cloudsOn.value > 0
      && LOOK.sunVis.value * (1 - LOOK.night.value) > .04;
    // Outside the windows the same fog should still be visible. Exclude
    // only the local precipitation and specks when the camera is sheltered.
    this.mesh.visible = this.mist.value > 0 || (!this.sheltered && (storm || ambient));
    if (!this.mesh.visible) return;
    const density = lab && living.animate.value ? living.particles : 1;
    const specks = ambient ? (snow ? 190 : dust ? 150 : 108) * density : 0;
    const count = this.sheltered ? 0 : lerp(specks, PARTICLES * (.2 + .8 * strength), shower);
    this.geometry.instanceCount = BANKS + Math.floor(count * scale * (reduced ? .45 : 1));
    if (this.mist.value) this.anchor(eye);
    const wind = LOOK.wind.value, elapsed = dt * (reduced ? .45 : 1);
    this.clock.value += elapsed * wind;
    const speed = (dust ? 1.9 : .48) * wind + (lab ? living.pulse.value*.76 : 0) + shower * (dust ? 9 : snow ? 1.1 : 3.8);
    const fall = lerp(snow ? .74 : area === 'cinder' ? -.54 : .055, dust ? .7 : snow ? 2.85 : 24, shower);
    const d = this.drift.value;
    d.set((d.x + speed * elapsed) % 27, (d.y - fall * elapsed) % 16, (d.z + speed * .34 * elapsed) % 27);
    const drop = !dust && !snow;
    this.lean.value = drop ? .2 * shower : 0;
    this.size.value.set(lerp(snow ? .073 : .052, dust ? .19 : snow ? .083 : .023, shower),
      lerp(snow ? .073 : .052, dust ? .05 : snow ? .083 : .54, shower));
    this.tint.value.setHex(dust ? 0xffce8b : snow ? 0xf2fcff : 0xb5e4ff)
      .multiplyScalar((snow ? 1.9 : 1) * (1 - LOOK.night.value * .62)).lerp(this.fleck, 1 - shower);
    this.alpha.value = lerp(ambient ? .84 : 0, drop ? .49 : .97, shower);
    if (lab && living.animate.value && !snow && !dust) {
      this.tint.value.lerp(this.pollen, .52*(1-shower));
      this.alpha.value *= 1 - living.aim*.95*(1-shower);
    }
  }
}
