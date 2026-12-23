import { afterEach, expect, test, vi } from 'vitest';
import type { Game } from '../src/Game';
import { CLASS_IDS } from '../src/config';
import { Career, DEFAULT_LOOK, EXTRA_LOOK } from '../src/core/Career';
import { CLASS_CHARACTER, characterKit } from '../src/render/creatures/Species';
import { paw } from '../src/render/viewmodel/Paws';
import { Fitting } from '../src/warcamp/Fitting';
import type { BufferGeometry } from 'three/webgpu';

afterEach(()=>vi.unstubAllGlobals());
const colors=(g:BufferGeometry)=>g.attributes.color.array;
const different=(g:BufferGeometry,h:BufferGeometry)=>{
  const a=colors(g),b=colors(h);
  expect(g).not.toBe(h);
  expect(a.length!==b.length||a.some((n,i)=>n!==b[i])).toBe(true);
};

test('each piece changes its own parts across both detail levels on all eight characters',()=>{
  const outfit={...DEFAULT_LOOK,gloves:'tan',boots:'red',cape:'brook',scarf:'sage',badge:'star',shoulders:'steel'};
  for(const cls of CLASS_IDS)for(const level of [0,1] as const){
    const id=CLASS_CHARACTER[cls]!,kit=characterKit(id,level,'nwc',false,DEFAULT_LOOK);
    const tuned=characterKit(id,level,'nwc',false,outfit);
    for(const part of ['foreArm','shin','boot','torso'] as const)different(kit[part],tuned[part]);
    for(const piece of ['scarf','shoulders','badge'] as const)
      different(kit.torso,characterKit(id,level,'nwc',false,{...DEFAULT_LOOK,[piece]:outfit[piece]}).torso);
    for(const i of [0,1])different(kit.cape[i],tuned.cape[i]);
    expect(tuned.head).toBe(kit.head);
    expect(kit.torso).toBe(characterKit(id,level).torso);
    expect(tuned.torso).toBe(characterKit(id,level,'nwc',false,outfit).torso);
    expect([tuned.torso,tuned.boot,tuned.foreArm].every(g=>colors(g).every(Number.isFinite))).toBe(true);
  }
  const basic=paw('rabbit','wrap'),glove=paw('rabbit','wrap',0xbb793c);
  different(basic.geometry,glove.geometry);
  expect(basic.joints).toEqual(glove.joints);
  basic.geometry.dispose();glove.geometry.dispose();
});

test('legacy careers and outfits merge new defaults and retain their original gear',()=>{
  const old={uniform:'standard',helmet:'standard',pack:'standard',camo:'none',charm:'none',vehicle:'standard'};
  const data=new Map([
    ['frontline.career.v1',JSON.stringify({look:old})],
    ['frontline.warcamp.preset.v1.1',JSON.stringify({cls:'engineer',kit:'aid',look:old})]
  ]);
  vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)});
  const g={choice:{cls:'leader'},career:new Career()} as Game,fit=new Fitting(g);
  expect(g.career.data.look).toEqual(DEFAULT_LOOK);
  for(const part of Object.keys(EXTRA_LOOK))expect(fit.panel('tailor')).toContain('data-camp="fit:slot-'+part+'"');
  fit.act('slot-cape');fit.act('look-brook');fit.act('apply');
  expect(new Career().data.look.cape).toBe('brook');
  fit.act('slot-celebration');fit.act('look-bow');fit.act('apply');
  expect(g.career.data.look.celebration).toBe('cheer');
  fit.panel('barracks');fit.act('load-1');
  expect(g.choice.cls).toBe('engineer');
  expect(new Career().data.look).toEqual(DEFAULT_LOOK);
  fit.dispose();
});
