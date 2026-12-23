import { expect, test, vi } from 'vitest';
import { Mesh, Scene, Vector3 } from 'three/webgpu';
import { flagshipBattle } from '../src/core/Battlefields';
import { ReachBoundary } from '../src/render/ReachBoundary';
import { cleanup, match, world } from './harness';

test('the active gold perimeter follows the capture radius and terrain through all seven sectors',()=>{
  const w=world('titans-reach'), m=match(w,flagshipBattle(true));
  const scene=new Scene(), view=new ReachBoundary(scene,m);
  const mesh=scene.children[0] as Mesh, camera=new Vector3();
  try {
    for(const o of m.objectives){
      const {x,z,r}=o.def;
      camera.set(x,m.terrain.heightAt(x,z)+2,z);
      view.update(camera,true);
      expect(mesh.visible).toBe(true);
      const geometry=mesh.geometry, p=geometry.getAttribute('position');
      for(let i=0;i<320;i+=5){
        const j=i*4+1, px=p.getX(j), pz=p.getZ(j);
        expect(Math.hypot(px-x,pz-z)).toBeCloseTo(r,3);
        expect(p.getY(j)-m.terrain.heightAt(px,pz)).toBeCloseTo(.07,3);
      }
      const dispose=vi.fn();
      geometry.addEventListener('dispose',dispose);
      view.update(camera,false);
      expect(mesh.geometry).toBe(geometry);
      o.owner=0;
      m.ev.emit('capture',{team:0,obj:o});
      view.update(camera,false);
      if(o.def.id!=='G'){
        expect(mesh.visible).toBe(false);
        const next=m.objectives[o.idx+1].def;
        view.update(camera.set(next.x,65,next.z),false);
        expect(dispose).toHaveBeenCalledOnce();
      }else{
        expect(mesh.visible).toBe(true);
        expect(dispose).not.toHaveBeenCalled();
      }
    }
  } finally {
    view.dispose();
    cleanup(w,m);
  }
  expect(scene.children).toHaveLength(0);
});
