import { expect, it } from 'vitest';
import { Mesh, PerspectiveCamera, type BufferGeometry } from 'three/webgpu';
import { arsenal } from '../src/core/Arsenal';
import { DEFAULT_LOOK } from '../src/core/Career';
import { patterns, type Paint } from '../src/core/Lacquer';
import { printBlock, patternPixels, tileSize } from '../src/render/LacquerArt';
import { ViewModel } from '../src/render/ViewModel';
import { InteractionPose } from '../src/render/InteractionPose';
import { characterKit } from '../src/render/creatures/Species';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { Soldier } from '../src/sim/Soldier';

const equal=(a:ArrayLike<number>,b:ArrayLike<number>)=>{
  if(a.length!==b.length)return false;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
  return true;
};
const colors=(g:BufferGeometry)=>g.attributes.color.array;
const paints=Object.fromEntries(arsenal.map(({id},i)=>[id,patterns[i%patterns.length]]));
const look={...DEFAULT_LOOK,paints};

it('prints a different three-pigment repeat for every design even with a shared palette',()=>{
  const shapes=new Set<string>();
  for(const p of patterns){
    const paint:Paint={...p,colors:[0xfe1111,0x11fe11,0x1111fe]};
    const pixels=patternPixels(paint),block=printBlock(paint);
    expect(pixels.length).toBe(tileSize*tileSize*4);
    for(let i=0;i<3;i++)expect(block.filter(x=>x===i).length,p.id).toBeGreaterThan(100);
    shapes.add(block.join(''));
  }
  expect(shapes.size).toBe(32);
});

it('covers every catalogue item in the studio and the actor batch while retaining original shapes',()=>{
  const vm=new ViewModel(new PerspectiveCamera(),0,look);
  const pose=new InteractionPose(undefined,paints),plain=new InteractionPose();
  const shared=characterKit('fox',1).gun;
  try{
    for(const {id} of arsenal){
      const m=vm.modelFor(id),g=m.mesh.geometry;
      expect(g.attributes.lacquer.count,id).toBe(g.attributes.position.count);
      expect(g.attributes.lacquer.array.every(Number.isFinite),id).toBe(true);
      if(m.mag)expect(m.mag.material).toBe(m.mesh.material);
      const normal=plain.defaultModel(id,shared),dyed=pose.defaultModel(id,shared);
      expect(equal(normal.attributes.position.array,dyed.attributes.position.array),id).toBe(true);
      expect(equal(colors(normal),colors(dyed)),id).toBe(false);
      expect(pose.carriedModel(id,shared),id).toBe(dyed);
    }
  }finally{vm.dispose();}
},30000);

it('restores the original material on wardrobe changes, retaining charms and glow',()=>{
  const initial={...DEFAULT_LOOK,charm:'band'};
  const vm=new ViewModel(new PerspectiveCamera(),0,initial);
  try{
    const m=vm.modelFor('stormwing'),g=m.mesh.geometry,base=colors(g).slice();
    const charm=m.mesh.children.at(-1) as Mesh,ornament=colors(charm.geometry).slice();
    const item={...initial,paints:{stormwing:patterns[1]}};
    vm.setCharacter('fox',item);
    expect(vm.modelFor('rifle').mesh.material).toBe(vm.layer.equipment);
    const painted=colors(g).slice();
    expect(equal(base,painted)).toBe(false);
    m.pulse!(.42);
    expect(equal(colors(g),painted)).toBe(false);
    m.pulse!(-1);
    expect(equal(colors(g),painted)).toBe(true);
    let disposed=false;
    (m.mesh.material as Mesh['material'] & {addEventListener:(name:string,fn:()=>void)=>void})
      .addEventListener('dispose',()=>{disposed=true;});
    vm.setCharacter('fox',initial);
    expect(disposed).toBe(true);
    expect(m.mesh.material).toBe(vm.layer.equipment);
    expect(equal(base,colors(g))).toBe(true);
    expect(g.hasAttribute('lacquer')).toBe(false);
    expect(equal(colors(charm.geometry),ornament)).toBe(true);
  }finally{vm.dispose();}
});

it('keeps the painted and original batch models separate on neighbouring rigs',()=>{
  const rigs=[look,DEFAULT_LOOK,look].map(l=>new CharacterRig(new Soldier(1,'',0,'leader'),l));
  try{
    for(const r of rigs)r.showLoadout('rifle','pistol','sabre');
    for(const id of ['rifle','pistol','sabre']){
      const [a,b,c]=rigs.map(r=>(r.root.getObjectByName('Stowed · '+id) as Mesh).geometry);
      expect(a).toBe(c);
      expect(equal(colors(a),colors(b)),id).toBe(false);
    }
  }finally{for(const r of rigs)r.disposeCape();}
});
