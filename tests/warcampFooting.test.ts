import { beforeAll, expect, it, onTestFinished } from 'vitest';
import { Group, Scene, Vector3 } from 'three/webgpu';
import type { Game } from '../src/Game';
import { paving, paverHeight } from '../src/warcamp/AvenueGround';
import { CampActor } from '../src/warcamp/CampActor';
import type { Workshop } from '../src/warcamp/Settlement';
import { GeoAcc } from '../src/world/Geo';

// The painted stones and raised kerbs sit above the controller's level floor.
beforeAll(()=>{
  const land=new GeoAcc();
  paving({frame:()=>({y0:4}),acc:()=>land,world:{scenery:new Group()}} as unknown as Workshop);
});

it.each([4.6,7.7])('clears the avenue and kerbs at %s m/s without sliding contact shadows',speed=>{
  const game={
    gr:{scene:new Scene(),camera:{position:new Vector3()}},
    terrain:{heightAt:()=>4},col:{groundTop:()=>4},settings:{data:{reducedMotion:false}},
  } as unknown as Game;
  for(const cls of ['crewman','marksman'] as const)for(const x of [0,-3.31]){
    const actor=new CampActor(game,1,cls,null,true),rig=actor['rig'];
    onTestFinished(()=>actor.dispose());
    const pads=actor.root.getObjectsByProperty('name','Boot contact');
    expect(pads).toHaveLength(2);
    const p=new Vector3(),last=[new Vector3(),new Vector3()],held=[false,false];
    let depth=0,slip=0,highest=0,ghosts=0,pairs=0;
    for(let i=0;i<170;i++){
      const z=22-i*speed/60;
      game.gr.camera.position.set(x+2,5,z);
      actor.tick(1/60,x,z,0,speed,4);
      actor.root.updateMatrixWorld(true);
      for(let j=0;j<2;j++){
        const boot=rig.boot[j],locked=rig.support[j].planted;
        for(const mesh of [boot,rig.toes[j]]){
          const verts=mesh.geometry.getAttribute('position');
          for(let k=0;k<verts.count;k++){
            p.fromBufferAttribute(verts,k).applyMatrix4(mesh.matrixWorld);
            if(p.y<4.1)depth=Math.max(depth,(paverHeight(p.x,p.z)??4)-p.y);
          }
        }
        boot.getWorldPosition(p);
        if(locked){
          highest=Math.max(highest,p.y-4);
          if(held[j]){slip=Math.max(slip,p.distanceTo(last[j]));pairs++;}
        }else if(pads[j].visible)ghosts++;
        held[j]=locked;
        last[j].copy(p);
      }
    }
    expect(highest,cls).toBeGreaterThan(x===0?.02:.08);
    expect(depth,cls).toBeLessThan(.001);
    expect(slip,cls).toBeLessThan(.001);
    expect(pairs,cls).toBeGreaterThan(30);
    expect(ghosts,cls).toBe(0);
  }
});
