import { expect, test, vi } from 'vitest';
import { Group, InstancedMesh, Mesh, Vector3 } from 'three/webgpu';
import type { Game } from '../src/Game';
import { DEFAULT_LOOK } from '../src/core/Career';
import { MeleeControls } from '../src/player/MeleeControls';
import { ArenaStage } from '../src/render/ArenaStage';
import { MeleeTrail } from '../src/render/MeleeTrail';
import { Lists } from '../src/sim/Lists';
import { Fighter, type MeleeWeapon } from '../src/sim/Melee';

const arms:MeleeWeapon[]=['sabre','longsword','axe','maul'];

test('four distinct wakes respond to actual pose speed and fade without a frame-rate dependency',()=>{
  for(const hz of [30,144]){
    const endings:number[]=[];
    for(const weapon of arms){
      const f=new Fighter(0,0,weapon), root=new Group(), item=new Mesh();
      const trail=new MeleeTrail(), g=trail.mesh.geometry;
      f.phase='release';
      trail.step(f,root,item,0,false);
      trail.step(f,root,item,1/hz,false);
      expect(trail.mesh.visible).toBe(false);
      for(let i=2;i<=6;i++){
        item.rotation.z=(i-1)*13/hz;
        trail.step(f,root,item,i/hz,false);
      }
      expect(trail.mesh.visible).toBe(true);
      expect(g.drawRange.count).toBeGreaterThan(0);
      expect(g.drawRange.count).toBeLessThanOrEqual(g.index!.count);
      const peak=()=>Math.max(...g.attributes.color.array.filter((_,i)=>i%4===3));
      const alpha=peak();
      trail.step(f,root,item,6/hz,false,true);
      expect(peak()).toBeLessThan(alpha);
      f.phase='recover';
      for(let i=1;i<20;i++){
        trail.step(f,root,item,6/hz+i*.01,false);
        if(!trail.mesh.visible){endings.push(i);break;}
      }
      expect(trail.mesh.visible).toBe(false);
      item.geometry.dispose();g.dispose();
    }
    expect(new Set(endings).size).toBe(4);
  }
});

test('a thrust leaves no ribbon on withdrawal or after a reduced motion reset',()=>{
  const f=new Fighter(0,0,'longsword'),root=new Group(),item=new Mesh(),trail=new MeleeTrail();
  f.phase='release';f.strike='thrust';
  trail.step(f,root,item,0,false);
  item.position.z=-.13;
  trail.step(f,root,item,.026,false);
  expect(trail.mesh.visible).toBe(true);
  f.progress=.76;
  item.position.z=.135;
  trail.step(f,root,item,.068,false);
  trail.step(f,root,item,.115,false);
  expect(trail.mesh.visible).toBe(false);
  f.strike='overhead';
  trail.step(f,root,item,.16,false);
  item.rotation.x=.66;
  trail.step(f,root,item,.18,false);
  expect(trail.mesh.visible).toBe(true);
  trail.step(f,root,item,.18,true);
  expect(trail.mesh.visible).toBe(false);
  trail.mesh.geometry.dispose();item.geometry.dispose();
});

test('the old wake stays in arena space when the fighter turns away',()=>{
  const f=new Fighter(0,0,'longsword'),root=new Group(),item=new Mesh(),trail=new MeleeTrail();
  f.phase='release';
  trail.step(f,root,item,0,false);
  item.rotation.z=.49;
  trail.step(f,root,item,.03,false);
  const points=trail.mesh.geometry.attributes.position;
  const tip=new Vector3().fromBufferAttribute(points,6).applyMatrix4(root.matrix);
  f.phase='recover';
  root.position.set(.64,.23,-.57);
  root.rotation.y=1.13;
  trail.step(f,root,item,.044,false);
  // The longsword wake tapers toward its outer point, which stays fixed.
  expect(new Vector3().fromBufferAttribute(points,6).applyMatrix4(root.matrix).distanceTo(tip)).toBeLessThan(1e-5);
  trail.mesh.geometry.dispose();item.geometry.dispose();
});

test('personal feedback is bounded and never steers aim or bleeds into spectator and reduced motion views',()=>{
  vi.stubGlobal('innerWidth',1280);
  vi.stubGlobal('innerHeight',720);
  const data={fov:75,reducedMotion:false,shake:1};
  const game={choice:{cls:'leader'},career:{data:{look:DEFAULT_LOOK}},gr:{q:{shadow:0}},
    settings:{data},audio:{step(){},stepAt(){},setListener(){}}} as unknown as Game;
  const controls=new MeleeControls(), m=new Lists('maul',19);
  m.step(3.1);
  const stage=new ArenaStage(game,m.fighters);
  try{
    stage.first=true;
    const draw=(seated=false)=>stage.draw(1/60,m,controls,false,seated);
    const hit=()=>stage.contact({source:0,target:5,kind:'parry',damage:0,x:0,z:2},true);
    draw();
    for(let i=0;i<14;i++)hit();
    draw();
    const sparks=stage.scene.children.find(x=>x instanceof InstancedMesh) as InstancedMesh;
    expect(sparks.visible).toBe(true);
    expect(sparks.count).toBeLessThanOrEqual(sparks.instanceMatrix.count);
    expect(stage.camera.rotation.y).toBe(controls.yaw);
    expect(Math.abs(stage.camera.rotation.z)).toBeGreaterThan(0);
    expect(Math.abs(stage.camera.rotation.z)).toBeLessThan(.015);
    draw(true);
    expect(stage.camera.rotation.z).toBe(0);
    data.reducedMotion=true;
    hit();
    draw();
    expect(stage.camera.rotation.z).toBe(0);
    expect(stage.camera.rotation.x).toBe(-controls.pitch);
    expect(stage.camera.fov).toBe(data.fov);
    expect(sparks.visible).toBe(false);
  }finally{
    stage.dispose();
    vi.unstubAllGlobals();
  }
});
