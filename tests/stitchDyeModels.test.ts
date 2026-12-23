import { describe, expect, it } from 'vitest';
import { Color, Mesh, PerspectiveCamera, Scene, type BufferGeometry, type Object3D } from 'three/webgpu';
import type { Game } from '../src/Game';
import { DEFAULT_LOOK, cosmetic } from '../src/core/Career';
import { dyes } from '../src/core/StitchDyes';
import { dyeKey, dyeStyle, emptyFit, stitchId, stitchLook, stitches, tryStitch, type DyeBook, type StitchFit } from '../src/core/Stitches';
import { CULTURE } from '../src/render/creatures/Culture';
import { characterKit, characterMid, CLASS_CHARACTER } from '../src/render/creatures/Species';
import { CampActor } from '../src/warcamp/CampActor';
import { ViewModel } from '../src/render/ViewModel';

// Twelve different pigments make cross-piece leaks visible, including the
// shoulders and the plate which share one mesh in the articulated model.
const swatches=(part:number)=>dyes.slice(part*3,part*3+3);
const base={...DEFAULT_LOOK,badge:'star'};
const mixed:StitchFit=['S05','S06','S07','S08'];
function paint(fit:StitchFit,skip=-1,owned:string[]=[]){
  const book:DyeBook={};
  fit.forEach((id,i)=>{
    if(!id||i===skip)return;
    const [a,b,c]=swatches(i);
    book[dyeKey(id,i)]=[a.id,b.id,c.id];
  });
  return stitchLook(base,fit,owned,book);
}
function has(g:BufferGeometry,hex:number){
  const {r,g:green,b}=new Color(hex),c=g.attributes.color;
  if(!c)return false;
  for(let i=0;i<c.count;i++){
    if(Math.abs(c.getX(i)-r)+Math.abs(c.getY(i)-green)+Math.abs(c.getZ(i)-b)<1e-5)return true;
  }
  return false;
}
function palette(g:BufferGeometry,part:number){
  return swatches(part).every(d=>has(g,d.color));
}
function rendered(root:Object3D,part:number){
  let found=false;
  root.traverse(child=>{if(child instanceof Mesh&&palette(child.geometry,part))found=true;});
  return found;
}

describe('Stitch dye rendering',()=>{
  for(const lod of [0,1,2] as const){
    it('keeps all three channels on every design at detail '+lod,()=>{
      const missing:string[]=[];
      for(const s of stitches){
        const fit=tryStitch(s,emptyFit()),look=paint(fit);
        let meshes:BufferGeometry[];
        if(lod===2){
          const k=characterMid('fox','nwc',look);
          meshes=[k.torso,k.arms,k.torso,k.torso];
        }else{
          const k=characterKit('fox',lod,'nwc',false,look);
          meshes=[k.head,k.torso,k.torso,k.cape[0]];
        }
        fit.forEach((id,i)=>{
          if(id)for(const d of swatches(i))if(!has(meshes[i],d.color))missing.push(id+' '+i+' '+d.id);
        });
      }
      expect(missing).toEqual([]);
    },30000);
  }

  it('reuses unaffected pieces, including the cloak when the plate is dyed',()=>{
    for(const id of Object.values(CLASS_CHARACTER)){
      const build=(skip=-1)=>characterKit(id,0,'aurora',false,paint(mixed,skip));
      const kit=build(),otherHead=build(0),otherShoulders=build(1),otherPlate=build(2),otherCape=build(3);
      expect(otherHead.head).not.toBe(kit.head);
      expect(otherHead.torso).toBe(kit.torso);
      expect(otherShoulders.torso).not.toBe(kit.torso);
      expect(otherShoulders.head).toBe(kit.head);
      expect(otherShoulders.upperArm).toBe(kit.upperArm);
      expect(otherPlate.upperArm).not.toBe(kit.upperArm);
      expect(otherPlate.foreArm).not.toBe(kit.foreArm);
      expect(otherPlate.boot).not.toBe(kit.boot);
      expect(otherCape.cape[0]).not.toBe(kit.cape[0]);
      expect(otherCape.boot).toBe(kit.boot);
      kit.cape.forEach((g,i)=>expect(otherPlate.cape[i]).toBe(g));
      expect(has(kit.torso,cosmetic('badge','star').colors![0])).toBe(true);
      expect(has(kit.torso,CULTURE.aurora.primary)).toBe(true);
      expect(kit.tail[0]).toBe(otherPlate.tail[0]);
      expect(kit.ears[0]).toBe(otherHead.ears[0]);
      expect(build().torso).toBe(kit.torso);
    }
  },30000);

  it('distinguishes the same distant equipment with different colours in any order',()=>{
    const build=(skip=-1)=>characterMid('badger','nwc',paint(mixed,skip));
    const first=build(0),dyed=build(),pad=build(1),plate=build(2),cape=build(3);
    expect(first.torso).not.toBe(dyed.torso);
    expect(pad.torso).toBe(dyed.torso);
    expect(pad.arms).not.toBe(dyed.arms);
    expect(plate.leg).not.toBe(dyed.leg);
    expect(cape.torso).not.toBe(dyed.torso);
    expect(cape.arms).toBe(dyed.arms);
    expect(palette(dyed.torso,0)).toBe(true);
    expect(palette(dyed.arms,1)).toBe(true);
    expect(palette(dyed.torso,2)).toBe(true);
    expect(palette(dyed.torso,3)).toBe(true);
    expect(build(0).torso).toBe(first.torso);
  });

  it('updates only the embroidered yoke when another loop closes',()=>{
    const fit:StitchFit=['40','40','40','40'];
    const ids=stitches.slice(0,40).map(s=>s.id);
    const build=(owned:string[])=>characterKit('owl',0,'nwc',false,paint(fit,-1,owned));
    const before=build(ids.slice(1)),after=build(ids);
    expect(before.cape[0]).not.toBe(after.cape[0]);
    expect(before.cape[1]).toBe(after.cape[1]);
    expect(before.torso).toBe(after.torso);
    expect(before.head).toBe(after.head);
    expect(before.foreArm).toBe(after.foreArm);
    expect(palette(after.cape[0],3)).toBe(true);
  });

  it('updates both Warcamp sleeve caches without repainting a neighbouring player',()=>{
    const game={gr:{scene:new Scene()}} as Game;
    const actor=(skip=-1)=>new CampActor(game,1,'leader',paint(mixed,skip),true);
    const a=actor(1),b=actor();
    try{
      for(const body of b.root.children){
        expect(rendered(body,1)).toBe(true);
        expect(rendered(body,3)).toBe(true);
      }
      for(const body of a.root.children)expect(rendered(body,1)).toBe(false);
    }finally{a.dispose();b.dispose();}
  });

  it('refreshes both first-person cuffs only when an arm style changes',()=>{
    const look=paint(mixed),vm=new ViewModel(new PerspectiveCamera(),0,look);
    try{
      const first=vm.arms[0];
      vm.setCharacter('fox',{...look,helmet:'standard'});
      expect(vm.arms[0]).toBe(first);
      vm.setCharacter('fox',look);
      const accent=dyes.at(-1)!;
      look.gloves=look.uniform=dyeStyle(stitchId('S07'),[null,null,accent.id]);
      vm.setCharacter('fox',look);
      expect(vm.arms[0]).not.toBe(first);
      for(const arm of vm.arms)expect(has(arm.forearm.geometry,accent.color)).toBe(true);
      vm.setCharacter('fox',paint(mixed));
      for(const arm of vm.arms)expect(palette(arm.forearm.geometry,2)).toBe(true);
    }finally{vm.dispose();}
  });
});
