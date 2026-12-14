import * as THREE from 'three/webgpu';
import { beforeAll, afterAll, test, expect } from 'vitest';
import { world } from './harness';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { Walker } from '../src/warcamp/Walker';
import { Settings } from '../src/core/Settings';
import { DEFAULT_LOOK } from '../src/core/Career';
import type { Game } from '../src/Game';
import { Inn } from '../src/warcamp/housing/Inn';
import { INN, ROOMS, FLOOR, DOOR_Z, BALCONY_Z } from '../src/warcamp/housing/InnPlan';

let g:Game, inn:Inn, old:number;
beforeAll(()=>{
  const {terrain,col}=world('warcamp',CAMP_MAP,true);
  old=col.count;
  g={terrain,col,settings:new Settings(),audio:{step(){},land(){}},
    gr:{scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(78,16/9)},
    choice:{cls:'leader'},career:{data:{look:DEFAULT_LOOK}}} as unknown as Game;
  inn=new Inn(g);
});
afterAll(()=>{
  inn.dispose();
  expect(g.col.count).toBe(old);
  expect(g.gr.scene.children).not.toContain(inn.root);
});

test('the dining room is reachable from the west gate on the marked roads',()=>{
  const path=[[-34,1],[-42,3],[-41,14],[-34,22],[-39,26],[-47,33],[-61,33],[-61,22]];
  let y=4;
  for(let i=1;i<path.length;i++){
    const [ax,az]=path[i-1], [bx,bz]=path[i];
    for(let j=0;j<=90;j++){
      const x=ax+(bx-ax)*j/90,z=az+(bz-az)*j/90;
      const h=Math.max(g.terrain.heightAt(x,z),g.col.groundTop(x,z,y));
      if(Math.abs(h-y)>.4||g.col.resolveCircle({x,z},.39,h,1.76,.4))throw Error('Blocked approach at '+[x,h,z]);
      y=h;
    }
  }
  expect(y).toBeCloseTo(INN.y);
});

test('a walker can leave the arrival square, cross the west gate and enter room 201',()=>{
  const w=new Walker(g);
  w.skip();
  for(const [x,z] of [[0,1],[-3.6,4.4],[-8,5.3],[-12.4,4.4],[-14,1],[-34,1],[-42,3],
    [-41,14],[-34,22],[-39,26],[-47,33],[-61,33],[-61,27],[-72,27],[-72,21],[-70,21],
    [-70,27],[-65.25,27],[-65.25,25.5],[-65.25,21]]){
    for(let i=0;i<220;i++){
      const dx=x-w.x,dz=z-w.z,d=Math.hypot(dx,dz);
      if(d<.19)break;
      const divisor=Math.max(d,1.05);
      w.tick(1/30,dx/divisor,-dz/divisor,0,0,true,false);
    }
    if(Math.hypot(x-w.x,z-w.z)>.21)throw Error('Stuck at '+[w.x,w.y,w.z]+' heading to '+[x,z]);
    if(z===25.5)inn.setDoor(201,true);
  }
  expect(w.y).toBeCloseTo(INN.y+FLOOR);
  inn.setDoor(201,false);
  // Back the third-person camera into a closed door.
  w.poseFirst(false);
  w.tick(1/30,0,0,0,0,false,false);
  expect(g.gr.camera.position.z).toBeLessThan(INN.z+DOOR_Z-.2);
  w.dispose();
});

test('ordinary walking and sprinting climb the two galleries and rooftop, then return downstairs',()=>{
  const w=new Walker(g);
  for(const sprint of [false,true]){
    w.poseFirst(sprint);
    w.teleport(INN.x-11,INN.z+4.97,0);
    const go=(x:number,z:number,y:number)=>{
      for(let k=0;k<120;k++){
        const dx=INN.x+x-w.x,dz=INN.z+z-w.z,d=Math.hypot(dx,dz);
        if(d<.195)break;
        const divisor=Math.max(d,sprint?1:.69);
        w.tick(1/30,dx/divisor,-dz/divisor,0,0,sprint,false);
      }
      const error=Math.hypot(INN.x+x-w.x,INN.z+z-w.z);
      if(error>.2)throw Error('Stuck heading to '+[x,y,z]+' at '+[w.x-INN.x,w.y-INN.y,w.z-INN.z]);
      expect(w.y-INN.y).toBeCloseTo(y,3);
    };
    for(let i=0;i<3;i++){
      go(-11,4.97,i*FLOOR);
      go(-11,-1,(i+.5)*FLOOR);
      go(-9,-1,(i+.5)*FLOOR);
      go(-9,4.97,(i+1)*FLOOR);
    }
    go(-7,4.56,3*FLOOR);
    go(-7.32,-.3,3*FLOOR);
    go(-7,4.96,3*FLOOR);
    for(let i=2;i>=0;i--){
      go(-9,4.97,(i+1)*FLOOR);
      go(-9,-1,(i+.5)*FLOOR);
      go(-11,-1,(i+.5)*FLOOR);
      go(-11,4.97,i*FLOOR);
    }
    go(0,4.97,0);
    go(0,11,-.24);
  }
  w.dispose();
});

test('four pocket doors, two private balconies and their floor colliders line up',()=>{
  for(const r of ROOMS){
    const x=INN.x+r.x,y=INN.y+r.y;
    const blocked=(z:number)=>g.col.resolveCircle({x,z:INN.z+z},.34,y,1.76,.4);
    expect(blocked(DOOR_Z)).toBe(true);
    inn.setDoor(r.id,true);
    const last=r.balcony?BALCONY_Z:-6;
    for(let z=5;z>last;z-=.25){
      expect(blocked(z),r.id+' at '+z).toBe(false);
      expect(g.col.groundTop(x,INN.z+z,y)).toBeCloseTo(y,4);
    }
    expect(blocked(r.balcony?-9.36:-6.8)).toBe(true);
    expect(g.col.ceiling(x,INN.z+r.z,.34,y+1.75,y+5)-y).toBeCloseTo(3.39,2);
    inn.setDoor(r.id,false);
    expect(blocked(DOOR_Z)).toBe(true);
  }
});

test('the rooftop and neighbouring balcony cannot bypass a closed third-floor door',()=>{
  for(const r of ROOMS.filter(r=>r.balcony)){
    const z=INN.z+BALCONY_Z,y=INN.y+r.y;
    for(let u=-r.w/2;u<=r.w/2;u+=.4){
      const x=INN.x+r.x+u;
      const top=g.col.groundTop(x,z,INN.y+3*FLOOR);
      expect(top).toBeGreaterThan(y+3.1);
      expect(g.col.resolveCircle({x,z:INN.z-9.51},.34,y+1.36,1.76,.4)).toBe(true);
    }
    for(const s of [-1,1]){
      const x=INN.x+r.x+s*(r.w/2+.12);
      for(let h=0;h<2.54;h+=.2)expect(g.col.resolveCircle({x,z},.34,y+h,1.76,.4)).toBe(true);
    }
  }
});

test('decorating removes the roof and near wall, then restores the physical architecture',()=>{
  const eye=g.gr.camera.position,r=ROOMS[0];
  eye.set(INN.x+r.x,INN.y+15,INN.z+7);
  const tick=()=>inn.tick(.16,r.x,r.y,r.z,.8);
  const visible=(s:string)=>{let shown=false;inn.root.traverseVisible(o=>{if(o.name.includes(s))shown=true;});return shown;};
  tick();
  expect(visible('timber arcade')).toBe(true);
  inn.cutaway(r.id);tick();
  expect(visible('timber arcade')).toBe(false);
  expect(visible('201 hall wall')).toBe(false);
  expect(visible('201 window wall')).toBe(true);
  expect(visible('301 window wall')).toBe(false);
  eye.z=INN.z-10;tick();
  expect(visible('201 hall wall')).toBe(true);
  expect(visible('201 window wall')).toBe(false);
  inn.cutaway();tick();
  expect(visible('timber arcade')).toBe(true);
  expect(visible('201 window wall')).toBe(true);
});

test('the camp plaza omits the restaurant and room interiors, with finite lighting on all visible batches',()=>{
  let visible=0;
  inn.tick(.1,61,0,-22,.4);
  inn.root.traverseVisible(o=>{
    if(!(o instanceof THREE.Mesh))return;
    visible++;
    expect(o.name).not.toMatch(/stairs and landings|kitchen and tables|hall wall/);
    const pool=o.geometry.getAttribute('pool');
    if(pool)expect(pool.array.every(Number.isFinite)).toBe(true);
  });
  expect(visible).toBeLessThanOrEqual(3);
  expect(inn.art.dusk.value).toBeCloseTo(.4);
});
