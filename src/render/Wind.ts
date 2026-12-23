import type { Node } from 'three/webgpu';
import { attribute, modelWorldMatrix, vec4, mix, positionGeometry, positionLocal, sin, smoothstep, vec3 } from 'three/tsl';
import { living as w, worldWind as wind } from './LivingWorld';

// Use a common world-space phase for a blade, a branch and a passing cape.
// positionLocal already includes Three's batch and instance transforms.
function field(p: Node<'vec3'>) {
  const phase = p.x.mul(.31).add(p.z.mul(.14)).sub(w.clock.mul(1.45));
  const curl = sin(phase.mul(2.1).add(p.z.mul(wind.spatialVariation)).add(p.x.mul(.43)));
  const eddy = sin(phase).mul(.42).add(curl.mul(wind.turbulence));
  const wave = w.breeze.mul(eddy.add(1)).add(w.pulse.mul(sin(phase.add(1.57)).mul(.25).add(.75)));
  const distance = p.sub(w.eye).length();
  const fade = smoothstep(w.range.mul(.56), w.range, distance).oneMinus();
  return {wave, curl, fade};
}

function offset(force: Node<'float'>, curl: Node<'float'>) {
  const [x,z] = wind.direction;
  return vec3(x, curl.mul(.105).sub(.09), curl.mul(.22).add(z)).mul(force);
}

export function windPlants(original: Node<'vec3'>, press: Node<'vec3'>, tree?: Node<'vec2'>) {
  const h = positionGeometry.y.max(0);
  const {wave, curl, fade} = field(positionLocal);
  if(tree){
    const flutter=sin(positionLocal.x.mul(2).add(positionLocal.z).sub(w.clock.mul(5)))
      .mul(tree.y).mul(w.detail).mul(.026).mul(fade);
    const bend=tree.x.mul(wind.canopyInfluence).add(flutter).mul(wave).mul(fade).mul(w.trees);
    return mix(original,positionLocal.add(offset(bend,curl)),w.animate);
  }
  const tips = smoothstep(.012, .42, h);
  const low = smoothstep(.5,1.8,h).oneMinus();
  const stems = low.mul(tips).mul(.115 * wind.grassInfluence).mul(w.grass);
  // Filter out trunk motion at the root and retain the common branch bend
  // where clusters meet. The little transverse nod is strongest on flowers.
  const crown = smoothstep(1.45,9,h).mul(wind.canopyInfluence);
  const wood = smoothstep(.12,1.7,h).mul(.11 * wind.bushInfluence).add(crown);
  const force = stems.add(wood.mul(low.oneMinus()).mul(w.trees)).mul(wave).mul(fade);
  const live = positionLocal.add(offset(force, curl)).add(press.mul(w.grass.min(1)));
  return mix(original, live, w.animate);
}

export function windBanner(original: Node<'vec3'>, weight: Node<'float'>, flagPhase?: number | Node<'float'>) {
  const p = positionGeometry;
  // Embroidery and backing have unrelated tessellation. A wave sampled
  // per vertex would drive one through the other. Sample once per hoist,
  // then shear every layer by the same linear distance below its pin.
  const pin = flagPhase === undefined ? attribute('hoist','vec3') : modelWorldMatrix.mul(vec4(0,0,0,1)).xyz;
  const {wave, curl, fade} = field(pin);
  const phase = w.clock.mul(2.73).add(pin.y.mul(1.24)).add(pin.x.mul(.32)).add(pin.z.mul(.23));
  const ripple = sin(phase).mul(.65).add(curl.mul(.19)).add(.49);
  const edge = flagPhase === undefined ? ripple :
    sin(p.x.mul(4.14).sub(w.clock.mul(3.7)).add(flagPhase).add(p.y.mul(.62))).add(.25);
  const amplitude = wave.mul(.86).add(w.breeze.mul(1.3)).mul(w.banners)
    .mul(wind.bannerInfluence).mul(fade).min(1.29);
  const force = weight.mul(amplitude);
  const bend = flagPhase === undefined ? vec3(edge.mul(.71), edge.mul(.12), edge.mul(.78))
    : vec3(0, edge.mul(.23), edge);
  return mix(original, p.add(bend.mul(force)), w.animate);
}

// Static batches use one optional attribute. The sign selects hanging fabric,
// low plants or tall blossom branches. Paving never moves.
export function streetMotion(clothOnly=false) {
  const tag = attribute('streetDetail','float');
  const {wave, curl, fade} = field(positionLocal);
  const plants = tag.greaterThan(4).select(0, tag.greaterThan(1).select(tag.sub(2).max(0).mul(w.trees), tag.max(0).mul(w.grass)));
  const code = tag.negate().max(0);
  const sway = sin(w.clock.mul(2.25).add(code.floor().mul(.437))).mul(.61).add(.58);
  const cloth = code.fract().mul(w.banners).mul(w.breeze.add(w.pulse)).mul(sway);
  const flutter = vec3(.64, .16, .52).mul(cloth);
  const delta = clothOnly ? flutter : offset(plants.mul(wave), curl).add(flutter);
  return positionLocal.add(delta.mul(fade.mul(w.animate)));
}
