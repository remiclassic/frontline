import { describe, expect, it, onTestFinished } from 'vitest';
import * as THREE from 'three/webgpu';
import type { Game } from '../src/Game';
import { CLASS_IDS } from '../src/config';
import { DEFAULT_LOOK } from '../src/core/Career';
import { characterKit } from '../src/render/creatures/Species';
import { FIGURE } from '../src/render/creatures/Figure';
import { Gym } from '../src/warcamp/Gym';
import { rail } from '../src/warcamp/GymArt';
import { site } from '../src/warcamp/Places';

function stage(){
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(41,16/9);
  const game={gr:{scene,camera},choice:{cls:'leader'},career:{data:{look:DEFAULT_LOOK}},
    terrain:{heightAt:()=>4},settings:{data:{reducedMotion:false}}} as unknown as Game;
  const gym=new Gym(game);
  onTestFinished(()=>gym.dispose());
  const frame=(dt=.04)=>{gym.tick(dt);gym.root.updateMatrixWorld(true)};
  const enter=()=>{camera.position.copy(gym.root.position);frame()};
  const local=(part:THREE.Object3D,y=0)=>gym.root.worldToLocal(part.localToWorld(new THREE.Vector3(0,y,0)));
  return {scene,game,gym,frame,enter,local};
}

describe('Gilded Gains Gym',()=>{
  it('only builds the class when nearby and keeps Anaflow’s costume separate from the medical kit',()=>{
    const {scene,gym,frame,enter,game}=stage();
    frame();
    expect(scene.getObjectByName(site('gym').name)).toBe(gym.root);
    expect(scene.getObjectByName('Anaflow')).toBeUndefined();
    const kit=characterKit('rabbit',0), original=kit.torso;
    enter();
    const coach=scene.getObjectByName('Anaflow')!;
    const garments=new Set<THREE.BufferGeometry>();
    coach.traverseVisible(o=>{if(o instanceof THREE.Mesh)garments.add(o.geometry)});
    expect([...garments].map(g=>g.name)).toContain('Anaflow · Star bow');
    expect(garments.has(original)).toBe(false);
    expect(characterKit('rabbit',0).torso).toBe(original);
    game.gr.camera.position.set(0,4,0);
    frame();
    expect(coach.parent!.visible).toBe(false);
    enter();
    expect(coach.parent!.visible).toBe(true);
  });

  it('keeps both grips on the static rail as Skip rises and falls and the barbell travels',()=>{
    const {scene,enter,frame,local}=stage();
    enter();
    const climber=scene.getObjectByName('Skip')!, bar=scene.getObjectByName('Barbell')!;
    const grips:THREE.Mesh[]=[];
    const arms=characterKit('squirrel',0).foreArm;
    climber.traverseVisible(o=>{if(o instanceof THREE.Mesh&&o.geometry===arms)grips.push(o)});
    expect(grips).toHaveLength(2);
    const shoulderHeights:number[]=[],barHeights:number[]=[];
    for(let i=0;i<62;i++){
      frame();
      for(const paw of grips){
        const p=local(paw,-FIGURE.squirrel.fore);
        expect(p.y).toBeCloseTo(rail.y,4);
        expect(p.z).toBeCloseTo(rail.z,4);
      }
      shoulderHeights.push(local(grips[0].parent!).y);
      barHeights.push(local(bar).y);
    }
    expect(Math.max(...shoulderHeights)-Math.min(...shoulderHeights)).toBeGreaterThan(.38);
    expect(Math.max(...barHeights)-Math.min(...barHeights)).toBeGreaterThan(.3);
  });

  it('pairs every main with Anaflow, animates a synchronized press and returns to a solo class',()=>{
    const {game,gym,scene,enter,frame,local}=stage();
    enter();
    const bell=(name:string)=>scene.getObjectByName(name)!.getObjectByName('Acorn dumbbell')!;
    for(const cls of CLASS_IDS){
      game.choice.cls=cls;
      gym.start();
      const names=['Anaflow','Workout partner'], weights=names.map(bell);
      const start=weights.map(m=>local(m).y);
      gym.rep();
      for(let i=0;i<9;i++)frame();
      weights.forEach((m,i)=>expect(local(m).y-start[i]).toBeGreaterThan(.54));
      for(let i=0;i<10;i++)frame();
      weights.forEach((m,i)=>expect(Math.abs(local(m).y-start[i])).toBeLessThan(.1));
      gym.rep(false);
      for(let i=0;i<9;i++)frame();
      expect(local(weights[1]).y-start[1]).toBeLessThan(.45);
      gym.stop();
      expect(scene.getObjectByName('Workout partner')).toBeUndefined();
    }
  });
});
