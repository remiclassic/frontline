import { expect, it } from 'vitest';
import { Color, type BufferGeometry } from 'three/webgpu';
import { DEFAULT_LOOK } from '../src/core/Career';
import { dawnwokenLook } from '../src/core/HollowNight';
import { characterKit, CLASS_CHARACTER } from '../src/render/creatures/Species';
import { expressiveHead } from '../src/render/creatures/Faces';
import { Preview } from '../src/dev/ViewmodelPreview';

const skin=dawnwokenLook(DEFAULT_LOOK);
function hasLight(mesh:BufferGeometry) {
  const colors=mesh.attributes.color, c=new Color();
  for(let i=0;i<colors.count;i++) {
    c.fromBufferAttribute(colors,i);
    if(c.g>.94&&c.b>.5&&c.r<c.g*.56)return true;
  }
  return false;
}

it.each(Object.values(CLASS_CHARACTER))('preserves the %s rig, face animation and ordinary outfit after wearing Dawnwoken',id=>{
  for(const lod of [0,1] as const) {
    const plain=characterKit(id,lod,'nwc',false,DEFAULT_LOOK);
    const dressed=characterKit(id,lod,'nwc',false,skin);
    expect(hasLight(dressed.head)).toBe(true);
    expect(hasLight(dressed.torso)).toBe(true);
    expect(hasLight(dressed.foreArm)).toBe(true);
    expect(hasLight(plain.head)).toBe(false);
    expect(dressed.ears.length).toBe(plain.ears.length);
    expect(dressed.tail.length).toBe(plain.tail.length);
    for(const g of [dressed.head,dressed.torso,dressed.foreArm,...dressed.tail,...dressed.cape]){
      for(const attr of Object.values(g.attributes)) {
        expect(attr.count).toBe(g.attributes.position.count);
        expect(attr.array.every(Number.isFinite)).toBe(true);
      }
    }
    const again=characterKit(id,lod,'nwc',false,skin);
    expect(again.head).toBe(dressed.head);
    expect(again.tail[0]).toBe(dressed.tail[0]);
    expect(again.tail[0]).not.toBe(plain.tail[0]);
    const restored=characterKit(id,lod,'nwc',false,DEFAULT_LOOK);
    expect(restored.head).toBe(plain.head);
    expect(restored.torso).toBe(plain.torso);
    if(lod===0){
      const normal=expressiveHead(id,plain.head).expression;
      const spectral=expressiveHead(id,dressed.head).expression;
      expect(spectral.attributes.position.count).toBe(normal.attributes.position.count);
      expect(hasLight(spectral)).toBe(true);
      expect(hasLight(normal)).toBe(false);
    }
  }
});

it('changes both first-person paws without moving a joint or losing a morph target',()=>{
  const vm=new Preview().model;
  vm.setCharacter('fox',DEFAULT_LOOK);
  const poses=vm.arms.map(arm=>arm.pose);
  vm.setCharacter('fox',skin);
  vm.arms.forEach(({pose},i)=>{
    expect(hasLight(pose.geometry)).toBe(true);
    expect(hasLight(poses[i].geometry)).toBe(false);
    expect(pose.joints).toEqual(poses[i].joints);
    for(const shape of pose.geometry.morphAttributes.position!)expect(shape.count).toBe(pose.geometry.attributes.position.count);
  });
  vm.dispose();
});
