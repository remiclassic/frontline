import {expect,test} from 'vitest';
import * as T from 'three/webgpu';
import {CLASS_IDS,type ClassId} from '../src/config';
import {Career} from '../src/core/Career';
import {Settings} from '../src/core/Settings';
import type {Game} from '../src/Game';
import {ColliderWorld} from '../src/world/Colliders';
import {Walker} from '../src/warcamp/Walker';
import {HomePose} from '../src/warcamp/housing/HomePose';
import {INN,ROOMS} from '../src/warcamp/housing/InnPlan';
import {furnished,piece} from '../src/warcamp/housing/HomePlan';
import {furniture} from '../src/warcamp/housing/FurnitureCatalog';

const room=ROOMS[0],floor=INN.y+room.y;
function setup(cls:ClassId='leader'){
  const col=new ColliderWorld(),scene=new T.Scene(),camera=new T.PerspectiveCamera(78,16/9);
  col.addBox(INN.x,INN.z,12,10,0,floor-.22,floor);
  const g={choice:{cls},career:new Career(),gr:{scene,camera},terrain:{heightAt:()=>4,raycast:()=>Infinity},
    col,settings:new Settings(),audio:{step(){},land(){}}} as unknown as Game;
  const w=new Walker(g);
  w.teleport(INN.x+room.x,INN.z+.32,-.31,floor);
  w.poseFirst(true);
  w.pitch=.06;
  w.tick(0,0,0,0,0,false,false);
  const pose=new HomePose(g,w);
  const joint=(name:string)=>w.actor.root.getObjectByName(name)!.getWorldPosition(new T.Vector3());
  return {w,pose,col,camera,joint};
}

test('a back sleeper rests along each rotated bed, from pillow to foot, across the full roster',()=>{
  for(const cls of CLASS_IDS){
    const {w,pose,col,joint,camera}=setup(cls);
    const bed=piece(cls==='leader'?'bed':cls==='support'?'canopy':'double',room.x,-3);
    const x=INN.x+bed.x,z=INN.z+bed.z;
    col.addBox(x,z,1.2,1.2,0,floor,floor+.67);
    for(const turn of [0,1,2,3]){
      bed.turn=turn;
      pose.sleep(room,bed);
      for(let i=0;i<4;i++)pose.tick(1/30);
      expect(w.performing).toBe(true);
      const head=joint('Head'),hips=joint('Pelvis');
      const axis=new T.Vector3(Math.sin(turn*Math.PI/2),0,Math.cos(turn*Math.PI/2));
      const along=head.clone().sub(hips).dot(axis);
      expect(along).toBeLessThan(-.39);
      expect(hips.y-floor).toBeCloseTo(.837);
      expect(head.y-hips.y).toBeGreaterThan(.02);
      expect(head.y-hips.y).toBeLessThan(.18);
      const legs=w.actor.root.getObjectByName('Pelvis')!.children.slice(0,2);
      for(const leg of legs){
        const boot=leg.children[0].children[0].getWorldPosition(new T.Vector3());
        expect(boot.clone().sub(hips).dot(axis)).toBeGreaterThan(.57);
        expect(boot.y-floor).toBeGreaterThan(.68);
      }
      expect(camera.position.y-floor).toBeLessThan(2.85);
      expect(Math.abs(camera.position.x-INN.x-room.x)).toBeLessThan(room.w/2);
      expect(Math.abs(camera.position.z-INN.z-room.z)).toBeLessThan(room.d/2);
      pose.stand();
      expect(joint('Head').y-floor).toBeGreaterThan(1);
    }
    w.dispose();
  }
});

test('home reading follows the real sitter, reframes in portrait and returns control to first person',()=>{
  const {w,pose,col,camera,joint}=setup();
  const original=[w.x,w.y,w.z,w.yaw,w.pitch],eye=camera.position.clone(),rotation=camera.quaternion.clone(),fov=camera.fov;
  const items=furnished(room).items;
  for(const p of items){
    const f=furniture(p.id);
    if(f.surface==='floor')col.addBox(INN.x+p.x,INN.z+p.z,f.w/2,f.d/2,p.turn*Math.PI/2,floor,floor+(f.action==='sit'?.46:f.h));
  }
  const chair=items.find(p=>p.id==='chair')!;
  pose.sit(room,chair,true);
  expect(pose.active).toBe(true);
  expect(w.actor.emoteName).toBe('sit');
  const book=w.actor.root.getObjectByName('Open book') as T.Mesh;
  expect(book.parent?.name).toBe('Spine');
  for(const aspect of [16/9,9/16]){
    camera.aspect=aspect;
    for(let i=0;i<10;i++)pose.tick(1/30);
    camera.updateMatrixWorld();
    const head=joint('Head'),grip=joint('Open book');
    expect(grip.z).toBeLessThan(head.z-.17);
    expect(grip.y).toBeLessThan(head.y);
    expect(grip.y-floor).toBeGreaterThan(.82);
    const focus=grip.lerp(head,.5).project(camera);
    if(aspect>1)expect(Math.abs(focus.x+.46)).toBeLessThan(.18);
    else expect(Math.abs(focus.y-.5)).toBeLessThan(.21);
    expect(joint('Pelvis').y-floor).toBeLessThan(.66);
  }
  pose.sit(room,chair,false);
  expect(book.parent).toBeNull();
  pose.readStanding(room,items.find(p=>p.id==='shelf')!);
  expect(joint('Head').y-floor).toBeGreaterThan(1.1);
  expect(book.parent?.name).toBe('Spine');
  let released=0;
  book.geometry.addEventListener('dispose',()=>released++);
  pose.dispose();
  pose.dispose();
  expect(book.parent).toBeNull();
  expect(released).toBe(1);
  expect(w.performing||pose.active||w.actor.root.visible).toBe(false);
  expect(w.first).toBe(true);
  expect([w.x,w.y,w.z,w.yaw,w.pitch]).toEqual(original);
  expect(camera.position.equals(eye)&&camera.quaternion.equals(rotation)).toBe(true);
  expect(camera.view?.enabled).toBe(false);
  expect(camera.fov).toBe(fov);
  w.dispose();
});

test('the activity camera chooses the clear side and reuses a single book across visits',()=>{
  const {w,pose,col,camera}=setup();
  const chair=piece('chair',room.x,-3);
  const x=INN.x+chair.x,z=INN.z+chair.z;
  col.addBox(x,z,.325,.34,0,floor,floor+.46);
  // A tall cabinet blocks the usual left three-quarter view.
  col.addBox(x-1.1,z+.7,.6,1.25,0,floor,floor+2.2);
  const meshes=new Set<T.Object3D>();
  for(let i=0;i<12;i++){
    pose.sit(room,chair,true);
    expect(camera.position.x).toBeGreaterThan(x);
    const book=w.actor.root.getObjectByName('Open book')!;
    expect(book.visible).toBe(true);
    meshes.add(book);
    pose.stand();
    expect(w.actor.root.getObjectByName('Open book')).toBeUndefined();
    expect(w.actor.emoteName).toBe('idle');
  }
  expect(meshes.size).toBe(1);
  pose.dispose();
  w.dispose();
});
