import {expect,it,vi} from 'vitest';
import {Mesh,Vector3} from 'three/webgpu';
import type { Game } from '../src/Game';
import {DEFAULT_LOOK} from '../src/core/Career';
import {MeleeControls} from '../src/player/MeleeControls';
import {ArenaStage} from '../src/render/ArenaStage';
import {Lists} from '../src/sim/Lists';

it('anchors the flash to a shield, then fades and recycles the geometry',()=>{
  vi.stubGlobal('innerWidth',1280);
  vi.stubGlobal('innerHeight',720);
  const data={fov:75,reducedMotion:false,shake:0};
  const game={choice:{cls:'leader'},career:{data:{look:DEFAULT_LOOK}},gr:{q:{shadow:0}},
    settings:{data},audio:{step(){},stepAt(){},setListener(){}}} as unknown as Game;
  const controls=new MeleeControls(),match=new Lists('sabre',16,'kite');
  match.step(3.1);
  const stage=new ArenaStage(game,match.fighters);
  try{
    const draw=(dt=1/60)=>stage.draw(dt,match,controls,false,false);
    const parry=()=>stage.contact({source:5,target:0,kind:'parry',x:0,z:0,damage:0},true);
    draw();
    const shield=stage.scene.getObjectByName('Offhand shield')!;
    const anchor=shield.getWorldPosition(new Vector3());
    const flash=stage.scene.getObjectByName('Contact glints') as Mesh;
    const g=flash.geometry,positions=g.attributes.position;
    parry();
    draw();
    expect(flash.visible).toBe(true);
    expect(new Vector3().fromBufferAttribute(positions,0).distanceTo(anchor)).toBeLessThan(.35);
    const brightness=g.attributes.color.getW(0);
    draw(.085);
    expect(g.attributes.color.getW(0)).toBeLessThan(brightness);
    draw(.08);
    expect(flash.visible).toBe(false);
    for(let i=0;i<23;i++)parry();
    draw();
    expect(g.attributes.position).toBe(positions);
    expect(g.drawRange.count).toBeLessThanOrEqual(g.index!.count);
    data.reducedMotion=true;
    parry();
    draw();
    expect(flash.visible).toBe(false);
  }finally{
    stage.dispose();
    vi.unstubAllGlobals();
  }
});
