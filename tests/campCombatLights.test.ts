import { expect, it } from 'vitest';
import { InstancedMesh, PerspectiveCamera, PointLight, Scene, Vector3 } from 'three/webgpu';
import { Effects } from '../src/render/Effects';
import type { GameRenderer } from '../src/render/Renderer';
import type { Match } from '../src/sim/Match';
import { setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';

function setup() {
  const scene=new Scene();
  const effects=new Effects(scene,{particleScale:1,ambientK:1} as GameRenderer,[]);
  const lights=scene.children.filter((o):o is PointLight=>o instanceof PointLight);
  expect(lights).toHaveLength(2);
  return {scene,effects,lights};
}

it('keeps practice tracers and impact particles without using match lights',()=>{
  const {scene,effects,lights}=setup();
  try {
    const lamp=new PointLight(0xffcc88,3);
    scene.add(lamp);
    effects.setCombatLights(false);
    const origin=new Vector3(0,1.3,-1), target=new Vector3(0,1.4,-9);
    effects.rangeShot(origin,target,true,'rifle','bonus');
    effects.rangeShot(origin,target,false,'starfall');
    effects.accent('slash',0,1,-3,.64,0xffe3a4);
    effects.magicVariant('social',0,1,-3);
    effects.magicVariant('rally',0,1,-3);
    expect(lights.every(l=>!l.visible && l.intensity===0)).toBe(true);
    effects.update(.01,new PerspectiveCamera(),null);
    expect((scene.getObjectByName('Combat tracer ribbons') as InstancedMesh).count).toBe(2);
    expect((scene.getObjectByName('World particles') as InstancedMesh).count).toBeGreaterThan(0);
    expect(lights.every(l=>!l.visible && l.intensity===0)).toBe(true);
    expect([lamp.visible,lamp.intensity]).toEqual([true,3]);
  } finally {
    effects.dispose();
  }
});

it('clears old combat flashes on entering camp and restores the two lights on battle bind',()=>{
  setActiveMap(MAPS.valley);
  const {effects,lights}=setup();
  try {
    effects.explosion(0,1,-5,9);
    expect(lights.some(l=>l.visible && l.intensity>0)).toBe(true);
    effects.setCombatLights(false);
    expect(lights.every(l=>!l.visible && l.intensity===0)).toBe(true);
    effects.bind({ev:{on(){}},terrain:{heightAt:()=>0}} as unknown as Match);
    expect(lights.every(l=>l.visible && l.intensity===0)).toBe(true);
    effects.explosion(0,1,-5,9);
    expect(lights.some(l=>l.visible && l.intensity>0)).toBe(true);
  } finally {
    effects.dispose();
  }
});
