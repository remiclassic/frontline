import { Vector3 } from 'three/webgpu';
import { cameraPosition, dot, max, normalize, normalWorld, positionWorld, pow, smoothstep, uniform, vec3, vertexColor } from 'three/tsl';
import { actorMat, LOOK } from '../render/Look';

// Keep one graph for each geometry layout. The artist's bounce, rim light
// and velvet coefficients vary per material without changing the program.
type Paint = 'cloth' | 'face' | [number, number, number];
const bounce = uniform(new Vector3()).onObjectUpdate(({ material }, node) => {
  const paint: Paint = material!.userData.campPaint;
  if (paint === 'cloth') return node.value.setScalar(.144 - .067 * LOOK.night.value);
  if (paint === 'face') return node.value.set(.39, .35, .32).multiplyScalar(1 - .62 * LOOK.night.value);
  return node.value.fromArray(paint);
});
const rim = uniform(new Vector3()).onObjectUpdate(({ material }, node) => {
  switch (material!.userData.campPaint) {
    case 'cloth': return node.value.set(.61,.36,.12);
    case 'face': return node.value.set(.25,.13,.052);
    default: return node.value.setScalar(0);
  }
});
const cloth = uniform(0).onObjectUpdate(({ material }) => Number(material!.userData.campPaint === 'cloth'));
const eye=normalize(cameraPosition.sub(positionWorld));
const edge=pow(max(dot(normalWorld,eye).oneMinus(),0),2.6);
const glint=max(dot(normalWorld,LOOK.sunDir).add(.36),0).mul(LOOK.sunVis).mul(LOOK.night.oneMinus());
const velvet=smoothstep(.12,.31,vertexColor().r.sub(vertexColor().g.mul(3))).mul(cloth);
const light=LOOK.sunCol.mul(glint).mul(edge).mul(rim)
  .mul(vec3(1).sub(velvet.mul(vec3(.57,.91,.96))))
  .add(vertexColor().rgb.mul(bounce));

export function campPaint(paint: Paint) {
  const material = actorMat.clone();
  material.userData.campPaint = paint;
  material.emissiveNode = light;
  return material;
}
