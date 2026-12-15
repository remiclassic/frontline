import { expect, it, onTestFinished } from 'vitest';
import { Group, PerspectiveCamera, Vector3 } from 'three/webgpu';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { smoothstep } from '../src/core/math';
import { Gait } from '../src/sim/Gait';
import { TraversalView } from '../src/player/TraversalView';
import { PlayerController } from '../src/player/PlayerController';
import { ViewModel } from '../src/render/ViewModel';
import { Motion } from '../src/render/viewmodel/Motion';
import { presentation } from '../src/render/viewmodel/Poses';
import { Preview } from '../src/dev/ViewmodelPreview';
import { cleanup, match, world } from './harness';

const dt=1/60, normal={headBob:1,reducedMotion:false};

it('keeps the roll horizon level, follows dive direction and clears camera motion when aiming or resetting',()=>{
  const view=new TraversalView(),g=new Gait();
  g.mode='roll';g.roll=1;g.travelSide=1;
  for(let i=0;i<=30;i++){
    g.rollPhase=i/30;
    view.update(dt,g,0);
    expect(view.quiet).toBe(1);
    expect(view.roll).toBe(0);
    expect(view.dip).toBeLessThan(.04);
    if(i===16)expect(view.dip).toBeGreaterThan(.03);
  }
  g.roll=0;g.mode='combatDive';g.combatDive=1;g.divePhase=.25;
  view.update(.25,g,0);
  expect(view.fov).toBeGreaterThan(3);
  expect(view.roll).toBeLessThan(-.015);
  g.travelSide=-1;g.divePhase=.56;
  view.update(.2,g,0);
  expect(view.roll).toBeGreaterThan(.015);
  expect(view.dip).toBeGreaterThan(.035);
  view.update(dt,g,1);
  expect(Math.abs(view.roll)+view.dip+view.fov).toBe(0);
  view.reset();
  view.update(dt,new Gait(),0);
  expect(view).toEqual(new TraversalView());
});

it('mirrors the roll and softens abrupt chains without persisting across a perspective change',()=>{
  const g=new Gait(),motion=new Motion(),mount=new Group();
  const step=(prefs=normal)=>{
    mount.position.set(0,0,0);
    mount.rotation.set(0,0,0);
    motion.travel(dt,mount,g,prefs,1);
  };
  g.roll=1;g.rollPhase=.5;
  for(const side of [-1,1]){
    g.travelSide=side;
    for(let i=0;i<12;i++)step();
    expect(mount.rotation.z*side).toBeLessThan(-.1);
    expect(motion.support.fold).toBeGreaterThan(.75);
  }
  g.roll=0;g.slide=1;
  step();
  expect(mount.position.y).toBeLessThan(-.03);
  for(let i=0;i<20;i++)step();
  const lean=mount.rotation.z;
  g.slide=0;g.chainJump=1;
  step();
  expect(mount.rotation.z).toBeGreaterThan(0);
  expect(mount.rotation.z).toBeLessThan(lean);
  for(let i=0;i<12;i++)step();
  expect(mount.rotation.z).toBeLessThan(-.07);
  step({...normal,reducedMotion:true});
  expect(mount.quaternion.w).toBe(1);
  expect(mount.position.lengthSq()).toBe(0);
  expect(motion.support.fold).toBe(0);
  motion.hidden(dt);
  g.chainJump=0;
  step();
  expect(mount.position.lengthSq()).toBe(0);
});

it('keeps both grips attached and sleeves continuous through takeoff, landing into a roll and diving to prone',()=>{
  const demo=new Preview(), {model:vm,player:p,pc,match}=demo, g=p.gait;
  onTestFinished(()=>vm.dispose());
  let gap=0,maxWristStep=0,maxArmStep=0;
  const point=new Vector3();
  for(const item of ['medkit','rifle','lmg']){
    Object.assign(g,new Gait());
    demo.select('fox',item,'idle');
    const pose=presentation(item);
    const last=vm.arms.map(a=>({wrist:a.wrist.clone(),q:a.forearm.quaternion.clone()}));
    for(let i=0;i<168;i++){
      const flight=(i-25)*dt;
      g.slide=smoothstep(0,6,i)*(1-smoothstep(24,29,i));
      g.chainJump=smoothstep(24,30,i)*(1-smoothstep(42,55,i));
      p.airborne=i>=25&&i<64||i>=104&&i<126;
      g.vy=i<64?5.5-17*flight:3-17*(i-104)*dt;
      g.rollPhase=Math.min(1,Math.max(0,(i-64)/31));
      g.roll=smoothstep(64,69,i)*(1-smoothstep(88,95,i));
      g.combatDive=smoothstep(104,110,i)*(1-smoothstep(136,144,i));
      g.divePhase=Math.min(1,Math.max(0,(i-104)/40));
      g.travelSide=i<64?0:i<104?-1:0;
      g.travelForward=i<64||i>=104?1:0;
      g.mode=g.roll?'roll':g.combatDive?'combatDive':g.slide?'slide':p.airborne?'air':'idle';
      p.crouch=!!(g.roll||g.slide);
      p.prone=i>=126;
      pc.onGround=!p.airborne;
      pc.landDip=i===64||i===126?.13:pc.landDip*Math.exp(-16*dt);
      match.time+=dt;
      vm.update(dt,pc,match);
      vm.root.updateMatrixWorld(true);
      vm.arms.forEach((arm,j)=>{
        const socket=arm.side===1?pose.right:pose.left!;
        gap=Math.max(gap,point.set(...socket.at).applyMatrix4(vm.mount.matrix).distanceTo(arm.hand.position),
          point.copy(arm.pose.wrist).applyMatrix4(arm.hand.matrixWorld).distanceTo(arm.forearm.position));
        maxWristStep=Math.max(maxWristStep,last[j].wrist.distanceTo(arm.wrist));
        maxArmStep=Math.max(maxArmStep,last[j].q.angleTo(arm.forearm.quaternion));
        last[j].wrist.copy(arm.wrist);
        last[j].q.copy(arm.forearm.quaternion);
      });
    }
  }
  expect(gap).toBeLessThan(1e-6);
  expect(maxWristStep).toBeLessThan(.05);
  expect(maxArmStep).toBeLessThan(.3);
});

it('keeps the first-person camera and wrists continuous in a live slide jump, drop roll and sideways dive',()=>{
  const field=world('valley'), m=match(field,{teamSize:4,vehicles:false}), p=m.player;
  const floor=m.col.addBox(0,0,40,40,0,81.9,82), ledge=m.col.addBox(0,5,10,10,0,82,84);
  const keys=new Set(['KeyW','ShiftLeft']), hits=new Set<string>();
  const input={active:true,buttons:[],btnPressed:[],mouseDX:0,mouseDY:0,moveX:0,moveY:0,
    hit:(k:string)=>hits.has(k),down:(k:string)=>keys.has(k)};
  const settings=new Settings();
  settings.data.thirdPerson=false;
  const camera=new PerspectiveCamera(settings.data.fov,16/9,.03,800);
  const pc=new PlayerController(m,input as unknown as Input,settings,camera);
  const vm=new ViewModel(camera,0,null,settings);
  onTestFinished(()=>{vm.dispose();m.col.remove(floor);m.col.remove(ledge);cleanup(field,m);});
  vm.bind(m);
  m.spawn(p,'hq');
  p.pos.set(0,84,2);
  pc.yaw=pc.switchT=0;
  const seen=new Set<string>(), last=vm.arms.map(()=>new Vector3());
  let maxRoll=0,maxFovStep=0,maxWristStep=0,maxEyeStep=0,clearance=Infinity;
  let lastEye=0;
  function step(count:number,key?:string){
    if(key)hits.add(key);
    for(let i=0;i<count;i++){
      const fov=camera.fov;
      m.time+=dt;
      pc.update(dt);
      vm.update(dt,pc,m);
      hits.clear();
      const eye=camera.position.y-p.pos.y;
      if(lastEye){
        maxEyeStep=Math.max(maxEyeStep,Math.abs(eye-lastEye));
        maxFovStep=Math.max(maxFovStep,Math.abs(camera.fov-fov));
        maxRoll=Math.max(maxRoll,Math.abs(camera.rotation.z));
        clearance=Math.min(clearance,eye-camera.near);
        vm.arms.forEach((a,j)=>{maxWristStep=Math.max(maxWristStep,last[j].distanceTo(a.wrist));});
      }
      lastEye=eye;
      vm.arms.forEach((a,j)=>last[j].copy(a.wrist));
      seen.add(p.gait.mode);
      if(p.gait.chainJump>.5)seen.add('launch');
    }
  }
  step(23);
  step(12,'KeyC');
  step(1,'Space');
  for(let i=0;i<70&&p.pos.y>83;i++)step(1);
  step(64,'KeyC');
  keys.delete('KeyW');keys.add('KeyD');
  step(48,'KeyH');
  for(const mode of ['sprint','slide','launch','roll','combatDive','crawl'])expect(seen.has(mode),mode).toBe(true);
  expect(p.prone&&vm.root.visible).toBe(true);
  expect(maxRoll).toBeLessThan(.032);
  expect(maxFovStep).toBeLessThan(.8);
  expect(maxEyeStep).toBeLessThan(.21);
  expect(clearance).toBeGreaterThan(.23);
  expect(maxWristStep).toBeLessThan(.055);
});
