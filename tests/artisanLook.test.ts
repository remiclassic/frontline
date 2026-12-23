import { it, expect, describe } from 'vitest';
import { Mesh, Scene } from 'three/webgpu';
import { DEFAULT_LOOK, cosmetic } from '../src/core/Career';
import { artisanLook, armorDyes, coachPaint } from '../src/core/ArtisanLook';
import { gearSlots, recipes } from '../src/core/Recipes';
import { characterKit } from '../src/render/creatures/Species';
import { WorksView, buildGuilds } from '../src/warcamp/WorksView';
import type { Terrain } from '../src/world/Terrain';

const terrain={heightAt:()=>4} as Terrain;
describe('Warcamp workshop models',()=>{
  it('builds unique helms and plated coats at both rig resolutions without touching the base wardrobe',()=>{
    const ordinary=characterKit('fox',0);
    for(const lod of [0,1] as const){
      const helms=new Set(), shoulders=new Set();
      for(const armor of Object.keys(armorDyes)) {
        const style=artisanLook(DEFAULT_LOOK,armor,{});
        const kit=characterKit('fox',lod,'nwc',false,style);
        helms.add(kit.head); shoulders.add(kit.torso);
        for(const mesh of [kit.torso,kit.head,kit.thigh,kit.boot,kit.foreArm,...kit.cape]){
          expect(mesh.attributes.position.array.every(Number.isFinite)).toBe(true);
          expect(mesh.attributes.color.array.every(Number.isFinite)).toBe(true);
        }
        expect(cosmetic('gloves',style.gloves).colors).toBeDefined();
      }
      expect(helms.size).toBe(6); expect(shoulders.size).toBe(6);
    }
    expect(characterKit('fox',0).torso).toBe(ordinary.torso);
    expect(artisanLook(DEFAULT_LOOK,null,{})).toBe(DEFAULT_LOOK);
  });
  it('applies every independent item without hiding the rest of the set',()=>{
    for(const [id,slot] of Object.entries(gearSlots)){
      const base=artisanLook(DEFAULT_LOOK,'thornback',{});
      const style=artisanLook(DEFAULT_LOOK,'thornback',{[slot]:id});
      const before=characterKit('rabbit',0,'nwc',false,base);
      const after=characterKit('rabbit',0,'nwc',false,style);
      const parts=(kit:typeof before)=>[kit.torso,kit.head,kit.thigh,kit.boot,kit.foreArm,kit.cape[0]];
      const baseline=parts(before);
      expect(parts(after).some((mesh,i)=>mesh!==baseline[i]),id).toBe(true);
    }
  });
  it('rebuilds all eight distinct vehicle displays, retaining one model at a time',()=>{
    const scene=new Scene(),works=new WorksView(scene,terrain),models=new Set();
    for(const vehicle of Object.keys(coachPaint)){
      works.refresh({vehicle,buildings:{}});
      const group=scene.getObjectByName('Guild improvements')!;
      expect(group.children.length).toBe(2);
      const root=group.children[0];
      expect(root.position.x).toBe(43);
      models.add(root);
      works.refresh({vehicle,buildings:{}});
      expect(group.children[0]).toBe(root);
    }
    expect(models.size).toBe(8);
    works.dispose();
    expect(scene.children).toHaveLength(0);
  });
  it('raises a distinct skyline at each tier, leaving the original settlement clear at level zero',()=>{
    const shops=recipes.filter(r=>r.kind==='build');
    expect(shops).toHaveLength(13);
    expect(buildGuilds({},terrain).vertexCount).toBe(0);
    for(const shop of shops){
      const a=buildGuilds({[shop.id]:1},terrain);
      const b=buildGuilds({[shop.id]:2},terrain);
      expect(a.vertexCount,shop.id).toBeGreaterThan(0);
      expect(b.vertexCount,shop.id).toBeGreaterThan(a.vertexCount);
      expect(b.pos.every(Number.isFinite)).toBe(true);
      const first=a.build(),second=b.build();
      expect(second.boundingBox!.max.y-first.boundingBox!.max.y,shop.id).toBeGreaterThan(.9);
      first.dispose();second.dispose();
    }
  });
  it('removes only the upgraded chimneys when comparing tiers or leaving the camp',()=>{
    const scene=new Scene(),base={x:123,y:9,z:3,kind:'chimney' as const},smokers=[base];
    const view=new WorksView(scene,terrain,smokers);
    view.refresh({vehicle:null,buildings:{smith:2,foundry:2}});
    expect(smokers).toHaveLength(4);
    view.refresh({vehicle:null,buildings:{smith:1}});
    expect(smokers).toHaveLength(2);
    expect(smokers[1].y).toBeCloseTo(12.51);
    view.dispose();
    expect(smokers).toEqual([base]);
  });
  it('animates only completed machinery and releases it when leaving a preview',()=>{
    const scene=new Scene(),view=new WorksView(scene,terrain);
    const group=scene.getObjectByName('Guild improvements')!;
    const set=(level:number)=>view.refresh({vehicle:null,buildings:{lab:level,mill:level,workshop:level}});
    set(1);
    expect(group.children).toHaveLength(1);
    set(2);
    expect(group.children).toHaveLength(4);
    const rotors=group.children.filter(m=>m.userData.spinSpeed) as Mesh[];
    expect(rotors).toHaveLength(3);
    let disposed=0;
    const angles=rotors.map(m=>m.rotation.z);
    for(const m of rotors)m.geometry.addEventListener('dispose',()=>disposed++);
    view.tick(1);
    set(2);
    expect(disposed).toBe(0);
    rotors.forEach((m,i)=>expect(m.rotation.z).not.toBe(angles[i]));
    set(0);
    expect(disposed).toBe(3);
    expect(group.children).toHaveLength(0);
    view.dispose();
  });
});
