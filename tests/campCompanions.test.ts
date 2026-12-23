import { describe, expect, it } from 'vitest';
import * as T from 'three/webgpu';
import { CampCompanions, QuartermasterMouse } from '../src/warcamp/CampCompanions';
import type { Game } from '../src/Game';
import type { Walker } from '../src/warcamp/Walker';

describe('Little Quartermaster',()=>{
  it('appears on the deck, follows, hides and catches up after travel without duplicating the rig',()=>{
    const scene=new T.Scene();
    const game={gr:{scene},terrain:{heightAt:()=>1},col:{groundTop:()=>4,resolveCircle:()=>false}} as unknown as Game;
    const walker={x:0,y:4,z:0,yaw:0} as Walker;
    const pets=new CampCompanions(game,walker);
    pets.tick(.016,false);
    expect(scene.children).toHaveLength(0);
    pets.tick(.016,true);
    const mouse=scene.children[0];
    expect(mouse.position.y).toBe(4);
    walker.z=-3;
    for(let i=0;i<60;i++)pets.tick(1/60,true);
    expect(mouse.position.z).toBeLessThan(-2);
    pets.tick(.016,false);
    expect(mouse.visible).toBe(false);
    walker.x=80;
    pets.tick(.016,true);
    expect(Math.abs(mouse.position.x-walker.x)).toBeLessThan(1);
    expect(scene.children).toHaveLength(1);
    pets.dispose();
    expect(scene.children).toHaveLength(0);
  });
  it('keeps the matchbox within the foot of a single bed and releases every geometry',()=>{
    const mouse=new QuartermasterMouse(true);
    const size=new T.Box3().setFromObject(mouse.root).getSize(new T.Vector3());
    expect(size.x).toBeLessThan(.65);
    expect(size.z).toBeLessThan(.86);
    let meshes=0,released=0;
    mouse.root.traverse(o=>{
      if(o instanceof T.Mesh){
        meshes++;
        o.geometry.addEventListener('dispose',()=>released++);
      }
    });
    mouse.dispose();
    expect(meshes).toBeGreaterThan(0);
    expect(released).toBe(meshes);
  });
});
