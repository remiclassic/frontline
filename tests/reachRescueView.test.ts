import * as T from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import type { Game } from '../src/Game';
import { flagshipBattle } from '../src/core/Battlefields';
import { ColossusView } from '../src/render/ColossusView';
import { localPoint } from '../src/sim/ColossusPlatforms';
import { IronColossus } from '../src/sim/Colossus';
import { reachFittingPalm, reachWheelCenter } from '../src/sim/ReachFitting';
import { cleanup, match, seed, world } from './harness';

function fixture(){
  seed(12);
  const w=world('titans-reach'),m=match(w,flagshipBattle(true));
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const game={gr:{scene,camera,particleScale:1},terrain:m.terrain,col:m.col,match:m,
    audio:{colossusVoice:vi.fn(),colossusStep:vi.fn()},effects:{spawn:vi.fn(),sparks:vi.fn()},
    settings:{data:{reducedMotion:false}}};
  const sim=m.colossus!, a=sim.assault!, ch=a.chains, u=sim.units[0];
  const view=new ColossusView(game as unknown as Game,m);
  function position(x:number,y:number,z:number){
    u.active=true;
    u.kneel=0;
    u.pos.set(x,y,z);
    u.deck.copy(u.pos).y+=42;
    camera.position.copy(u.deck);
  }
  function draw(dt=1/60) {
    view.update(dt);
    scene.updateMatrixWorld();
  }
  function dispose(){
    view.dispose();
    cleanup(w,m);
    expect(scene.children.length).toBe(0);
  }
  const item=(name:string)=>scene.getObjectByName(name)!;
  return {m,sim,a,ch,u,position,draw,dispose,item,game};
}

test('the moving wheel clears the deck while lifting and meets the dam spindle with the palm under it',()=>{
  const u=new IronColossus(0,582,59,-15);
  u.deck.y=101;
  const gear=new T.Vector3(), palm=new T.Vector3(), before=new T.Vector3();
  let jump=0, mismatch=0;
  for(let k=0;k<=1500;k++){
    const p=k/1500;
    reachWheelCenter(u,p,0,gear);
    reachFittingPalm(u,p,palm);
    if(k)jump=Math.max(jump,before.distanceTo(gear));
    if(p>=.21)mismatch=Math.max(mismatch,Math.abs((gear.y-palm.y)-5.08),Math.hypot(gear.x-palm.x,gear.z-palm.z));
    // The rack stays outboard of the rail until the wheel rises over the deck.
    if(p<.21)expect(gear.z-u.deck.z).toBeGreaterThan(12);
    before.copy(gear);
  }
  expect(jump).toBeLessThan(.2);
  expect(mismatch).toBeLessThan(.001);
  expect(gear.toArray()).toEqual([598.25,109,0]);
});

test('both chain anchors, controls, lock centers and the slipping cargo follow their live simulation poses',()=>{
  const {m,sim,ch,u,position,draw,dispose,item,game}=fixture();
  try{
    position(-254,32,-12);
    for(const obj of m.objectives.slice(0,2))obj.owner=0;
    u.completed.add('bridge');
    m.dyn.reach!.open('bridge');
    for(let k=0;k<170;k++){m.time+=.05;sim.update(.05);}
    draw();
    expect(ch.phase).toBe('snared');
    for(const hand of [0,1] as const){
      const prefix=hand?'Starboard':'Port', side=ch.sides[hand];
      for(const [part,world] of [['winch',side.anchor],['lock',side.lock],['release',side.lever]] as const){
        const mesh=item(prefix+' '+part);
        expect(mesh.visible).toBe(true);
        expect(mesh.getWorldPosition(new T.Vector3()).distanceTo(world)).toBeLessThan(.001);
      }
    }
    const links=item('Interlocking chains') as T.InstancedMesh;
    expect(links.count).toBeGreaterThan(40);
    expect(links.instanceMatrix.array.every(Number.isFinite)).toBe(true);
    // From the boarding ramp the Colossus' own shoulders block the view.
    // The ward sight must line up with exactly the same world-space hit.
    expect(item('Chain outline').visible).toBe(false);
    m.spawn(m.player,'hq');
    sim.platforms.attach(m.player,u,'deck');
    const cam=game.gr.camera;
    localPoint(u,cam.position,2.55,43.62,-13);
    cam.lookAt(ch.sides[1].lock);
    cam.updateMatrixWorld();
    draw();
    expect(item('Chain outline').visible).toBe(true);
    for(const hand of [0,1] as const){
      const outline=item((hand?'Starboard':'Port')+' lock outline') as T.Mesh;
      expect(outline.visible).toBe(true);
      expect(outline.position.clone().project(cam).distanceTo(ch.sides[hand].lock.clone().project(cam))).toBeLessThan(.001);
    }
    const wheel=item('Spillway wheel'),before=wheel.position.clone();
    for(let k=0;k<480;k++){m.time+=.05;sim.update(.05);}
    draw();
    expect(ch.phase).toBe('slipping');
    expect(wheel.position.y).toBeLessThan(before.y-7);
    expect(wheel.position.z).toBeGreaterThan(before.z+1);
    expect((item('Cargo lashings') as T.InstancedMesh).count).toBe(4);
    ch.phase='lost';ch.slip=1; m.over=true;
    draw(3);
    expect(wheel.position.x).toBe(-205);
    expect(wheel.position.y).toBeLessThan(0);
  }finally{dispose();}
});

test('the wheel waits for the wrist and the spillway opens only after installation',()=>{
  const {m,sim,ch,a,u,position,draw,dispose,item,game}=fixture();
  try{
    position(582,59,-15);
    const g=m.objectives[6];
    for(const obj of m.objectives)obj.owner=0;
    a.capture(g);
    m.spawn(m.player,'hq');
    sim.platforms.attach(m.player,u,'deck');
    for(let k=0;k<320;k++){m.time+=.05;sim.update(.05);a.tick(g,.05);}
    expect(ch.phase).toBe('snared');
    draw();
    const wheel=item('Spillway wheel'),water=item('Spillwater');
    const pose=wheel.quaternion.clone(), pos=wheel.position.clone();
    expect(water.visible).toBe(false);
    for(let k=0;k<90;k++){m.time+=.05;sim.update(.05);a.tick(g,.05);}
    draw();
    expect(wheel.position.distanceTo(pos)).toBeLessThan(.0001);
    expect(wheel.quaternion.angleTo(pose)).toBeLessThan(.0001);
    expect(ch.release(1,'hit')).toBe(true);
    game.settings.data.reducedMotion=true;
    for(let k=0;k<345;k++){m.time+=.05;sim.update(.05);a.tick(g,.05);}
    draw();
    expect(water.visible).toBe(true);
    expect(item('Cargo lashings').visible).toBe(false);
    expect(wheel.position.toArray()).toEqual([598.25,109,0]);
    expect(item('Sluice doors').position.y).toBeGreaterThan(107);
  }finally{dispose();}
});
