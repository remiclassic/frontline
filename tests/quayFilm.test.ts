import { expect, it, vi, afterEach } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { CLASS_IDS } from '../src/config';
import type { Game } from '../src/Game';
import { DEFAULT_LOOK } from '../src/core/Career';
import { QuayStage } from '../src/render/QuayStage';
import { quayScript } from '../src/ui/QuayFilm';

afterEach(()=>vi.unstubAllGlobals());

it('gives Rivet the Captain’s lines, remembers both the race and the rescue and leaves the decision to the player',()=>{
  const hero={cls:'engineer',look:DEFAULT_LOOK} as const;
  const start=quayScript({...hero,scene:'intro'});
  expect(start.some(line=>line[2]==='Rivet')).toBe(false);
  const turn=(won:boolean)=>quayScript({...hero,scene:'turn',won});
  expect(turn(true)[0][3]).not.toEqual(turn(false)[0][3]);
  expect(turn(false).at(-1)?.[3]).toMatch(/alongside or light/i);
  const pier=quayScript({...hero,scene:'pier',route:'beacon'});
  expect(pier[0][3]).toMatch(/light/);
  expect(pier.some(line=>line[3].includes('I still have that cup'))).toBe(true);
  expect(quayScript({...hero,scene:'pier',route:'alongside'})[0][3]).toMatch(/passenger/);
});

// No GPU or screenshot comparison needed to test the physical contact and
// framing of each skeleton. Use a blank surface for the shadow texture.
it.each(CLASS_IDS)('%s takes the pennant in costume and stays in frame',cls=>{
  vi.stubGlobal('matchMedia',()=>({matches:false}));
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>({
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){},
  })})});
  const game={settings:{data:{}},gr:{renderGameplayScene(){},renderer:{render(){}}}} as unknown as Game;
  const look={...DEFAULT_LOOK,uniform:'winter',cape:'brook'};
  const film=new QuayStage(game,{cls,look,scene:'intro'});
  const hero=film['captain'];
  try {
    expect(!!film['rivet']).toBe(cls!=='engineer');
    expect(hero.body.cls).toBe(cls);
    expect(hero.rig['wardrobe']).toEqual(look);
    const camera=film['camera'];
    for(const [w,h] of [[1280,800],[390,844]]){
      vi.stubGlobal('innerWidth',w);vi.stubGlobal('innerHeight',h);
      for(let i=0;i<5;i++)film.render('offer','Iona',1,.05);
      const paw=hero.rig.joints.paws[0].mesh.getWorldPosition(new Vector3());
      expect(paw.distanceTo(film['flag'].position)).toBeLessThan(.1);
      film.render('captain','Captain',.5,.05);
      camera.updateMatrixWorld(true);
      const head=hero.rig.joints.head.getWorldPosition(new Vector3()).project(camera);
      expect(Math.abs(head.x)).toBeLessThan(.74);
      expect(Math.abs(head.y)).toBeLessThan(.68);
    }
  }finally{film.dispose()}
  expect(film['scene'].children).toHaveLength(0);
});
