import { it, expect, describe } from 'vitest';
import { Scene } from 'three/webgpu';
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
  it('adds a shop emblem at tier I and a larger landmark at tier II',()=>{
    const shops=recipes.filter(r=>r.kind==='build');
    expect(shops).toHaveLength(13);
    for(const shop of shops){
      const a=buildGuilds({[shop.id]:1},terrain);
      const b=buildGuilds({[shop.id]:2},terrain);
      expect(a.vertexCount,shop.id).toBeGreaterThan(0);
      expect(b.vertexCount,shop.id).toBeGreaterThan(a.vertexCount);
      expect(b.pos.every(Number.isFinite)).toBe(true);
    }
  });
});
