import { expect, test } from 'vitest';
import * as THREE from 'three/webgpu';
import { world } from './harness';
import type { Game } from '../src/Game';
import { Settings } from '../src/core/Settings';
import { DEFAULT_LOOK } from '../src/core/Career';
import { MAPS } from '../src/world/maps';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { PLACES, site } from '../src/warcamp/Places';
import { Walker } from '../src/warcamp/Walker';

const camp=()=>world('warcamp',CAMP_MAP);

test('the headquarters stays separate from battles and leaves both practice areas clear',()=>{
  const {terrain,builder,col}=camp();
  expect(MAPS.warcamp).toBeUndefined();
  expect(builder.vehicleSpawns).toHaveLength(0);
  expect(builder.pendants.some(l=>l.fire && l.x===-8 && !l.z)).toBe(true);
  expect(col.resolveCircle({x:-42,z:-33.7},.35,4,1.76,.4)).toBe(true);
  for(const [x0,x1,z0,z1] of [[-50,-34,-33,-10],[47,82,-34,31]]){
    for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
      if(terrain.heightAt(x,z)!==4 || col.resolveCircle({x,z},.35,4,1.76,.4)) {
        throw Error('Blocked or uneven practice floor at '+x+', '+z);
      }
    }
  }
});

test('arrival, vendor positions and travel anchors have clearance and a walking route',()=>{
  const {terrain,col}=camp();
  const open=(x:number,z:number)=>!col.resolveCircle({x,z},.39,terrain.heightAt(x,z),1.76,.4);
  const key=(x:number,z:number)=>x+256*z;
  const reached=new Set<number>(),queue=[[0,27]];
  for(const [x,z] of queue){
    const id=key(x,z);
    if(reached.has(id)||x< -46||x>98||z< -49||z>49||!open(x,z)) continue;
    reached.add(id);
    for(const [dx,dz] of [[0,-1],[0,1],[-1,0],[1,0]]) {
      if(!reached.has(key(x+dx,z+dz))&&open(x+dx*.5,z+dz*.5)) queue.push([x+dx,z+dz]);
    }
  }
  expect(reached.has(key(98,-40)),'Footbridge approach').toBe(true);
  for(const p of PLACES){
    expect(reached.has(key(p.x,p.z)),p.name).toBe(true);
    if(p.id==='fire')continue;
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    expect(open(p.x-s*1.65+c*1.45,p.z-c*1.65-s*1.45),p.host).toBe(true);
  }
});

test('walk and sprint up the royal stair, visit the table and descend without jumping',()=>{
  const {terrain,col}=camp();
  const game={
    choice:{cls:'leader'},career:{data:{look:DEFAULT_LOOK}},
    gr:{scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(78,16/9)},
    terrain,col,settings:new Settings(),audio:{step(){},land(){}},
  } as unknown as Game;
  const w=new Walker(game);
  const command=site('command');
  w.teleport(command.x,command.z,command.yaw);
  expect(w.y).toBeCloseTo(7.75);
  for(const sprint of [false,true]) {
    w.teleport(0,27,0);
    const dt=1/30;
    for(let i=0;i<380 && w.z>command.z;i++)w.tick(dt,0,1,0,0,sprint,false);
    expect(w.z).toBeLessThanOrEqual(command.z);
    expect(w.y).toBeCloseTo(7.75);
    for(let i=0;i<150 && w.z< -8;i++)w.tick(dt,0,-1,0,0,sprint,false);
    expect(w.z).toBeGreaterThanOrEqual(-8);
    expect(w.y).toBeCloseTo(4);
  }
  w.dispose();
});

test('the timber deck links both banks without a jump, including the far shore',()=>{
  const {col,terrain}=camp();
  const z=-40;
  let y=terrain.heightAt(96,z);
  expect(terrain.heightAt(116,z)).toBeLessThan(0);
  for(let x=96;x<=137;x+=.25){
    const ground=Math.max(terrain.heightAt(x,z),col.groundTop(x,z,y));
    expect(Math.abs(ground-y)).toBeLessThan(.4);
    expect(ground).toBeGreaterThan(1.6);
    expect(col.resolveCircle({x,z},.39,y,1.76,.4)).toBe(false);
    y=ground;
  }
});
