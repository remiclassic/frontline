import { expect, it } from 'vitest';
import { Group } from 'three/webgpu';
import { artisanLook, pieceDyes } from '../src/core/ArtisanLook';
import { DEFAULT_LOOK } from '../src/core/Career';
import { collect, craft, requirements } from '../src/core/Economy';
import { newHunter, validHunter } from '../src/core/Hunts';
import { benchPatterns, benchRecipes, gearSlots, recipes } from '../src/core/Recipes';
import { FIGURE } from '../src/render/creatures/Figure';
import { characterKit } from '../src/render/creatures/Species';
import { Mantle } from '../src/warcamp/Mantle';

it('places every gear piece and armor set at one table, with all eight slots at both',()=>{
  const listed:string[]=[];
  for(const table of ['smith','tailor'] as const){
    const projects=benchRecipes(table);
    const gear=projects.filter(r=>r.kind==='gear');
    expect(new Set(gear.map(r=>gearSlots[r.id]))).toEqual(new Set(Object.values(gearSlots)));
    expect(projects.some(r=>r.kind==='build'&&r.id===table)).toBe(true);
    listed.push(...projects.filter(r=>r.kind==='gear'||r.kind==='armor').map(r=>r.id));
  }
  expect(listed.sort()).toEqual(recipes.filter(r=>r.kind==='gear'||r.kind==='armor').map(r=>r.id).sort());
});

it.each(['smith','tailor'] as const)('%s supplies the first lesson once and offers another wearable after one gathering trip',table=>{
  const list=benchRecipes(table),lesson=list[0],start=newHunter();
  expect(list.filter(r=>r.supplied)).toEqual([lesson]);
  expect(requirements(start,lesson).cost).toEqual({});
  const learned=craft(start,lesson.id,{autoEquip:false})!;
  expect(learned.inventory).toEqual(start.inventory);
  expect(learned.works.owned).toEqual([lesson.id]);
  expect(learned.works.gear).toEqual({});
  expect(craft(learned,lesson.id)).toBeNull();
  const source=table==='smith'?'scrap':'herb';
  const gathered=collect(learned,source,source,0)!.next;
  const next=list.find(r=>r.kind==='gear'&&!requirements(gathered,r).reason)!;
  expect(next.id).not.toEqual(lesson.id);
  const result=craft(gathered,next.id)!;
  expect(result.inventory).not.toEqual(gathered.inventory);
  expect(validHunter(result)).toBe(true);
});

it('renders the mixed bench wardrobe on every character at both levels of detail',()=>{
  const gear=Object.fromEntries(['mooncrown','mosscoat','sunbands','reedwraps','checktrews',
    'sabatons','rowancape','frostcollar'].map(id=>[gearSlots[id],id]));
  const outfit=artisanLook(DEFAULT_LOOK,'thornback',gear);
  expect(Object.values(outfit).filter(v=>v.startsWith('made-')).sort())
    .toEqual(Object.values(gear).map(id=>'made-'+id).sort());
  for(const id of Object.keys(FIGURE) as (keyof typeof FIGURE)[])for(const lod of [0,1] as const){
    const kit=characterKit(id,lod,'nwc',false,outfit);
    for(const mesh of [kit.head,kit.torso,kit.thigh,kit.boot,kit.shin,kit.foreArm,...kit.cape]){
      for(const key of ['position','color','normal']){
        expect(mesh.attributes[key].array.every(Number.isFinite),id+' '+key).toBe(true);
      }
    }
  }
});

it('uses distinct dyes and sewn emblems on the three new animated mantles',()=>{
  const designs=new Set<number>();
  for(const {id,colors,slot} of benchPatterns){
    expect(pieceDyes(id)).toEqual(colors);
    if(slot!=='back')continue;
    const mantle=new Mantle(new Group(),artisanLook(DEFAULT_LOOK,null,{back:id}));
    try {
      mantle.animate(.03,{turn:.7,move:1});
      const points=mantle.cloak.geometry.attributes.position;
      designs.add(points.count);
      expect(points.array.every(Number.isFinite)).toBe(true);
    }finally{mantle.dispose();}
  }
  expect(designs.size).toBe(3);
});
