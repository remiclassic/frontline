import * as T from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import type { Game } from '../src/Game';
import type { Match } from '../src/sim/Match';
import { ColossusView } from '../src/render/ColossusView';
import { IronColossus } from '../src/sim/Colossus';
import { localPoint } from '../src/sim/ColossusPlatforms';
import { cleanup, match, seed, world } from './harness';

function fixture(heightAt=(x:number,z:number)=>.04*x+.02*z,duel=false){
  const scene=new T.Scene(), camera=new T.PerspectiveCamera();
  scene.fog=new T.Fog(0xb7ddee,100,450);
  const game={gr:{scene,camera,particleScale:1},terrain:{heightAt},col:{groundTop:(_x:number,_z:number)=>-Infinity},
    audio:{colossusStep:vi.fn(),colossusVoice:vi.fn()},effects:{spawn:vi.fn(),sparks:vi.fn()},
    settings:{data:{reducedMotion:false}},pc:{shake:0}};
  const unit=new IronColossus(0,0,0,0);
  const units=duel?[unit,new IronColossus(1,125,0,0)]:[unit];
  const view=new ColossusView(game as unknown as Game,{colossus:{units}} as unknown as Match);
  const root=scene.children[0];
  function meshes(name:string){
    const list:T.Mesh[]=[];
    root.traverse(obj=>{if(obj.name===name)list.push(obj as T.Mesh);});
    return list;
  }
  function update(dt=1/60){
    view.update(dt);
    scene.updateMatrixWorld();
  }
  return {game,scene,view,root,unit,meshes,update};
}
const position=(o:T.Object3D)=>o.getWorldPosition(new T.Vector3());
const rotation=(o:T.Object3D)=>o.getWorldQuaternion(new T.Quaternion());

test('the opening formation faces A and has a clear approach past both pairs of heels',()=>{
  seed(897);
  const w=world('titans-reach');
  for(const cls of ['leader','rifleman','medic'] as const){
    const m=match(w,{mode:'breakthrough',flagship:true,teamSize:12,vehicles:false,events:false},{cls});
    const scene=new T.Scene(),camera=new T.PerspectiveCamera();
    const view=new ColossusView({gr:{scene,camera},terrain:m.terrain,col:m.col,match:m} as unknown as Game,m);
    try{
      expect(m.deployPlayer('hq'),cls).toBe(true);
      const p=m.player, a=m.objectives[0].def;
      const forward=new T.Vector3(-Math.sin(p.yaw),0,-Math.cos(p.yaw));
      const target=new T.Vector3(a.x-p.pos.x,0,a.z-p.pos.z);
      expect(forward.dot(target.clone().normalize()),cls).toBeGreaterThan(.999);
      expect(Math.abs(p.pitch),cls).toBeLessThan(.12);
      camera.position.copy(p.pos).y+=p.eye;
      view.update(0);
      scene.updateMatrixWorld();
      const feet:T.Mesh[]=[];
      scene.traverse(o=>{if(o instanceof T.Mesh&&o.name==='Foot')feet.push(o);});
      // Test both machines. The rival must also leave the HQ runway clear.
      expect(feet.length).toBe(8);
      const distance=target.length()-a.r;
      for(const side of [-1,0,1]){
        const origin=camera.position.clone().add(new T.Vector3(-forward.z*side,0,forward.x*side));
        const ray=new T.Raycaster(origin,forward,0,distance);
        expect(ray.intersectObjects(feet,false).length,cls).toBe(0);
        for(let d=0;d<distance;d+=.5){
          const x=origin.x+forward.x*d,z=origin.z+forward.z*d;
          expect(m.col.resolveCircle({x,z},.45,m.terrain.heightAt(x,z),1.8),cls+' at '+d).toBe(false);
        }
      }
    }finally{
      view.dispose();
      cleanup(w,m);
    }
  }
});

test('a distant rig keeps moving on every tick and planted soles hold their world orientation',()=>{
  const {game,meshes,unit,update,view}=fixture();
  const feet=meshes('Foot'),start=feet.map(position),angles=feet.map(rotation);
  const deck=meshes('Troop deck')[0];
  game.gr.camera.position.x=270;
  unit.state='Advancing';
  for(let tick=0;tick<8;tick++){
    unit.pos.x+=.11;
    unit.deck.x+=.11;
    unit.yaw+=.004;
    update();
    expect(position(deck).distanceTo(unit.deck)).toBeLessThan(1e-5);
    feet.forEach((foot,i)=>{
      expect(position(foot).distanceTo(start[i])).toBeLessThan(1e-5);
      expect(rotation(foot).angleTo(angles[i])).toBeLessThan(1e-5);
    });
  }
  view.dispose();
});

test('the off-centre pickup route plants all four feet on the deployed Divide bridge',()=>{
  const {game,meshes,unit,update,view}=fixture((_x,z)=>-4+z*.12);
  game.col.groundTop=(x,z)=>Math.abs(x+205)<=30&&Math.abs(z)<7?32.2:-Infinity;
  unit.pos.set(-205,32.2,-23);
  unit.deck.copy(unit.pos).y+=42;
  update();
  const feet=meshes('Foot');
  for(const foot of feet){
    const p=position(foot);
    expect(p.y).toBeCloseTo(32.2);
    expect(Math.abs(p.z)).toBeLessThan(6);
    expect(new T.Vector3(0,1,0).applyQuaternion(rotation(foot)).y).toBeCloseTo(1);
  }
  expect(feet.filter(f=>position(f).z>0)).toHaveLength(2);
  view.dispose();
});

test('hull pitch holds when paused and the shield expands without snapping to half height',()=>{
  const {unit,meshes,update,view}=fixture(()=>0);
  const hull=meshes('Armoured hull')[0],shield=meshes('Defensive perimeter')[0];
  unit.state='Breaching';
  unit.pulseAt=0;
  unit.shieldUntil=5;
  for(let tick=0;tick<47;tick++)update();
  const scale=shield.scale.clone();
  update(2/60);
  expect(shield.visible).toBe(true);
  expect(shield.scale.distanceTo(scale)).toBeLessThan(.02);
  const pitch=hull.rotation.x;
  for(let i=0;i<50;i++)update(0);
  expect(hull.rotation.x).toBeCloseTo(pitch,7);
  view.dispose();
});

test('extra render frames between simulation ticks do not alter the stride length',()=>{
  const single=fixture(()=>0),double=fixture(()=>0);
  const a=single.meshes('Foot'),b=double.meshes('Foot');
  const clock={time:0};
  for(const f of [single,double]){
    Object.assign(f.game,{match:clock});
    f.unit.state='Advancing';
  }
  for(let tick=0;tick<150;tick++){
    clock.time+=1/60;
    for(const f of [single,double]){
      f.unit.pos.x+=.13;
      f.unit.deck.x+=.13;
    }
    single.update();
    double.update(1/120);
    double.update(1/120);
    a.forEach((foot,i)=>expect(position(foot).distanceTo(position(b[i]))).toBeLessThan(.01));
  }
  single.view.dispose();
  double.view.dispose();
});

test('every casting stays inside the machine envelope at both detail levels',()=>{
  const {game,root,view,unit,update}=fixture(()=>0);
  for(const distance of [0,300]){
    game.gr.camera.position.x=distance;
    for(let i=0;i<8;i++)update();
    root.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      o.geometry.computeBoundingSphere();
      const bounds=o.geometry.boundingSphere!;
      expect(bounds.center.length()+bounds.radius,o.name).toBeLessThan(50);
    });
    const box=new T.Box3().setFromObject(root);
    expect(box.max.distanceTo(unit.pos)).toBeLessThan(90);
    expect(box.min.distanceTo(unit.pos)).toBeLessThan(90);
  }
  view.dispose();
});

test('transport surfaces use world anchors throughout pickup, turns, docking and kneeling',()=>{
  const {view,unit,meshes,update}=fixture();
  const palms=meshes('Palm'),hands=meshes('Forearm'),deck=meshes('Troop deck')[0];
  expect(palms.length).toBe(2);
  unit.state='Deploying ramp';
  for(let i=0;i<=20;i++){
    const u=i/20;
    unit.pos.set(7*u,2*u,12*u);
    unit.yaw=Math.PI*u*1.5;
    unit.kneel=1-u;
    unit.ramp=u;
    localPoint(unit,unit.deck,0,34+8*u,0);
    localPoint(unit,unit.ladder,-12,0,2);
    localPoint(unit,unit.palms[0],-12,1+3*u,-39);
    localPoint(unit,unit.palms[1],17.5,2+40*u,-26+13*u);
    update();
    expect(position(deck).distanceTo(unit.deck)).toBeLessThan(1e-5);
    expect(meshes('Ladder')[0].localToWorld(new T.Vector3(0,-42,0)).distanceTo(unit.ladder)).toBeLessThan(1e-5);
    for(let hand=0;hand<2;hand++){
      expect(position(palms[hand]).distanceTo(unit.palms[hand])).toBeLessThan(1e-5);
      const wrist=palms[hand].localToWorld(new T.Vector3(0,-2.47,5));
      const endpoint=hands[hand].localToWorld(new T.Vector3(0,-17,0));
      expect(wrist.distanceTo(endpoint)).toBeLessThan(1e-5);
    }
  }
  expect(meshes('Gangway')[0].visible).toBe(true);
  view.dispose();
});

test('the docked gangway and wrist leave a level, clear walking surface',()=>{
  const {unit,meshes,update,view}=fixture(()=>0);
  unit.ramp=1;
  localPoint(unit,unit.palms[1],17.5,34,-13);
  update();
  const hand=meshes('Palm')[1];
  const surfaces=[hand,meshes('Gangway')[0],meshes('Troop deck')[0]];
  const ray=new T.Raycaster();
  ray.ray.direction.set(0,-1,0);
  const check=(x:number,z:number)=>{
    ray.ray.origin.copy(hand.localToWorld(new T.Vector3(x,2,z)));
    const top=ray.intersectObjects(surfaces,false)[0];
    expect(top?.distance,`x=${x}, z=${z}`).toBeGreaterThan(1.96);
    expect(top.distance).toBeLessThan(2.08);
  };
  for(const z of [-1.15,0,1.15])for(let x=-12;x<2;x+=.45)check(x,z);
  check(0,4.3);
  view.dispose();
});

test('feet plant independently on a slope, hydraulics stay finite and impact feedback respects reduced motion',()=>{
  const {view,unit,meshes,update,game}=fixture();
  const feet=meshes('Foot');
  expect(feet.length).toBe(4);
  for(const f of feet){
    const p=position(f);
    expect(p.y).toBeCloseTo(game.terrain.heightAt(p.x,p.z));
  }
  const start=feet.map(position);
  unit.state='Advancing';
  for(let frame=0;frame<240;frame++){
    unit.pos.x+=.125;
    unit.deck.x+=.125;
    if(frame===120){game.pc.shake=0;game.settings.data.reducedMotion=true;}
    update();
    if(frame===30){
      const locked=feet.filter((f,i)=>position(f).distanceTo(start[i])<.001).length;
      expect(locked).toBeGreaterThan(0);
      expect(locked).toBeLessThan(4);
    }
  }
  expect(game.audio.colossusStep).toHaveBeenCalled();
  expect(game.effects.spawn).toHaveBeenCalled();
  expect(game.pc.shake).toBe(0);
  const rods=meshes('Hydraulics')[0] as T.InstancedMesh;
  expect(rods.count).toBe(12);
  expect(rods.instanceMatrix.array.every(Number.isFinite)).toBe(true);
  view.dispose();
});

test('a sudden stop or a simulation jump always leaves at least two ground contacts',()=>{
  const {view,unit,meshes,update}=fixture(()=>0);
  const feet=meshes('Foot');
  for(const skip of [6,14,0,-8,0]){
    unit.pos.x+=skip;
    for(let i=0;i<45;i++){
      update();
      expect(feet.filter(f=>Math.abs(position(f).y)<.001).length).toBeGreaterThanOrEqual(2);
    }
  }
  view.dispose();
});

test('independent machine damage, distance detail, fog and reset',()=>{
  const {view,unit,meshes,update,game,root,scene}=fixture(()=>0,true);
  const hull=meshes('Armoured hull')[0],detail=hull.geometry;
  unit.hp.sensor=0;
  unit.state='Requesting repairs';
  update();
  expect(game.audio.colossusVoice).toHaveBeenCalledTimes(1);
  expect(game.effects.sparks).toHaveBeenCalled();
  expect(meshes('Eyes')[0].visible).toBe(false);
  expect(scene.children[1].getObjectByName('Eyes')?.visible).toBe(true);
  unit.hp.sensor=100;
  update();
  expect(meshes('Eyes')[0].visible).toBe(true);
  game.gr.camera.position.x=260;
  for(let i=0;i<8;i++)update();
  expect(hull.geometry.attributes.position.count).toBeLessThan(detail.attributes.position.count);
  expect(meshes('Hydraulics')[0].visible).toBe(false);
  game.gr.camera.position.x=600;
  update();
  expect(root.visible).toBe(false);
  game.gr.camera.position.x=0;
  update();
  expect(root.visible).toBe(true);
  expect(hull.geometry).toBe(detail);
  view.dispose();
  expect(scene.children).toHaveLength(0);
});
