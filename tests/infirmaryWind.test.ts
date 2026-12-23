import {expect,test,vi} from 'vitest';
import type {Mesh} from 'three/webgpu';
import {CAMP_MAP} from '../src/warcamp/Settlement';
import {site,BUILDING_OFFSET} from '../src/warcamp/Places';
import {world} from './harness';

// Enable the same packed cloth attributes that the browser renderer consumes.
vi.mock('../src/render/LivingWorld',async importOriginal=>({
  ...await importOriginal<typeof import('../src/render/LivingWorld')>(),lab:true
}));

test('wind keeps the flag between the posts and curtain skirts behind the case hinges',()=>{
  const {builder,terrain}=world('warcamp',CAMP_MAP);
  const p=site('infirmary'),z=p.z-BUILDING_OFFSET.tent,y=terrain.heightAt(p.x,z);
  const g=(builder.scenery.getObjectByName('Infirmary') as Mesh).geometry;
  const pos=g.getAttribute('position'),tag=g.getAttribute('streetDetail');
  let flag=0,left=0,right=0,travel=0,curtainTravel=0,outer=0,front=0,inner=Infinity;
  for(let i=0;i<pos.count;i++){
    const code=-tag.getX(i);
    if(code<1)continue;
    const x=pos.getX(i)-p.x,h=pos.getY(i)-y,d=pos.getZ(i)-z;
    // Wind.streetMotion is linear in sway. Check both extrema at full fade.
    for(const sway of [-.03,1.19]){
      const amount=(code-Math.floor(code))*2*3.3*sway;
      const moved=x+.64*amount;
      if(x<-3){
        flag++;
        travel=Math.max(travel,.64*amount);
        outer=Math.max(outer,Math.abs(moved+3.74));
      }else if(h<2.1&&d>3){
        if(x<0)left++;else right++;
        curtainTravel=Math.max(curtainTravel,.52*amount);
        inner=Math.min(inner,Math.abs(moved));
        if(h<.95&&Math.abs(moved)>1.5)front=Math.max(front,d+.52*amount);
      }
    }
  }
  expect(Math.min(flag,left,right)).toBeGreaterThan(0);
  expect(travel).toBeGreaterThan(.1);
  expect(curtainTravel).toBeGreaterThan(.02);
  expect(outer).toBeLessThan(.546-.158/2);
  expect(inner).toBeGreaterThan(1.035);
  expect(front).toBeGreaterThan(3.35);
  expect(front).toBeLessThan(3.49);
});
