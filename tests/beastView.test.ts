import { describe, expect, it } from 'vitest';
import { Box3, Mesh, Scene, Vector3 } from 'three/webgpu';
import { BEAST_IDS, type BeastId } from '../src/core/Hunts';
import { BeastView } from '../src/render/BeastView';
import { moves, type BeastAttack, type BeastEncounter } from '../src/sim/BeastEncounter';
import type { Terrain } from '../src/world/Terrain';

const heightAt=(x:number,z:number)=>x*.14+z*.08;
const attacks:Record<BeastId,BeastAttack[]>={
  thornback:['charge','sweep'],frostfang:['pounce','frost'],stonemaw:['slam','quake'],
};
function fixture(id:BeastId) {
  const scene=new Scene();
  const b={
    id, pos:new Vector3(), target:new Vector3(0,0,-12), yaw:0, speed:0, state:'roam',
    progress:0, attack:attacks[id][0], armor:[1,1,1], phase:1,
  } as BeastEncounter;
  const view=new BeastView(scene,{heightAt} as Terrain,b);
  return {scene,b,view};
}

describe('Beast rigs',()=>{
  for (const id of BEAST_IDS) {
    it(id+' plants on a slope, moves its jaw, sheds plates and settles after falling',()=>{
      const {scene,b,view}=fixture(id), root=view.root;
      const size=new Box3().setFromObject(root,true).getSize(new Vector3());
      expect(size.y).toBeGreaterThan(id==='stonemaw'?8:5);
      expect(size.y).toBeLessThan(11);
      const feet=root.children.filter(m=>m.name==='Foot');
      expect(feet).toHaveLength(id==='stonemaw'?2:4);
      for(const foot of feet){
        const {x,y,z}=foot.position;
        expect(y).toBeCloseTo(heightAt(x,z),4);
      }
      const last=new Vector3(), current=new Vector3();
      let contacts=0;
      b.speed=id==='stonemaw'?4:6;
      for(let i=0;i<120;i++){
        b.pos.z-=b.speed/60;
        b.pos.y=heightAt(0,b.pos.z);
        view.update(1/60);
        feet[0].getWorldPosition(current);
        if(i>30 && Math.abs(last.y-heightAt(last.x,last.z))<1e-6 &&
           Math.abs(current.y-heightAt(current.x,current.z))<1e-6){
          expect(current.distanceTo(last)).toBeLessThan(.001);
          contacts++;
        }
        last.copy(current);
      }
      expect(contacts).toBeGreaterThan(12);
      const tracks=scene.getObjectByName('Beast tracks') as import('three/webgpu').InstancedMesh;
      expect(tracks.count).toBeGreaterThan(0);
      expect(tracks.count).toBeLessThanOrEqual(32);
      b.speed=0;
      const jaw=root.getObjectByName('Jaw')!;
      const angle=jaw.rotation.x;
      b.state='windup'; b.progress=.88; view.update(.1);
      expect(jaw.rotation.x).toBeLessThan(angle-.15);
      b.armor=[1,0,1]; b.state='stagger'; b.progress=.2; view.update(.1);
      expect(root.getObjectByName('Crown')!.visible).toBe(true);
      expect(root.getObjectByName('Left plate')!.visible).toBe(false);
      expect(root.getObjectByName('Right plate')!.visible).toBe(true);
      b.state='fallen';
      for(let i=0;i<60;i++)view.update(1/30);
      const torso=root.getObjectByName('Torso')!, pose=torso.rotation.clone();
      view.update(.2);
      expect(torso.rotation.equals(pose)).toBe(true);
      expect(root.getObjectByName('Eyes')!.visible).toBe(false);
      view.dispose();
      expect(scene.children).toHaveLength(0);
    });

    it(id+' marks both attack boundaries on the same terrain as the simulation',()=>{
      const {scene,b,view}=fixture(id);
      const warning=scene.getObjectByName('Hunt signals')!.children[0] as Mesh;
      for(const attack of attacks[id]){
        b.attack=attack; b.state='windup'; b.progress=.5;
        view.update(.016);
        expect(warning.visible).toBe(true);
        const p=warning.geometry.getAttribute('position');
        let forward=0, backward=0, span=0;
        for(let i=0;i<p.count;i+=2){
          const x=p.getX(i),z=p.getZ(i);
          expect(p.getY(i)).toBeCloseTo(heightAt(x,z)+.12,4);
          forward=Math.max(forward,-z); backward=Math.max(backward,z);
          span=Math.max(span,Math.abs(x));
        }
        const r=moves[attack].radius;
        const lead=attack==='charge'?moves.charge.length:attack==='pounce'?-b.target.z:0;
        expect(forward).toBeCloseTo(r+lead,3);
        expect(span).toBeCloseTo(attack==='frost'?r*Math.sin(moves.frost.half):r,3);
        if(attack!=='pounce')expect(backward).toBeCloseTo(attack==='frost'?0:r,3);
        b.state='attack';
        for(let frame=0;frame<=20;frame++){
          b.progress=frame/20;
          view.update(.05);
          scene.updateMatrixWorld();
          scene.traverse(m=>{
            if(!m.matrixWorld.elements.every(Number.isFinite))throw Error(m.name+' invalid pose');
          });
        }
        b.state='recover'; view.update(.05);
        expect(warning.visible).toBe(false);
      }
      view.dispose();
    });
  }
});
