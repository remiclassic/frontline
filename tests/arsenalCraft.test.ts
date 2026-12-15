import { expect, it } from 'vitest';
import { arsenal, arsenalItem } from '../src/core/Arsenal';
import { Preview } from '../src/dev/ViewmodelPreview';
import { InteractionPose } from '../src/render/InteractionPose';
import { LOD } from '../src/render/creatures/Sculpt';
import { buildModel } from '../src/render/viewmodel/Equipment';
import { equipmentMaterial } from '../src/render/viewmodel/Surfaces';
import { arsenalArt } from '../src/ui/ArsenalArt';
import { moduleElement } from '../src/loot/Finish';
import type { Item } from '../src/loot/Types';

it('keeps all starter designs, dyes and card silhouettes on the same art path',()=>{
  const mat=equipmentMaterial();
  const colours=[0xffa300,0x427baa,0x446380];
  const profiles=new Set<string>();
  const pose=new InteractionPose();
  for(const item of arsenal){
    const model=buildModel(item.base,mat,undefined,item);
    const g=model.mesh.geometry;
    expect(g.attributes.craft.count).toBe(g.attributes.position.count);
    expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
    expect(g.attributes.color.array.every(Number.isFinite)).toBe(true);
    const small=pose.defaultModel(item.id,g);
    expect(small.attributes.position.array.every(Number.isFinite)).toBe(true);
    expect(LOD.level).toBe(0);
    if(item.id===item.base){
      const starter=buildModel(item.base,mat,colours);
      expect(starter.mesh.geometry.attributes.position.count).toBe(g.attributes.position.count);
      expect(starter.mesh.geometry.attributes.craft.array).toEqual(g.attributes.craft.array);
      starter.mesh.geometry.dispose();starter.mag?.geometry.dispose();
    }
    profiles.add(arsenalArt(item));
    g.dispose();model.mag?.geometry.dispose();
  }
  expect(profiles.size).toBe(98);
  mat.dispose();
});

it('animates the 20 enchanted items and Winterblade in place and restores the unlit state',()=>{
  const mat=equipmentMaterial();
  for(const item of arsenal.filter(a=>a.family==='hunt'||a.family==='launcher'||a.id==='winterblade')){
    const m=buildModel(item.base,mat,undefined,item);
    const attribute=m.mesh.geometry.attributes.color,original=attribute.array.slice();
    expect(m.pulse,item.name).toBeTypeOf('function');
    let bright=false;
    for(const phase of [.2,.4,.6,.8]){
      m.pulse!(phase);
      bright||=attribute.array.some((v,i)=>v>original[i]+.04);
    }
    expect(bright,item.name).toBe(true);
    m.pulse!(-1);
    expect(attribute.array.every((v,i)=>v===original[i]),item.name).toBe(true);
    m.mesh.geometry.dispose();m.mag?.geometry.dispose();
  }
  mat.dispose();
});

it('responds to a real gift then honours reduced motion and clears the glow on switching',()=>{
  const d=new Preview();
  try{
    d.select('fox','stormwing','idle');
    const g=d.model.modelFor('stormwing').mesh.geometry;
    const c=g.attributes.color,normal=c.array.slice();
    d.match.ev.emit('huntGift','stormwing');
    d.tick(.23);
    expect(c.array.some((v,i)=>v>normal[i])).toBe(true);
    d.options.data.reducedMotion=true;
    d.tick(.016);
    expect(c.array.every((v,i)=>v===normal[i])).toBe(true);
    d.options.data.reducedMotion=false;
    d.model.resetPresentation('rifle');
    expect(c.array.every((v,i)=>v===normal[i])).toBe(true);
  }finally{d.model.dispose();}
});

it('distinguishes a module’s actual element from decoration or an empty socket',()=>{
  const base={id:'a',baseId:arsenalItem('starfall')!.id} as Item;
  const cell={id:'cell',baseId:'module',affixes:[{stat:'shock',value:.3}]} as Item;
  expect(moduleElement({items:[cell],mods:{a:['cell']}},base)).toBe('shock');
  expect(moduleElement({items:[cell],mods:{}},base)).toBeUndefined();
});
