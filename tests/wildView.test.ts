import { expect, test } from 'vitest';
import * as T from 'three/webgpu';
import { GOODS, GOODS_IDS } from '../src/core/FrontierGoods';
import type { Game } from '../src/Game';
import { WildView } from '../src/render/WildView';
import type { Match } from '../src/sim/Match';
import { WildBeast, wildMoves } from '../src/sim/WildBeast';
import type { FrontierExit, FrontierSite } from '../src/sim/FrontierField';

function fixture(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(77,1.77,.07,1000);
  camera.position.set(0,2,6);
  const terrain={heightAt:(x:number,z:number)=>x*.047+z*.031};
  const exits:FrontierExit[]=(['hq','lift','airship','convoy'] as const).map((kind,id)=>({
    id,kind,pos:new T.Vector3(),team:id%2,active:true,contested:false,radius:10,progress:0,
  }));
  const sites:FrontierSite[]=GOODS_IDS.map((good,id)=>({
    id,good,pos:new T.Vector3(id,0,0),color:GOODS[good].color,
    kind:good==='timber'?'drop':good==='supplies'?'salvage':good==='relic'?'ruin':
      good==='resin'?'nest':good==='heart'?'beast':'deposit',
    count:3,yield:3,refresh:Infinity,until:Infinity,
  }));
  const beasts:WildBeast[]=[];
  const frontier={wild:{beasts},sites,exits,evac:false,boarding:0,atExit:()=>exits[0],
    gathering:null as FrontierSite|null,gather:0};
  const match={player:{team:0,pos:new T.Vector3()},frontier,time:0,over:false};
  const game={gr:{scene,camera},terrain};
  const view=new WildView(game as unknown as Game,match as unknown as Match);
  function tick(dt=.016){view.update(dt);if(!match.over)match.time+=dt;}
  function mesh(name:string){return scene.getObjectByName(name) as T.InstancedMesh;}
  return {scene,camera,view,tick,match,frontier,beasts,terrain,mesh};
}

test('close swarms use six planted legs, distant proxies, and recycled actors wake upright',()=>{
  const {beasts,mesh,view,tick,scene}=fixture();
  const bug=new WildBeast('razorbug').reset(1,0,0,0,0);
  beasts.push(bug,new WildBeast('ironclaw').reset(2,-1,0,-3,1));
  for(let i=0;i<498;i++)beasts.push(new WildBeast('razorbug').reset(3+i,0,0,i<95?-7:-108,0));
  tick();
  expect(mesh('Razorbug').count).toBe(96);
  expect(mesh('Razorbug tibia').count).toBe(96*6);
  expect(mesh('Razorbug distant').count).toBe(403);
  expect(mesh('Ironclaw femur').count).toBe(6);
  expect(mesh('Razorbug').instanceMatrix.array.every(Number.isFinite)).toBe(true);
  bug.state='fallen';
  tick(.7);
  expect(mesh('Razorbug eyes').count).toBe(95);
  bug.reset(509,1,0,-1,1);
  tick();
  expect(mesh('Razorbug eyes').count).toBe(96);
  view.dispose();
  expect(scene.children).toHaveLength(0);
});

test('warning bands follow the exact charge boundary and disappear on recovery',()=>{
  const {beasts,mesh,view,tick,terrain}=fixture();
  const guard=new WildBeast('ironclaw').reset(1,0,0,0,0);
  guard.state='windup';
  guard.attack='charge';
  beasts.push(guard);
  tick();
  const warning=mesh('Swarm warnings');
  expect(warning.visible).toBe(true);
  const position=warning.geometry.getAttribute('position');
  const {radius,length}=wildMoves.ironclaw.charge;
  let end=0;
  for(let i=0;i<66;i+=2){
    const x=position.getX(i),z=position.getZ(i);
    expect(position.getY(i)).toBeCloseTo(terrain.heightAt(x,z)+.089);
    expect(Math.hypot(x,z-Math.min(0,Math.max(-length,z)))).toBeCloseTo(radius);
    end=Math.min(end,z);
  }
  expect(end).toBeCloseTo(-length-radius);
  guard.state='recover';
  tick();
  expect(warning.visible).toBe(false);
  view.dispose();
});

test('harvest lights and extraction pads track live state and release rigs after despawn',()=>{
  const {scene,beasts,frontier,tick,view,mesh}=fixture();
  for(const id of ['thornback','stonemaw','frostfang','nightstalker','worldbreaker','spitter'] as const){
    beasts.push(new WildBeast(id).reset(beasts.length+1,1,0,-3,.1));
  }
  tick();
  expect(mesh('Cache drop').count).toBe(1);
  expect(mesh('stonemaw')).toBeDefined();
  expect(mesh('spitter')).toBeDefined();
  for(const id of ['worldbreaker','nightstalker']){
    const rig=mesh(id);
    expect(rig.scale.y).toBe(beasts.find(b=>b.id===id)!.rigScale);
    rig.updateMatrixWorld(true);
    rig.traverse(o=>{
      if(o.name!=='Foot')return;
      const world=o.getWorldPosition(new T.Vector3());
      expect(world.y).toBeCloseTo(.047*world.x+.031*world.z);
    });
  }
  const count=mesh('Resource lights').count;
  frontier.gathering=frontier.sites[1];
  frontier.gather=.6;
  frontier.evac=true;
  frontier.exits[1].progress=.6;
  tick();
  expect(mesh('Resource lights').count).toBeGreaterThan(count);
  expect(mesh('Sky lift').position.y).toBeGreaterThan(4);
  expect(mesh('Extraction lift 1').visible).toBe(true);
  beasts.length=0;
  frontier.sites.shift();
  frontier.gathering=null;
  frontier.exits[1].active=false;
  tick();
  expect(mesh('Cache drop').visible).toBe(false);
  expect(mesh('Extraction lift 1').visible).toBe(false);
  expect(mesh('stonemaw')).toBeUndefined();
  expect(mesh('Hunt signals')).toBeUndefined();
  view.dispose();
  expect(scene.children).toHaveLength(0);
});

test('flight, tidal wake, hive armour and underground tells follow the actor state',()=>{
  const {beasts,scene,mesh,tick,view}=fixture();
  const bird=new WildBeast('stormwing').reset(1,0,0,-11,0);
  const queen=new WildBeast('broodmother').reset(2,0,0,-11,0);
  const water=new WildBeast('tidebreaker').reset(3,0,0,-11,0);
  const worm=new WildBeast('burrower').reset(4,0,-1.45,0,0);
  beasts.push(bird,queen,water,worm);
  bird.attack='pounce';
  water.attack='frost';
  queen.attack='quake';
  queen.armor[1]=0;
  for(const b of beasts){b.state='windup';b.progress=.27;}
  tick();
  expect(mesh('Broodmother plate 1').count).toBe(0);
  expect(mesh('Broodmother plate 2').count).toBe(1);
  expect(mesh('Burrower').count).toBe(0);
  expect(mesh('Mound').count).toBe(16);
  const wing=mesh('Flight primaries').rotation.z;
  const tail=mesh('Wave tail').rotation.y;
  worm.pos.y=0;
  for(const b of beasts){b.state='attack';b.progress=.57;}
  tick(.25);
  expect(mesh('Flight primaries').rotation.z).not.toBe(wing);
  expect(mesh('Wave tail').rotation.y).not.toBe(tail);
  expect(mesh('Burrower').count).toBe(1);
  scene.updateMatrixWorld(true);
  scene.traverse(o=>expect(o.matrixWorld.elements.every(Number.isFinite)).toBe(true));
  view.dispose();
  expect(scene.children).toHaveLength(0);
});

test('final flights approach once, hoist cargo with boarding, and depart after time stops',()=>{
  const {scene,camera,tick,match,frontier,view,mesh}=fixture();
  tick();
  const hq=mesh('Extraction hq 0'),convoy=mesh('Extraction convoy 1');
  const lift=hq.getObjectByName('Rescue flight')!,escort=convoy.getObjectByName('Rescue flight')!;
  const cargo=hq.getObjectByName('Cargo sling')!,beam=hq.getObjectByName('Landing light') as T.Mesh;
  expect(lift.visible||escort.visible||beam.visible).toBe(false);
  frontier.evac=true;
  frontier.boarding=.05;
  frontier.exits[0].progress=.99; // An ally is almost done unloading.
  tick(.34);
  expect(lift.visible&&escort.visible&&beam.visible&&cargo.visible).toBe(true);
  expect(lift.position.z).toBeLessThan(-25);
  camera.rotation.y=Math.PI;
  tick(5);
  expect(lift.position.z).toBeLessThan(-6);
  expect(lift.position.y).toBeLessThan(7);
  expect(cargo.position.y).toBeGreaterThan(3);
  const slack=lift.position.y-cargo.position.y;
  expect(slack).toBeGreaterThan(2.8);
  frontier.boarding=1;
  tick();
  expect(lift.position.y-cargo.position.y).toBeLessThan(slack);
  match.over=true;
  const time=match.time;
  tick(1.3);
  expect(match.time).toBe(time);
  expect(lift.position.y).toBeGreaterThan(13);
  expect(escort.position.y).toBeGreaterThan(13);
  expect(cargo.position.x).toBe(lift.position.x);
  let disposed=false;
  (beam.material as T.Material).addEventListener('dispose',()=>disposed=true);
  view.dispose();
  expect(disposed).toBe(true);
  expect(scene.children).toHaveLength(0);
});

test('Wild Hunt renders the synchronized arena pack without expedition objects',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(77,1.77,.07,1000);
  camera.position.set(0,2,6);
  const beasts=[new WildBeast('razorbug').reset(1,0,0,0,0)];
  const game={gr:{scene,camera},terrain:{heightAt:()=>0}};
  const match={arenaWild:{beasts},time:0,over:false};
  const view=new WildView(game as unknown as Game,match as unknown as Match);
  try{
    view.update(.016);
    const bug=scene.getObjectByName('Razorbug') as T.InstancedMesh;
    expect(bug.count).toBe(1);
    beasts.length=0;
    view.update(.016);
    expect(bug.count).toBe(0);
  }finally{view.dispose();}
  expect(scene.getObjectByName('Wild Hunt')).toBeUndefined();
});
