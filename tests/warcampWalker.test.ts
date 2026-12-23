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
import { CLASS_CHARACTER, movementFor } from '../src/sim/CreatureMovement';
import { CLASS_IDS, type ClassId } from '../src/config';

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

describe('Warcamp binoculars',()=>{
  function advance(w:Walker,frames=8) {
    for(let i=0;i<frames;i++)w.tick(.05,0,0,0,0,false,false);
  }

  it.each([true,false])('borrows the eye camera and restores the preferred view (first = %s)',first=>{
    const {game,walker:w}=fixture(), cam=game.gr.camera;
    if(first)w.toggle();
    else w.skip();
    advance(w);
    const fov=cam.fov, scale=cam.projectionMatrix.elements[5];
    expect(w.item).toBe('');
    expect(w.actor.root.visible).toBe(!first);
    expect(game.gr.viewmodel?.root.visible).toBeFalsy();

    w.toggleBinoculars();
    advance(w,3);
    if(first){
      expect(game.gr.viewmodel?.root.visible).toBe(true);
      expect(game.gr.viewmodel?.cur).toBe('optic');
    }
    advance(w,5);
    expect(w.binoculars).toBe('toggle');
    expect(w.looking).toBe(true);
    expect(game.settings.data.thirdPerson).toBe(!first);
    expect(w.actor.root.visible).toBe(false);
    expect(game.gr.viewmodel?.root.visible).toBeFalsy();
    expect(cam.projectionMatrix.elements[5]/scale).toBeCloseTo(4);
    const {yaw,pitch}=w;
    w.tick(.05,0,0,.4,.2,false,false);
    expect(w.yaw).toBeCloseTo(yaw-.1);
    expect(w.pitch).toBeCloseTo(pitch-.05);

    w.toggleBinoculars();
    advance(w);
    expect(w.looking).toBe(false);
    expect(w.first).toBe(first);
    expect(w.actor.root.visible).toBe(!first);
    expect(game.gr.viewmodel?.root.visible).toBeFalsy();
    expect(cam.fov).toBe(fov);
    w.dispose();
  });

  it('skips the raise animation with reduced motion and clamps wheel zoom while the button cycles',()=>{
    const {game,walker:w}=fixture(), cam=game.gr.camera;
    game.settings.data.reducedMotion=true;
    game.settings.data.fov=95;
    w.poseFirst(true);
    advance(w,1);
    const scale=cam.projectionMatrix.elements[5];
    w.toggleBinoculars(true);
    advance(w,1);
    expect(w.binoculars).toBe('held');
    expect(w.looking).toBe(true);
    expect(game.gr.viewmodel?.root.visible).toBeFalsy();
    for(const [wheel,zoom] of [[0,6],[-1,6],[0,2],[1,2],[-1,4],[1,2],[0,4]]){
      w.changeZoom(wheel);
      advance(w,1);
      expect(w.opticZoom).toBe(zoom);
      expect(cam.projectionMatrix.elements[5]/scale).toBeCloseTo(zoom);
    }
    w.dispose();
  });

  it('clears both the hands and zoom before a menu suspends camera updates',()=>{
    const {game,walker:w}=fixture();
    w.poseFirst(true);
    for(const frames of [3,8]){
      w.toggleBinoculars();
      advance(w,frames);
      w.stowBinoculars();
      expect(game.gr.viewmodel?.root.visible).toBeFalsy();
      expect(game.gr.camera.fov).toBe(game.settings.data.fov);
      expect(w.looking).toBe(false);
    }
    w.dispose();
  });

  it.each(['view','emote','travel','table'])('puts the binoculars away on %s',action=>{
    const {game,walker:w}=fixture();
    w.poseFirst(true);
    w.toggleBinoculars();
    advance(w);
    expect(w.looking).toBe(true);
    if(action==='view')w.toggle();
    if(action==='emote')w.perform('wave');
    if(action==='travel')w.teleport(0,12,1);
    if(action==='table'){w.tableView(true);w.tableView(false);}
    advance(w);
    expect(w.binoculars).toBe('');
    expect(w.looking).toBe(false);
    expect(game.gr.camera.fov).toBe(game.settings.data.fov);
    expect(game.gr.viewmodel?.root.visible).toBeFalsy();
    w.dispose();
  });
});

describe('Warcamp locomotion', () => {
  it('lets the camera orbit a performance and returns to the preferred view when it ends',()=>{
    const {game,walker:w}=fixture();
    w.poseFirst(true);
    for(const pose of ['dance','wave'] as const){
      const yaw=w.yaw;
      w.perform(pose);
      for(let i=0;i<15;i++)w.tick(.05,0,0,.14,0,false,false);
      expect(w.actor.emoteName).toBe(pose);
      expect(w.actor.soldier.yaw).toBeCloseTo(yaw);
      expect(w.yaw).toBeCloseTo(yaw-2.1);
      expect(w.actor.root.visible).toBe(true);
      expect(game.gr.viewmodel?.root.visible).toBeFalsy();
      if(pose==='dance')w.perform('idle');
      for(let i=0;i<60;i++)w.tick(.05,0,0,0,0,false,false);
      expect(w.actor.emoteName).toBe('idle');
      expect(w.actor.soldier.yaw).toBeCloseTo(w.yaw);
      expect(w.actor.root.visible).toBe(false);
      expect(game.gr.viewmodel?.root.visible).toBeFalsy();
    }
    w.dispose();
  });
  it('stops residual running velocity for a seated pose and cancels on new movement, jump, dodge and swap',()=>{
    const {walker:w}=fixture();
    w.tick(.1,0,1,0,0,true,false);
    const z=w.z;
    w.perform('sit');
    w.tick(.05,0,0,0,0,false,false);
    expect(w.z).toBeCloseTo(z);
    expect(w.actor.emoteName).toBe('sit');
    w.tick(.05,1,0,0,0,false,false);
    expect(w.actor.emoteName).toBe('idle');
    for(const jump of [true,false]){
      w.teleport(0,27,0);
      w.perform('dance');
      w.tick(.05,0,0,0,0,false,jump,!jump);
      expect(w.actor.emoteName).toBe('idle');
    }
    w.perform('dance');
    w.appearance('crewman');
    expect(w.actor.emoteName).toBe('idle');
    expect(w.actor.root.userData.species).toBe('beaver');
    w.dispose();
  });
  it.each(CLASS_IDS)('%s gets two impulses on three presses and can jump again after landing',cls=>{
    const {walker:w}=fixture();
    w.appearance(cls);
    expect(w.actor['rig'].character).toBe(CLASS_CHARACTER[cls]);
    expect(movementFor(cls).hint).toBeTruthy();
    let launches=0, peak=0, fall=0;
    for(let i=0;i<128;i++){
      const before=w.velY;
      w.tick(1/60,0,0,0,0,false,i===0||i===19||i===30);
      if(w.velY>0 && w.velY>before+.01)launches++;
      peak=Math.max(peak,w.y-4);
      fall=Math.min(fall,w.velY);
    }
    expect(launches).toBe(2);
    expect(w.y).toBe(4);
    expect(peak).toBeCloseTo(cls==='medic'?2.25:1.78,2);
    if(cls==='marksman') expect(fall).toBeCloseTo(-2.1,5);
    w.tick(1/60,0,0,0,0,false,true);
    expect(w.velY).toBeGreaterThan(5);
    w.dispose();
  });

  it('pounces, steers in the air, bounds and slides according to the selected creature',()=>{
    const {walker:w}=fixture();
    function move(cls:ClassId) {
      w.appearance(cls);
      w.teleport(0,27,0);
      let launch=0, cruise=0, slide=0;
      for(let i=0;i<86;i++) {
        w.tick(1/60,0,1,0,0,false,i===0||i===18);
        const gait=w.actor.soldier.gait;
        if(i===18)launch=gait.speed;
        if(i===48)cruise=gait.speed;
        if(i===70)slide=gait.speed;
      }
      return {launch,cruise,slide};
    }
    expect(move('leader').launch).toBeGreaterThan(10);
    expect(move('support').cruise).toBeGreaterThan(7.5);
    expect(move('engineer').slide).toBeGreaterThan(6);
    expect(move('rifleman').slide).toBeCloseTo(4.6,1);
    function turn(cls:ClassId) {
      w.appearance(cls);
      w.teleport(0,27,0);
      for(let i=0;i<22;i++)w.tick(1/60,i<18?1:-1,0,0,0,false,i===0);
      return w.actor.soldier.gait.vx;
    }
    expect(turn('leader')).toBeGreaterThan(0);
    expect(turn('scout')).toBeLessThan(-1);
    w.dispose();
  });

  it.each([20,30,60,120])('the owl glide and badger dive resolve consistently at %i Hz',hz=>{
    const {walker:w}=fixture();
    for(const cls of ['marksman','rifleman'] as const) {
      w.appearance(cls);
      w.teleport(0,27,0);
      let fall=0;
      for(let i=0;i<Math.round(hz*1.1);i++) {
        w.tick(1/hz,0,0,0,0,false,i===0||i===hz*.3,i===hz*.6);
        fall=Math.min(fall,w.velY);
      }
      if(cls==='marksman') {
        expect(fall).toBeCloseTo(-2.1,4);
        expect(w.y).toBeCloseTo(5.175,2);
      } else {
        expect(fall).toBeCloseTo(-10,4);
        expect(w.y).toBe(4);
      }
    }
    w.dispose();
  });

  it('cancels queued takeoffs on teleport and on a change of creature',()=>{
    const {walker:w}=fixture();
    for(const reset of [()=>w.teleport(0,27,0),()=>w.appearance('medic')]){
      w.tick(.05,0,0,0,0,false,true);
      w.tick(.05,0,0,0,0,false,true);
      reset();
      let peak=0;
      for(let i=0;i<25;i++) {
        w.tick(.05,0,0,0,0,false,false);
        peak=Math.max(peak,w.y);
      }
      expect(peak).toBeLessThan(4.9);
    }
    w.dispose();
  });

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
  it('preserves a late ledge jump, then permits just one air jump before contact',()=>{
    const {game,walker:w}=fixture();
    game.terrain.heightAt=(_x,z)=>z>=26.8?4:3;
    for(let i=0;i<2;i++)w.tick(.05,0,1,0,0,false,false);
    expect(w.actor.soldier.airborne).toBe(true);
    w.tick(.05,0,1,0,0,false,true);
    expect(w.y).toBeGreaterThan(4);
    let max=w.y,landed=false;
    for(let i=0;i<23;i++){
      w.tick(.05,0,1,0,0,false,i===5 || i===10,i===1);
      expect(w.actor.soldier.gait.dodge).toBe(0);
      max=Math.max(max,w.y);
      landed ||= w.actor.soldier.gait.mode==='land';
    }
    expect(max).toBeGreaterThan(5.6);
    expect(max).toBeLessThan(5.8);
    expect(landed).toBe(true);
    expect(w.y).toBe(3);
    w.dispose();
  });
  it('warms the landing view without advancing or skipping the descent',()=>{
    const {game,walker:w}=fixture(), cam=game.gr.camera;
    const start=cam.position.clone(), fov=cam.fov, rotation=cam.quaternion.clone();
    const end=new THREE.Vector3();
    w.previewLanding(()=>end.copy(cam.position));
    expect(start.y-end.y).toBeCloseTo(17.6);
    expect(cam.position.equals(start)).toBe(true);
    expect(cam.quaternion.equals(rotation)).toBe(true);
    expect(cam.fov).toBe(fov);
    expect(w.intro).toBe(true);
    w.skip();
    w.tick(0,0,0,0,0,false,false);
    expect(cam.position.equals(end)).toBe(true);
    w.previewLanding(()=>{throw Error('Skipped arrivals should not need a second view')});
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
  it('frames the player beside the war table on resize and restores first person on close',()=>{
    const {game,walker:w}=fixture(), cam=game.gr.camera;
    w.teleport(2,17,1.1);
    w.poseFirst(true);
    w.tick(0,0,0,0,0,false,false);
    const pos=cam.position.clone(), rot=cam.quaternion.clone(), fov=cam.fov;
    w.tableView(true);
    cam.updateMatrixWorld(true);
    const boot=new THREE.Vector3(w.x,w.y,w.z), ear=new THREE.Vector3(w.x,w.y+1.92,w.z);
    const feet=boot.clone().project(cam);
    expect(feet.x).toBeCloseTo(.2,1);
    expect(feet.y).toBeCloseTo(-.72,1);
    expect(ear.project(cam).y-feet.y).toBeCloseTo(.8,1);
    expect(w.actor.root.visible).toBe(true);
    expect(game.gr.viewmodel?.root.visible).toBeFalsy();
    cam.aspect=4/3;
    w.tableView(true);
    expect(boot.project(cam).x).toBeGreaterThan(.4);
    w.tableView(false);
    expect(cam.view?.enabled).toBe(false);
    expect(cam.position.equals(pos)).toBe(true);
    expect(cam.quaternion.equals(rot)).toBe(true);
    expect(cam.fov).toBe(fov);
    expect(game.gr.viewmodel?.root.visible).toBeFalsy();
    expect(w.actor.root.visible).toBe(false);
    w.dispose();
  });
  it('keeps the table camera in front of walls and releases its lens on deployment',()=>{
    const {game,walker:w}=fixture();
    game.col.addBox(0,28,8,.1,0,4,10);
    w.skip();
    w.tableView(true);
    expect(game.gr.camera.position.z).toBeLessThan(27.9);
    w.dispose();
    expect(game.gr.camera.view?.enabled).toBe(false);
  });
  it('uses the measured panel width to keep the player in view on a short landscape screen',()=>{
    const {game,walker:w}=fixture(), cam=game.gr.camera;
    cam.aspect=844/390;
    w.skip();
    w.tableView(true,0,470/844);
    cam.updateMatrixWorld(true);
    const hero=new THREE.Vector3(w.x,w.y+1,w.z).project(cam);
    expect((hero.x+1)*422).toBeGreaterThan(470+48);
    w.dispose();
  });
  it('keeps the avatar between a wide station directory and the edge of the screen',()=>{
    const {game,walker:w}=fixture(), cam=game.gr.camera;
    cam.aspect=1366/768;
    w.skip();
    w.tableView(true,0,1089/1366);
    cam.updateMatrixWorld(true);
    const x=(new THREE.Vector3(w.x,w.y+1,w.z).project(cam).x+1)*683;
    expect(x).toBeGreaterThan(1089+80);
    expect(x).toBeLessThan(1366-145);
    w.dispose();
  });
  it('shows the active character on arrival and after outfit changes without moving them',()=>{
    const {walker:w}=fixture();
    w.skip();
    w.tableView(true);
    expect(w.actor.root.visible).toBe(true);
    w.appearance('medic');
    w.tableView(true,1/60);
    expect(w.actor.root.visible).toBe(true);
    expect(w.actor.root.position.toArray()).toEqual([0,4,27]);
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
  it('skips hidden camp models and restores their transforms on the first visible frame',()=>{
    const {game,walker:w}=fixture();
    const guard=new CampActor(game,3,'leader');
    const {scene,camera}=game.gr;
    camera.position.set(0,6,0);
    guard.tick(.05,1,0,0);
    const close=guard.root.children.find(m=>m.visible)!;
    const far=guard.root.children.find(m=>!m.visible)!;
    const a=new THREE.Object3D(), b=new THREE.Object3D();
    close.add(a);far.add(b);
    const x=(m:THREE.Object3D)=>m.matrixWorld.elements[12];
    scene.updateMatrixWorld();
    expect([x(a),x(b)]).toEqual([1,0]);
    guard.tick(.05,43,0,0);
    scene.updateMatrixWorld(true);
    expect([x(a),x(b)]).toEqual([1,43]);
    // An explicit contact query can still resolve the hidden branch.
    expect(a.getWorldPosition(new THREE.Vector3()).x).toBe(43);
    guard.tick(.05,3,0,0);
    scene.updateMatrixWorld();
    expect([x(a),x(b)]).toEqual([3,43]);
    guard.root.visible=false;
    guard.root.position.x=5;
    scene.updateMatrixWorld();
    expect([x(a),x(b)]).toEqual([3,43]);
    guard.root.traverse(o=>{o.visible=true}); // shader warm-up
    scene.updateMatrixWorld();
    expect([x(a),x(b)]).toEqual([5,5]);
    guard.dispose();w.dispose();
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
  it('jumps into a river, swims, walks out and stays on a solid crossing', () => {
    const {game, walker:w}=fixture();
    game.terrain.heightAt=(_x,z)=>Math.min(4,Math.max(-3,Math.abs(z-18)-8));
    w.teleport(0,30,0);
    let entered=false;
    for(let i=0;i<360;i++){
      w.tick(1/60,0,1,0,0,false,i===25);
      if(w.actor.soldier.swimming){
        expect(w.y).toBeCloseTo(-1.14);
        expect(w.actor.soldier.airborne).toBe(false);
        entered=true;
      }
    }
    expect(entered).toBe(true);
    expect(w.z).toBeLessThan(11);
    expect(w.actor.soldier.swimming).toBe(false);
    w.teleport(0,30,0);
    game.col.addBox(0,18,2,12,0,3.9,4.05);
    for(let i=0;i<30;i++){
      w.tick(.1,0,1,0,0,false,false);
      expect(w.actor.soldier.swimming).toBe(false);
      expect(w.y).toBeGreaterThanOrEqual(4);
    }
    expect(w.z).toBeLessThan(18);
    w.dispose();
  });
  it('centres the weapon on the range reticle in every firing stance and clears the glass when scoped',()=>{
    const {game,walker:w}=fixture();
    w.poseFirst(true);
    w.item='rifle';
    const step=()=>{for(let n=0;n<12;n++)w.tick(1/60,0,0,0,0,false,false);};
    for(const pose of ['standing','wall','prone'] as const){
      w.rangePose=pose;
      w.rangeZoom=1.5;
      step();
      const vm=game.gr.viewmodel!;
      const sight=()=>vm.models[vm.cur].sight.clone().applyMatrix4(vm.mount.matrix);
      expect(vm.root.visible).toBe(true);
      expect(Math.hypot(sight().x,sight().y)).toBeLessThan(1e-6);
      w.rangeZoom=1;
      step();
      expect(sight().x).toBeGreaterThan(.04);
    }
    w.item='dmr';w.rangeZoom=3;
    step();
    expect(game.gr.viewmodel!.root.visible).toBe(false);
    w.dispose();
  });
  it('keeps poses finite, swaps species on practice gear and frees the independent layer', () => {
    const {game,walker:w}=fixture();
    game.settings.data.reducedMotion = true;
    w.poseFirst(true);
    w.item='rifle';
    w.rangeZoom=2;
    w.tick(.016,0,0,0,0,false,false);
    expect(w.actor.root.visible).toBe(false);
    expect(game.gr.viewmodel?.root.visible).toBe(true);
    expect(game.gr.viewmodel?.cur).toBe(w.item);
    expect(game.gr.camera.fov).toBe(game.settings.data.fov/2);
    expect(game.gr.viewmodel?.arms[0].id).toBe('fox');
    w.appearance('medic');
    w.tick(.016,0,0,0,0,false,false);
    expect(game.gr.viewmodel?.arms[0].id).toBe('rabbit');
    w.item='';
    w.rangeZoom=1;
    w.tick(.016,0,0,0,0,false,false);
    expect(game.gr.viewmodel?.root.visible).toBeFalsy();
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

describe('Warcamp waterfall passage',()=>{
  it('swims under the falls, lands on the shelf, and returns to open water',()=>{
    const {walker:w,game}=fixture();
    game.terrain.heightAt=()=>-1.4;
    w.teleport(121,-124,0);
    const walk=(frames:number)=>{for(let i=0;i<frames;i++)w.tick(.025,0,1,0,0,false,false)};
    walk(320);
    expect(w.z).toBeLessThan(-145);
    expect(w.actor.soldier.swimming).toBe(true);
    walk(380);
    expect(w.z).toBe(-168);
    expect(w.y).toBeCloseTo(1.15);
    expect(w.actor.soldier.swimming).toBe(false);
    w.yaw=Math.PI;
    walk(570);
    expect(w.z).toBeGreaterThan(-137);
    expect(w.actor.soldier.swimming).toBe(true);
    w.dispose();
  });
  it('retains the camp boundary away from the waterfall',()=>{
    const {walker:w}=fixture();
    w.teleport(25,-140,0);
    for(let i=0;i<80;i++)w.tick(.05,0,1,0,0,false,false);
    expect(w.z).toBe(-145);
    w.dispose();
  });
});

it('orbits an idle walker and turns into camera-relative movement',()=>{
  const {walker:w}=fixture();
  w.teleport(0,0,0);
  w.tick(.05,0,0,Math.PI,0,false,false);
  w.tick(.05,0,0,0,0,false,false);
  expect(w.heading).toBe(0);
  expect(w.yaw).toBeCloseTo(-Math.PI);
  for(let i=0;i<20;i++)w.tick(.05,0,1,0,0,false,false);
  expect(w.z).toBeGreaterThan(0);
  expect(w.heading).toBeCloseTo(w.yaw);
});
