import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import type { Game } from '../src/Game';
import { DEFAULT_LOOK } from '../src/core/Career';
import { Settings } from '../src/core/Settings';
import { ColliderWorld } from '../src/world/Colliders';
import { CampActor, Walker } from '../src/warcamp/Walker';
import { CampRig } from '../src/warcamp/CampActor';
import { Soldier } from '../src/sim/Soldier';
import { characterKit } from '../src/render/creatures/Species';

function fixture() {
  const game = {
    choice: { cls: 'leader' },
    career: { data: { look: DEFAULT_LOOK } },
    gr: {
      scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(75, 16/9),
      removeViewmodel() { game.gr.viewmodel = undefined; }
    },
    terrain: { heightAt: () => 4, raycast: () => Infinity },
    col: new ColliderWorld(), settings: new Settings(), audio: { step() {}, land() {} }
  } as unknown as Game;
  return {game, walker:new Walker(game)};
}

describe('Warcamp locomotion', () => {
  it('uses the tap direction on a quick release, blocks a second dodge, then cancels on teleport',()=>{
    const {walker:w}=fixture();
    w.tick(.05,0,0,0,0,false,false,true,{x:-1,y:0});
    expect(w.actor.soldier.gait.dodgeSide).toBe(-1);
    for(let i=0;i<9;i++)w.tick(.05,0,0,0,0,false,false,i===3);
    expect(w.x).toBeCloseTo(-3.01275,5);
    expect(w.z).toBe(27);
    w.tick(.05,0,0,0,0,false,false,true);
    expect(w.actor.soldier.gait.mode).toBe('idle');
    w.teleport(3,8,0);
    w.tick(.05,0,0,0,0,false,false,true);
    expect(w.z).toBeGreaterThan(8);
    w.teleport(3,8,0);
    w.tick(.05,0,0,0,0,false,false);
    expect(w.z).toBe(8);
    expect(w.actor.soldier.gait.dodge).toBe(0);
    w.dispose();
  });
  it('permits a late jump from a ledge once and compresses on contact',()=>{
    const {game,walker:w}=fixture();
    game.terrain.heightAt=(_x,z)=>z>=26.8?4:3;
    for(let i=0;i<2;i++)w.tick(.05,0,1,0,0,false,false);
    expect(w.actor.soldier.airborne).toBe(true);
    w.tick(.05,0,1,0,0,false,true);
    expect(w.y).toBeGreaterThan(4);
    let max=w.y,landed=false;
    for(let i=0;i<23;i++){
      w.tick(.05,0,1,0,0,false,i===0,i===1);
      expect(w.actor.soldier.gait.dodge).toBe(0);
      max=Math.max(max,w.y);
      landed ||= w.actor.soldier.gait.mode==='land';
    }
    expect(max).toBeLessThan(4.9);
    expect(landed).toBe(true);
    expect(w.y).toBe(3);
    w.dispose();
  });
  it('frames the royal spire and stays inside the gate throughout arrival',()=>{
    const {game,walker:w}=fixture(), cam=game.gr.camera;
    const peak=new THREE.Vector3(0,39,-32);
    for(let i=0;i<42;i++){
      w.tick(.1,0,0,0,0,false,false);
      cam.updateMatrixWorld(true);
      const p=peak.clone().project(cam);
      expect(Math.abs(p.x)).toBeLessThan(.28);
      expect(p.y).toBeLessThan(.98);
      expect(p.y).toBeGreaterThan(0);
      expect(cam.position.z).toBeLessThan(30.5);
    }
    expect(w.intro).toBe(false);
    const ear=new THREE.Vector3(w.x,w.y+1.92,w.z).project(cam);
    const boot=new THREE.Vector3(w.x,w.y,w.z).project(cam);
    expect(ear.y-boot.y).toBeGreaterThan(.68);
    expect(boot.y).toBeGreaterThan(-.92);
    w.dispose();
  });
  it('pins the embroidered cloak at the shoulders and animates a separate hem on the player',()=>{
    const {game,walker:w}=fixture();
    const mantle=w.actor.root.getObjectByName('Crown mantle') as THREE.Mesh;
    expect(mantle?.castShadow).toBe(true);
    const guard = new CampActor(game,3,'leader');
    expect(guard.root.getObjectByName('Crown mantle')).toBeUndefined();
    const pos = mantle.geometry.getAttribute('position');
    const before = Float32Array.from(pos.array);
    w.skip();
    for (let i=0;i<20;i++)w.tick(.05,0,0,0,0,false,false);
    expect(pos.array.every(Number.isFinite)).toBe(true);
    let shoulder=0,hem=0;
    for(let i=0;i<pos.count;i++) {
      const delta=Math.abs(pos.getX(i)-before[i*3]);
      if(pos.getY(i)>.505)shoulder=Math.max(shoulder,delta);
      if(pos.getY(i)<-.25)hem=Math.max(hem,delta);
    }
    expect(shoulder).toBeLessThan(.001);
    expect(hem).toBeGreaterThan(.01);
    guard.dispose();
    w.dispose();
  });
  it('changes dyed sleeves in the preview and the camp without recolouring the shared source',()=>{
    class Review extends CampRig {
      get sleeve(){return this.armU[0].geometry.getAttribute('color');}
    }
    const s=new Soldier(14,'',0,'medic');
    const fresh=characterKit('rabbit',0).upperArm;
    const base=Float32Array.from(fresh.getAttribute('color').array);
    const dyed={...DEFAULT_LOOK,uniform:'woodland'};
    const display=new Review(s,dyed,true,true), live=new Review(s,dyed,true);
    expect(display.sleeve.array).not.toEqual(base);
    expect(display.sleeve).toBe(live.sleeve);
    live.setLod(1);
    live.setLod(0);
    expect(live.sleeve).toBe(display.sleeve);
    expect(fresh.getAttribute('color').array).toEqual(base);
    display.dispose();
    live.dispose();
  });
  it('keeps the carrier holding a crate while walking and releases the pose on command',()=>{
    const {game,walker:w}=fixture();
    const porter=new CampActor(game,8,'rifleman');
    porter.detailRange=17;
    porter.emote('carry');
    for(let i=0;i<50;i++)porter.tick(.1,1,22+i*.12,Math.PI,1.2);
    expect(porter.emoteName).toBe('carry');
    porter.emote('idle');
    expect(porter.emoteName).toBe('idle');
    porter.dispose();
    w.dispose();
  });
  it('keeps boot shadows at the foot of a bench and avoids projecting over ledges or while jumping',()=>{
    const {game,walker:w}=fixture();
    const projected=w.actor.root.getObjectByName('Sun projection')!;
    expect(projected.visible).toBe(true);
    game.terrain.heightAt=(x,z)=>Math.hypot(x,z-27)<.42?4:3;
    w.tick(1/30,0,0,0,0,false,false);
    expect(projected.visible).toBe(false);
    game.terrain.heightAt=()=>4;
    w.tick(1/30,0,0,0,0,false,true);
    expect(projected.visible).toBe(false);
    expect(w.actor.root.getObjectByName('Boot contact')!.visible).toBe(false);
    const seated=new CampActor(game,5,'scout');
    seated.emote('sit');
    for(let i=0;i<40;i++)seated.tick(1/30,1,20,.5,0,4.46);
    const shadow=seated.root.getObjectByName('Boot contact')!;
    expect(shadow.visible).toBe(true);
    expect(shadow.getWorldPosition(new THREE.Vector3()).y).toBeCloseTo(4.045);
    seated.dispose();
    w.dispose();
  });
  it('interrupts the establishing shot, walks relative to the camera and normalises diagonals', () => {
    const {game, walker:w} = fixture();
    expect(w.intro).toBe(true);
    for(let i=0;i<60;i++) w.tick(1/60,1,1,i?0:Math.PI/2,0,false,false);
    expect(w.intro).toBe(false);
    expect(w.x).toBeGreaterThan(3);
    expect(w.z-27).toBeCloseTo(w.x);
    expect(Math.hypot(w.x,w.z-27)).toBeLessThan(4.61);
    game.settings.data.invertY = true;
    const pitch = w.pitch;
    w.tick(1/60,0,0,0,.1,false,false);
    expect(w.pitch).toBeGreaterThan(pitch);
    w.dispose();
  });
  it('shortens the chase camera at a wall and cannot sprint through that wall', () => {
    const {game, walker:w} = fixture();
    game.col.addBox(0,28,8,.1,0,4,10);
    w.skip();
    for(let i=0;i<20;i++) w.tick(.1,0,-1,0,0,true,false);
    expect(w.z).toBeCloseTo(27.56);
    expect(game.gr.camera.position.z).toBeLessThan(27.9);
    expect(w.actor.soldier.speed).toBeCloseTo(0);
    w.teleport(5,2,0);
    w.tick(.1,0,0,0,0,false,true);
    expect(w.y).toBeGreaterThan(4);
    for(let i=0;i<10;i++) w.tick(.1,0,0,0,0,false,false);
    expect(w.y).toBe(4);
    expect(w.x).toBe(5);
    expect(w.z).toBe(2);
    w.dispose();
  });
  it('uses a solid crossing and stops at deep water', () => {
    const {game, walker:w} = fixture();
    game.terrain.heightAt = (_x,z) => z<26 && z>20 ? -2 : 4;
    for(let i=0;i<20;i++) w.tick(.1,0,1,0,0,false,false);
    expect(w.z).toBeGreaterThanOrEqual(26);
    game.col.addBox(0,23,2,3.5,0,3.9,4.05);
    for(let i=0;i<20;i++) w.tick(.1,0,1,0,0,false,false);
    expect(w.z).toBeLessThan(20);
    w.dispose();
  });
  it('keeps poses finite, swaps species in both lenses and frees the independent layer', () => {
    const {game,walker:w}=fixture();
    game.settings.data.reducedMotion = true;
    w.toggle();
    w.tick(.016,0,0,0,0,false,false);
    expect(w.actor.root.visible).toBe(false);
    expect(game.gr.viewmodel?.arms[0].id).toBe('fox');
    w.appearance('medic');
    w.tick(.016,0,0,0,0,false,false);
    expect(game.gr.viewmodel?.arms[0].id).toBe('rabbit');
    const other = new CampActor(game,4,'crewman');
    for (const name of ['wave','point','cheer','sit'] as const) {
      w.emote(name);
      w.tick(.1,0,0,0,0,false,false);
      other.tick(.1,w.x,w.z,0);
      expect(w.actor.root.visible).toBe(true);
      expect(game.gr.viewmodel?.root.visible).toBe(false);
      game.gr.scene.updateMatrixWorld(true);
      game.gr.scene.traverse(obj => expect(obj.matrixWorld.elements.every(Number.isFinite)).toBe(true));
    }
    expect(game.col.count).toBe(0);
    w.tick(.1,0,1,0,0,false,false);
    expect(w.actor.emoteName).toBe('idle');
    other.dispose();
    w.dispose();
    expect(game.gr.scene.children).toHaveLength(0);
    expect(game.gr.viewmodel).toBeUndefined();
  });
});
