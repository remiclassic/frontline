import { afterEach, expect, it, vi } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { BankStage, type BankOptions } from '../src/render/BankStage';
import { bankScript } from '../src/ui/BankFilm';
import { CLASS_IDS } from '../src/config';
import { DEFAULT_LOOK } from '../src/core/Career';
import type { Game } from '../src/Game';

const options:BankOptions={scene:'summons',cls:'leader',look:{...DEFAULT_LOOK,scarf:'wake'},route:'alongside',first:'baker'};
afterEach(()=>vi.unstubAllGlobals());
function mockGame(){
  vi.stubGlobal('matchMedia',()=>({matches:false}));
  vi.stubGlobal('innerWidth',1200);vi.stubGlobal('innerHeight',720);
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>({
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){},fillText(){},
  })})});
  return {settings:{data:{}},gr:{renderGameplayScene(){},renderer:{render(){}}}} as unknown as Game;
}

it('branches the departure, crossing, worker testimony and gift around the saved route and first conversation',()=>{
  for(const route of ['alongside','beacon'] as const){
    const opts={...options,route};
    const pilot=route==='alongside';
    const lines=bankScript(opts).map(line=>line[3]).join(' ');
    expect(lines).toContain(pilot?'inlets':'Signal Bluff');
    const passage=bankScript({...opts,scene:'passage'});
    expect(passage.find(b=>b[0]==='guiding')![2]).toBe(pilot?'Iona':'Captain');
    expect(passage.find(b=>b[0]==='wake')![2]).toBe(pilot?'Captain':'Iona');
    const home=bankScript({...opts,scene:'home'});
    expect(home.find(b=>b[0]==='cape')![3]).toContain(pilot?'Tidekeeper':'Dawnfire');
    for(const first of ['baker','porter'] as const){
      const letters=bankScript({...opts,scene:'letters',first});
      expect(letters[0][2]).toBe(first==='porter'?'Penn':'Mara');
      expect(letters[1][2]).not.toBe(letters[0][2]);
      expect(letters.map(b=>b[0])).toContain('pass');
    }
  }
});

it.each(CLASS_IDS)('%s keeps their look, takes the brass lamp and stays framed on both screens',cls=>{
  const game=mockGame();
  const opts={...options,cls,scene:'letters'} as const;
  const set=new BankStage(game,opts);
  const hero=set['hero'];
  try{
    expect(hero.body.cls).toBe(cls);
    expect(hero.rig['wardrobe']).toEqual(opts.look);
    for(const [width,height] of [[1280,720],[390,844]]){
      vi.stubGlobal('innerWidth',width);vi.stubGlobal('innerHeight',height);
      for(let j=0;j<5;j++)set.render('pass','Iona',1,.04);
      const hand=hero.rig.joints.paws[0].mesh.getWorldPosition(new Vector3());
      const bail=set['lamp'].localToWorld(new Vector3(0,.591,0));
      expect(hand.distanceTo(bail)).toBeLessThan(.14);
      set.render('both','Captain',.73,.04);
      const camera=set['camera'];
      camera.updateMatrixWorld(true);
      const head=hero.rig.joints.head.getWorldPosition(new Vector3()).project(camera);
      expect(Math.abs(head.x)).toBeLessThan(.75);
      expect(Math.abs(head.y)).toBeLessThan(.68);
    }
  }finally{set.dispose()}
  expect(set['scene'].children).toHaveLength(0);
});

it.each(['alongside','beacon'] as const)('replaying %s swaps who pilots and shows the earned cape without changing the wardrobe',route=>{
  const game=mockGame(),pilot=route==='alongside',look=Object.freeze({...options.look});
  for(const scene of ['summons','passage','home'] as const){
    const opts={...options,route,scene,look};
    const stage=new BankStage(game,opts);
    try{
      for(const [shot,,voice] of bankScript(opts)){
        stage.render(shot,voice,.67,.04);
        const hero=stage['hero'];
        if(shot==='sail'){
          expect(hero.rig.root.visible).toBe(pilot);
          expect(stage['iona'].rig.root.visible).toBe(!pilot);
        }
        if(shot==='guiding')expect(stage['lamp'].visible).toBe(true);
        if(shot==='cape'){
          expect(stage['post'].visible).toBe(false);
          expect(hero.rig['wardrobe']?.cape).toBe(pilot?'tidekeeper':'dawnfire');
          // The default fox's separate parade mantle would cover both crests.
          expect(hero.rig['mantle']).toBeUndefined();
          expect(hero.rig['cloth']?.visible).toBe(true);
          expect(look.cape).toBe(options.look.cape);
        }
      }
    }finally{stage.dispose()}
  }
});
