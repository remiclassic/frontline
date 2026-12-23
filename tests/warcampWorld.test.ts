import { expect, test } from 'vitest';
import * as THREE from 'three/webgpu';
import { world } from './harness';
import type { Game } from '../src/Game';
import { Settings } from '../src/core/Settings';
import { DEFAULT_LOOK } from '../src/core/Career';
import { MAPS } from '../src/world/maps';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { buildGuilds } from '../src/warcamp/GuildWorks';
import { PLACES, site } from '../src/warcamp/Places';
import { Walker } from '../src/warcamp/Walker';

const camp=()=>world('warcamp',CAMP_MAP);

test('the Motor Pool and upgraded training arch meet their roofs without daylight gaps',()=>{
  const {builder,terrain}=camp();
  // Probe the actual triangles. Decorative upgrades have no colliders.
  const wall=new THREE.Raycaster(new THREE.Vector3(38,4+5.12,16),new THREE.Vector3(0,0,1),0,3);
  const masonry=builder.scenery.children.filter(o=>o instanceof THREE.Mesh && o.geometry.userData.ranges);
  expect.soft(wall.intersectObjects(masonry,false).length).toBeGreaterThan(0);
  const p=site('training');
  for(const training of [1,2]){
    const arch=new THREE.Mesh(buildGuilds({training},terrain).build());
    for(const height of [4.31,4.77]){
      const beam=new THREE.Raycaster(new THREE.Vector3(p.x+3.35,4+height,p.z),new THREE.Vector3(0,0,-1),0,2);
      expect.soft(beam.intersectObject(arch).length,`tier ${training} at ${height}`).toBeGreaterThan(0);
    }
    arch.geometry.dispose();
    arch.material.dispose();
  }
});

test('the headquarters stays separate from battles and leaves both practice areas clear',()=>{
  const {terrain,builder,col}=camp();
  expect(MAPS.warcamp).toBeUndefined();
  expect(builder.vehicleSpawns).toHaveLength(0);
  expect(builder.pendants.some(l=>l.fire && l.x===-8 && !l.z)).toBe(true);
  expect(col.resolveCircle({x:-42,z:-33.7},.35,4,1.76,.4)).toBe(true);
  // The Academy now has towers, a trench, targets and a graded approach.
  // Check the traversable course with actual terrain heights in the built camp.
  const course=[[-42,-1],[-42,-13],[-47,-18],[-42,-23],[-46,-29],[-39,-31],[-36.5,-25],[-39,-19],[-36.5,-14],[-42,-10]];
  for(let i=1;i<course.length;i++){
    const [a,b]=course[i-1], [u,v]=course[i];
    for(let j=0;j<=64;j++){
      const x=a+(u-a)*j/64,z=b+(v-b)*j/64,h=terrain.heightAt(x,z);
      if(Math.abs(h-4)>.16 || col.resolveCircle({x,z},.35,h,1.76,.4))
        throw Error('Blocked Academy drill at '+x+', '+z);
    }
  }
  expect(col.resolveCircle({x:-49.91,z:-32.86},.35,4,1.76,.4)).toBe(true);
  for(const [x0,x1,z0,z1] of [[-44,-40,-32,-13],[47,82,-34,31]]){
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
    // Stationary vendors stand on the raised floor, not the terrain beneath it.
    const x=p.x-s*1.65+c*1.45,z=p.z-c*1.65-s*1.45,ground=terrain.heightAt(x,z);
    const feet=Math.max(ground,col.groundTop(x,z,ground));
    expect(col.resolveCircle({x,z},.39,feet,1.76,.4),p.host).toBe(false);
  }
});

test('both palisade openings stay clear across the full road through the shop rows',()=>{
  const {col}=camp();
  // A route around the buildings or a gap wide enough for one player would
  // still pass the reachability test. Keep six metres clear at each gate.
  for(const side of [-1,1])for(let d=14;d<=33;d+=.25)for(let z=-2.5;z<=3.5;z+=.25){
    const x=side*d;
    if(col.resolveCircle({x,z},.39,4,1.76,.4))throw Error(`Blocked gate approach at ${x}, ${z}`);
  }
});

test('shop roads end at the doors and leave the approach and centre aisle open',()=>{
  const {col,terrain}=camp();
  const ends=CAMP_MAP.roads.flatMap(road=>[road[0],road[road.length-1]]);
  for(const id of ['armory','barracks','hall','tavern','tailor','market','lodge','workshop','infirmary']){
    const p=site(id);
    expect(ends,p.name).toContainEqual([p.x,p.z]);
    // Walk up the treads in order so a single oversized rise still fails.
    let feet=terrain.heightAt(p.x,p.z);
    for(let d=-4;d<=3;d+=.25){
      const x=p.x-d*Math.sin(p.yaw), z=p.z-d*Math.cos(p.yaw);
      expect(col.resolveCircle({x,z},.39,feet,1.76,.4),p.name).toBe(false);
      const next=Math.max(terrain.heightAt(x,z),col.groundTop(x,z,feet));
      expect(Math.abs(next-feet),p.name).toBeLessThanOrEqual(.4);
      feet=next;
    }
  }
});

test('the marked roads can be followed directly, including the stair and bridge',()=>{
  const {terrain,col}=camp();
  for(const road of CAMP_MAP.roads){
    let y=terrain.heightAt(road[0][0],road[0][1]);
    for(let i=1;i<road.length;i++){
      const [ax,az]=road[i-1], [bx,bz]=road[i];
      const steps=Math.ceil(Math.hypot(bx-ax,bz-az)*5);
      for(let j=0;j<=steps;j++){
        const x=ax+(bx-ax)*j/steps, z=az+(bz-az)*j/steps;
        const floor=Math.max(terrain.heightAt(x,z),col.groundTop(x,z,y));
        if(Math.abs(floor-y)>.4 || col.resolveCircle({x,z},.39,floor,1.76,.4)){
          throw Error(`Obstructed road at ${x}, ${z}`);
        }
        y=floor;
      }
    }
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
