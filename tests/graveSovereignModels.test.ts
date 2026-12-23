import { expect, it } from 'vitest';
import type { BufferGeometry } from 'three/webgpu';
import { DEFAULT_LOOK } from '../src/core/Career';
import { undeadLook } from '../src/core/HollowNight';
import { expressiveHead } from '../src/render/creatures/Faces';
import { characterKit, CLASS_CHARACTER } from '../src/render/creatures/Species';
import { FieldCape } from '../src/render/creatures/FieldCape';

const legendary=undeadLook(DEFAULT_LOOK,'graveking');
const dawn=undeadLook(DEFAULT_LOOK,'dawnwoken');

function ember(g:BufferGeometry){
  const color=g.attributes.color;
  for(let i=0;i<color.count;i++){
    const r=color.getX(i);
    if(r>1.6&&color.getY(i)<r*.87&&color.getZ(i)<r*.35)return true;
  }
  return false;
}

it.each(Object.values(CLASS_CHARACTER))('fits Grave Sovereign to %s at both distances and preserves the other outfits',id=>{
  for(const lod of [0,1] as const){
    const kit=(look:typeof DEFAULT_LOOK)=>characterKit(id,lod,'nwc',false,look);
    const base=kit(DEFAULT_LOOK), first=kit(dawn), king=kit(legendary);
    for(const g of [king.head,king.torso,king.foreArm,king.cape[0]])expect(ember(g)).toBe(true);
    for(const g of [base.head,first.head,first.torso,first.foreArm])expect(ember(g)).toBe(false);
    king.head.computeBoundingBox();
    expect(king.head.boundingBox!.max.y).toBeGreaterThan(.46);
    expect(king.head.boundingBox!.max.x).toBeGreaterThan(.26);
    king.torso.computeBoundingBox();
    first.torso.computeBoundingBox();
    expect(king.torso.boundingBox!.max.x).toBeGreaterThan(first.torso.boundingBox!.max.x+.06);
    for(const g of [king.head,king.torso,king.foreArm,king.thigh,king.shin,king.boot,...king.ears,...king.tail,...king.cape]){
      for(const attr of Object.values(g.attributes)){
        expect(attr.count).toBe(g.attributes.position.count);
        expect(attr.array.every(Number.isFinite)).toBe(true);
      }
    }
    expect(king.earPos).toEqual(base.earPos);
    expect(king.tailLen).toEqual(base.tailLen);
    expect(king.tail[0]).not.toBe(first.tail[0]);
    expect(kit(legendary).tail[0]).toBe(king.tail[0]);
    expect(kit(DEFAULT_LOOK).head).toBe(base.head);
    expect(kit(dawn).torso).toBe(first.torso);
    if(lod===0){
      const eyes=expressiveHead(id,king.head).expression;
      const normal=expressiveHead(id,base.head).expression;
      expect(eyes.attributes.position.count).toBe(normal.attributes.position.count);
      expect(ember(eyes)).toBe(true);
      expect(ember(normal)).toBe(false);
      const cloth=new FieldCape(king.cape,king.capeDrop);
      cloth.pose(.7,.94,1);
      expect(cloth.mesh.geometry.attributes.normal.array.every(Number.isFinite)).toBe(true);
      cloth.mesh.geometry.dispose();
    }
  }
});
