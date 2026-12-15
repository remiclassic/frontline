import * as T from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import type { Game } from '../src/Game';
import type { Match } from '../src/sim/Match';
import type { ReachFlight } from '../src/sim/ReachFlight';
import { ReachBolt, ReachFlier } from '../src/sim/ReachRaid';
import type { ReachLine, ReachShot, ReachStation, ReachTarget } from '../src/sim/ReachTurrets';
import { ReachRaidView } from '../src/render/ReachRaidView';

const V=T.Vector3;
function fixture(){
  const camera=new T.PerspectiveCamera(70,16/9,.05,500),scene=new T.Scene();
  const spawn=vi.fn(),settings={data:{reducedMotion:false}};
  const game={gr:{scene,camera},effects:{spawn},settings};
  const turrets={
    flight:{active:false,phase:'parked',pos:new V(0,6,0),aimYaw:0,aimPitch:0,pitch:0,yaw:0,roll:0,
      progress:0,speed:0,boosting:false} as Pick<ReachFlight,'phase'|'pos'|'aimYaw'|'aimPitch'|
      'pitch'|'yaw'|'roll'|'progress'|'speed'|'boosting'>&{active:boolean},
    stations:[] as ReachStation[],station:undefined as ReachStation|undefined,
    boarding:false,heat:0,overheated:false,lastShot:-Infinity,
    targets:[] as ReachTarget[],lines:[] as ReachLine[],shots:[] as ReachShot[],
    raid:{craft:[] as ReachFlier[],bolts:[] as ReachBolt[]}
  };
  const m={colossus:{assault:{turrets},units:[{deck:new V()}]},player:{cls:'leader'},time:4};
  const view=new ReachRaidView(game as unknown as Game,m as unknown as Match);
  const mesh=(name:string)=>view.root.getObjectByName(name) as T.InstancedMesh;
  const transform=(name:string,index=0)=>{
    const matrix=new T.Matrix4();
    expect(mesh(name).count).toBeGreaterThan(index);
    mesh(name).getMatrixAt(index,matrix);
    return matrix;
  };
  return {camera,scene,turrets,view,spawn,settings,m,mesh,transform};
}

test('the seat clears the camera and the paired projectors share its full pitch and yaw',()=>{
  const {turrets,view,camera,mesh,transform}=fixture();
  try{
    const seat={pos:new V(13,5,12),yaw:1.8,pitch:-1.39,deck:true};
    turrets.stations.push(seat);turrets.station=seat;
    camera.position.copy(seat.pos);camera.position.y+=2.15;
    camera.rotation.set(seat.pitch,seat.yaw,0,'YXZ');
    const from=new V(.78,-.45,-2.25).applyQuaternion(camera.quaternion).add(camera.position);
    const to=new V(0,0,-70).applyQuaternion(camera.quaternion).add(camera.position);
    turrets.shots.push({from,to,hit:true,age:0});
    view.update(.016);
    expect(mesh('Turret seats').count).toBe(0);
    expect(new V(.78,-.45,-2.25).applyMatrix4(transform('Turret yokes')).distanceTo(from)).toBeLessThan(.0001);
    expect(new V().applyMatrix4(transform('Ward traces')).distanceTo(from)).toBeLessThan(.0001);
    expect(new V(0,1,0).applyMatrix4(transform('Ward traces')).distanceTo(to)).toBeLessThan(.0001);
    turrets.station=undefined;turrets.shots.length=0;
    camera.position.set(13,6,21);camera.lookAt(seat.pos);
    view.update(.016);
    expect(mesh('Turret seats').count).toBe(1);
    expect(mesh('Ward traces').visible).toBe(false);
  }finally{view.dispose();}
});

test('launch clears the seat, shows the chosen pilot, then returns to a clean cockpit',()=>{
  const {view,turrets,mesh,camera,m}=fixture(),f=turrets.flight;
  const seat={pos:new V(),yaw:0,pitch:0,deck:false};
  turrets.stations.push(seat);turrets.station=seat;
  const pilot=mesh('Kite pilot'),stock=pilot.geometry,borrowed=vi.fn();
  const airframe=mesh('Blue and gold airframe'),released=vi.fn();
  stock.addEventListener('dispose',borrowed);
  airframe.geometry.addEventListener('dispose',released);
  try{
    camera.position.set(0,2.15,0);
    f.active=true;f.phase='launch';
    view.update(.016);
    expect(mesh('Turret yokes').visible).toBe(false);
    expect(mesh('Player flight').visible).toBe(false);
    camera.position.set(0,10.3,14);
    f.progress=.12;
    view.update(.016);
    expect(mesh('Captured Kite').scale.x).toBeCloseTo(.36);
    expect(mesh('Turret seats').visible).toBe(false);
    f.phase='flying';f.progress=1;
    f.pos.y=8;camera.position.y=12.3;
    m.player.cls='medic';
    view.update(.016);
    expect(mesh('Captured Kite').scale.x).toBeCloseTo(.72);
    expect(mesh('Wing rotors').count).toBe(2);
    expect(pilot.geometry).not.toBe(stock);
    expect(mesh('Turret seats').count).toBe(1);
    camera.position.set(0,2.15,0);
    f.phase='parked';f.active=false;
    view.update(.016);
    expect(mesh('Wing rotors').visible).toBe(false);
    expect(mesh('Player flight').visible).toBe(false);
    expect(mesh('Turret seats').visible).toBe(false);
    expect(mesh('Turret yokes').count).toBe(1);
  }finally{
    view.dispose();
    stock.removeEventListener('dispose',borrowed);
  }
  expect(borrowed).not.toHaveBeenCalled();
  expect(released).toHaveBeenCalledTimes(1);
});

test('banking and boost animate the ailerons, jets and world-space wake within fixed buffers',()=>{
  const {view,turrets,mesh,camera,m,settings,transform}=fixture(),f=turrets.flight;
  try{
    f.active=true;f.phase='flying';f.speed=46;
    const wake=mesh('Kite slipstream'),buffer=wake.geometry.attributes.position;
    const step=()=>{
      f.pos.x+=.14;f.pos.z-=.8;m.time+=1/60;
      camera.position.copy(f.pos);camera.position.y+=4.3;camera.position.z+=14;
      view.update(1/60);
    };
    step();
    const idle=transform('Kite thrusters').elements[10],level=transform('Kite ailerons');
    f.boosting=true;f.speed=78;f.roll=-.48;
    for(let i=0;i<92;i++)step();
    expect(transform('Kite thrusters').elements[10]).toBeGreaterThan(idle);
    expect(transform('Kite ailerons').equals(level)).toBe(false);
    expect(wake.visible).toBe(true);
    expect(wake.geometry.attributes.position).toBe(buffer);
    expect(wake.geometry.drawRange.count).toBeLessThanOrEqual(wake.geometry.index!.count);
    expect(buffer.array.every(Number.isFinite)).toBe(true);
    const origin=new V(-4.68,.36,2.29).applyMatrix4(mesh('Captured Kite').matrix);
    expect(new V().fromBufferAttribute(buffer,2).distanceTo(origin)).toBeLessThan(.001);
    settings.data.reducedMotion=true;step();
    expect(wake.visible).toBe(false);
    settings.data.reducedMotion=false;step();
    expect(wake.visible).toBe(false);
  }finally{view.dispose();}
});

test('a full orbit joins the ankles with one luminous strand and no repeated end flares',()=>{
  const {view,turrets,mesh,transform}=fixture();
  try{
    let from=new V(0,0,-55);
    for(let i=1;i<=16;i++){
      const to=new V(18*Math.sin(Math.PI*i/16),0,-75+20*Math.cos(Math.PI*i/16));
      turrets.lines.push({kind:'trip',from,to,tension:1,progress:1,wrap:true});
      from=to;
    }
    view.update(.016);
    expect(mesh('Winch cables').count).toBe(16);
    expect(mesh('Cable heads').count).toBe(0);
    expect(mesh('Raid flares').count).toBe(0);
    turrets.lines.forEach((l,i)=>{
      const matrix=transform('Winch cables',i);
      const start=new V().applyMatrix4(matrix),end=new V(0,1,0).applyMatrix4(matrix);
      expect(start.distanceTo(l.to)).toBeGreaterThan(l.from.distanceTo(l.to));
      expect(end.distanceTo(l.from)).toBeGreaterThan(l.from.distanceTo(l.to));
    });
  }finally{view.dispose();}
});

test('the lift spans the moving deck and elevated seat, then retracts without entering the sight',()=>{
  const {turrets,view,camera,mesh,transform,m}=fixture();
  try{
    const seat={pos:new V(0,53.5,-8),deck:true,yaw:-.8,pitch:-1.1};
    const deck=m.colossus.units[0].deck;
    deck.y=50;
    camera.position.set(0,52,0);
    turrets.stations.push(seat);
    for(const lift of [3.5,2,.68]){
      deck.y+=.13;
      seat.pos.y=deck.y+lift;
      view.update(.016);
      const a=transform('Deck lifts');
      expect(new V().applyMatrix4(a).y).toBeCloseTo(deck.y,4);
      expect(new V(0,1,0).applyMatrix4(a).distanceTo(seat.pos)).toBeLessThan(.0001);
    }
    turrets.station=seat;
    view.update(.016);
    expect(mesh('Deck lifts').visible).toBe(false);
    turrets.station=undefined;
    seat.pos.y=deck.y;
    view.update(.016);
    expect(mesh('Deck lifts').visible).toBe(false);
  }finally{view.dispose();}
});

test('the illuminated cable unwinds to the actual latch, flexes with tension and tracks moving endpoints',()=>{
  const {view,turrets,mesh,transform}=fixture();
  try{
    const line:ReachLine={from:new V(0,-.52,-1.6),to:new V(6,-.52,-74),kind:'free',progress:0,tension:0};
    turrets.lines.push(line);
    turrets.targets.push({kind:'free',pos:line.to,label:'Free wrist',side:0});
    view.update(.016);
    expect(mesh('Winch cables').count).toBe(0);
    expect(mesh('Winch sockets').visible).toBe(true);
    for(const progress of [.34,.8,1]){
      line.progress=progress;
      line.to.x+=.3;
      view.update(.016);
      const n=mesh('Winch cables').count;
      expect(n).toBeLessThanOrEqual(14);
      expect(new V().applyMatrix4(transform('Winch cables')).distanceTo(line.from)).toBeLessThan(.0001);
      const end=new V(0,1,0).applyMatrix4(transform('Winch cables',n-1));
      expect(end.distanceTo(line.from.clone().lerp(line.to,progress))).toBeLessThan(.0001);
    }
    const midpoint=()=>new V().applyMatrix4(transform('Winch cables',7)).y;
    const loose=midpoint();
    line.tension=1;
    view.update(.016);
    expect(midpoint()-loose).toBeGreaterThan(2);
    expect(mesh('Winch cables').material).not.toBe(mesh('Winch sockets').material);
  }finally{view.dispose();}
});

test('banked lift engines, casting rings and bolts match the flight pose, with bounded fall effects',()=>{
  const {turrets,view,mesh,transform,settings,spawn,m}=fixture();
  try{
    const f=new ReachFlier(2,'roc',1,-1,1,new V());
    f.pos.set(0,5,-70);f.age=4;f.pitch=.25;f.yaw=1.32;f.roll=-.51;f.charge=.72;
    turrets.raid.craft.push(f);
    const bolt=new ReachBolt(f);
    bolt.velocity.set(-15,-7,2);
    turrets.raid.bolts.push(bolt);
    view.update(.016);
    expect(mesh('Rocs').count).toBe(1);
    expect(mesh('Wing rotors').count).toBe(2);
    expect(new V().applyMatrix4(transform('Casting rings')).distanceTo(bolt.start)).toBeLessThan(.0001);
    const heading=new V(0,0,-1).transformDirection(transform('Siege comets'));
    expect(heading.distanceTo(bolt.velocity.clone().normalize())).toBeLessThan(.0001);
    const first=transform('Wing rotors');
    f.age+=.1;
    view.update(.016);
    expect(transform('Wing rotors').equals(first)).toBe(false);
    turrets.raid.bolts.length=0;
    f.downAt=m.time;f.falling=true;f.charge=f.hp=0;
    view.update(.016);view.update(0);view.update(.016);
    expect(mesh('Casting rings').visible).toBe(false);
    expect(mesh('Siege comets').visible).toBe(false);
    expect(spawn).toHaveBeenCalledTimes(2);
    settings.data.reducedMotion=true;m.time+=.5;f.age+=.5;
    view.update(.016);
    const stopped=transform('Wing rotors');
    f.age+=.12;view.update(.016);
    expect(transform('Wing rotors').equals(stopped)).toBe(true);
    expect(spawn).toHaveBeenCalledTimes(2);
  }finally{view.dispose();}
});

test('the full formation reuses one batch per part, culls offscreen and releases all geometry on exit',()=>{
  const {turrets,view,camera,mesh,scene}=fixture();
  for(let i=0;i<5;i++){
    const f=new ReachFlier(i,i%2?'roc':'kite',i,1,0,new V());
    f.pos.set(i*4,10,-45);f.age=2;f.charge=.1;
    turrets.raid.craft.push(f);
  }
  const children=[...view.root.children];
  const batches=children.filter(o=>o instanceof T.InstancedMesh);
  const disposed=vi.fn();
  for(const batch of batches)batch.geometry.addEventListener('dispose',disposed);
  try{
    for(let i=0;i<5;i++)view.update(.016);
    expect(mesh('Kites').count).toBe(3);
    expect(mesh('Rocs').count).toBe(2);
    expect(mesh('Wing rotors').count).toBe(10);
    expect(batches.filter(batch=>batch.visible).length).toBeLessThanOrEqual(6);
    expect(view.root.children.every((child,i)=>child===children[i])).toBe(true);
    camera.rotation.y=Math.PI;
    view.update(.016);
    expect(batches.every(batch=>!batch.visible&&batch.count===0)).toBe(true);
  }finally{view.dispose();}
  expect(disposed).toHaveBeenCalledTimes(batches.length);
  expect(scene.children).toHaveLength(0);
});
