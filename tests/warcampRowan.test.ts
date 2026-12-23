import { describe, expect, it, onTestFinished } from 'vitest';
import * as THREE from 'three/webgpu';
import type { Game } from '../src/Game';
import { Settings } from '../src/core/Settings';
import { characterKit, characterMid } from '../src/render/creatures/Species';
import { site } from '../src/warcamp/Places';
import { Residents } from '../src/warcamp/Residents';
import { rowan } from '../src/warcamp/Rowan';
import { ColliderWorld } from '../src/world/Colliders';

function camp() {
  const camera=new THREE.PerspectiveCamera(75,16/9);
  const residents=new Residents({
    gr:{scene:new THREE.Scene(),camera,hour:12},
    terrain:{heightAt:()=>4},col:new ColliderWorld(),settings:new Settings()
  } as unknown as Game);
  onTestFinished(()=>residents.dispose());
  const marshal=residents.locate(site('command').host)!.actor;
  function frame(distance:number, actor=marshal) {
    camera.position.set(0,5.7,-distance);
    actor.tick(.05,0,0,0);
    actor.root.updateMatrixWorld(true);
    const meshes:THREE.Mesh[]=[];
    actor.root.traverseVisible(o=>{if(o instanceof THREE.Mesh)meshes.push(o)});
    return meshes;
  }
  return {residents,marshal,frame};
}

function checkGeometry(meshes:THREE.Mesh[]) {
  for(const mesh of meshes){
    expect(mesh.matrixWorld.elements.every(Number.isFinite)).toBe(true);
    for(const key of ['position','normal','color']){
      const attr=mesh.geometry.getAttribute(key);
      expect(attr.count).toBeGreaterThan(0);
      expect(attr.array.every(Number.isFinite),mesh.geometry.name+' '+key).toBe(true);
    }
  }
}

describe('Marshal Rowan at the Grand War Table',()=>{
  it('keeps the lion exclusive to Rowan, including among residents who share his skeleton',()=>{
    const {residents,frame}=camp();
    const lions=residents.people.filter(p=>residents.locate(p.name)!.actor.root.userData.species==='lion');
    expect(lions.map(p=>p.name)).toEqual(['Marshal Rowan']);
    const stag=characterKit('stag',0);
    for(const name of ['Oak','Alder','Bryn']){
      const actor=residents.locate(name)!.actor;
      expect(actor.root.userData.species).toBe('stag');
      const near=frame(2,actor);
      expect(near.some(m=>m.geometry===stag.torso)).toBe(true);
      expect(near.some(m=>m.geometry===stag.tail[0])).toBe(true);
      expect(frame(45,actor).some(m=>m.geometry===characterMid('stag').torso)).toBe(true);
    }
  });

  it('retains the lion through both levels of detail, the distant silhouette and the return trip',()=>{
    const {frame}=camp(), distant=rowan.distant(), face=rowan.kit(0).expression;
    function detailed(level:0|1){
      const meshes=frame(level?15:2), kit=rowan.kit(level), stag=characterKit('stag',level);
      checkGeometry(meshes);
      for(const part of [kit.torso,kit.head,kit.tail[0]])
        expect(meshes.some(m=>m.geometry===part)).toBe(true);
      for(const part of [stag.torso,stag.tail[0],distant.torso])
        expect(meshes.some(m=>m.geometry===part)).toBe(false);
      expect(meshes.filter(m=>kit.ears.includes(m.geometry))).toHaveLength(2);
      expect(meshes.some(m=>m.geometry===face)).toBe(!level);
    }
    detailed(0);
    detailed(1);
    const far=frame(45);
    checkGeometry(far);
    for(const part of [distant.torso,distant.sleeves,distant.leg])
      expect(far.some(m=>m.geometry===part)).toBe(true);
    for(const part of [characterMid('stag').torso,rowan.kit(1).head,face])
      expect(far.some(m=>m.geometry===part)).toBe(false);
    detailed(1);
    detailed(0);
  });

  it('blinks, flicks his ears, sways his tail and raises his brows while waving',()=>{
    const {marshal,frame}=camp(), kit=rowan.kit(0);
    const near=frame(2);
    const expression=near.find(m=>m.geometry===kit.expression)!;
    const tail=near.find(m=>m.geometry===kit.tail[0])!, ears=near.filter(m=>kit.ears.includes(m.geometry));
    const tailRest=tail.quaternion.clone(), earRest=ears.map(m=>m.quaternion.clone());
    let blink=false, reopened=false, flick=false, sway=false;
    for(let i=0;i<120;i++){
      const lids=frame(2).find(m=>m.geometry===kit.lids);
      if(lids && !blink){checkGeometry([lids]);blink=true}
      if(blink&&!lids)reopened=true;
      flick ||= ears.some((m,j)=>m.quaternion.angleTo(earRest[j])>.05);
      sway ||= tail.quaternion.angleTo(tailRest)>.05;
    }
    expect({blink,reopened,flick,sway}).toEqual({blink:true,reopened:true,flick:true,sway:true});
    const arms=near.filter(m=>m.geometry===kit.upperArm), rest=arms.map(m=>m.quaternion.clone());
    const brow=expression.scale.y;
    marshal.emote('wave');
    for(let i=0;i<12;i++)frame(2);
    expect(arms.some((m,j)=>m.quaternion.angleTo(rest[j])>.25)).toBe(true);
    expect(expression.scale.y).toBeGreaterThan(brow);
  });
});
