import { expect, it } from 'vitest';
import { DEFAULT_BATTLE } from '../src/config';
import { applyDamage, captureDamage, intact } from '../src/core/Aftermath';
import { Match } from '../src/sim/Match';
import type { VehicleType } from '../src/sim/Vehicle';
import { ColliderWorld, MAT_STONE, MAT_WOOD } from '../src/world/Colliders';
import { DynamicWorld, type Shell } from '../src/world/Dynamic';
import { setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { NavGrid } from '../src/world/NavGrid';
import { Terrain } from '../src/world/Terrain';
import { cleanup, match, seed, world } from './harness';

// A flat driving lane, with a real driver, drivetrain and collision grid.
function lane(type:VehicleType='truck',destruction=true) {
  seed(41);
  setActiveMap(MAPS.valley);
  const terrain=new Terrain(), col=new ColliderWorld(), dyn=new DynamicWorld(), nav=new NavGrid();
  terrain.heightAt=()=>4;
  const start=()=>new Match(terrain,col,nav,{playerTeam:0,playerClass:'rifleman',training:true,
    battle:{...DEFAULT_BATTLE,map:'valley',destruction,hazards:true}},[{type,x:0,z:5,yaw:0,team:0}],dyn);
  const m=start(), v=m.vehicles[0];
  m.spawn(m.player,'hq');
  expect(m.enterVehicle(m.player,v)).toBe(true);
  const drive=(speed:number, frames:number, dt=.05)=>{
    v.speed=speed;
    v.throttle=Math.sign(speed);
    for (let i=0;i<frames;i++) m.update(dt);
  };
  return {m,v,col,dyn,nav,terrain,start,drive};
}

it('a truck drives through a real field bale at speed and leaves no invisible obstruction',()=>{
  seed(8);
  const w=world('valley'), m=match(w,{}, {training:true});
  const bales=m.dyn.breakables.filter(b=>b.kind==='hay');
  expect(bales.length).toBeGreaterThan(3*w.def.fields.length); // farm and field placements
  const b=bales.find(b=>w.def.fields.some(([x0,x1,z0,z1])=>b.x>x0 && b.x<x1 && b.z>z0 && b.z<z1)
    && w.col.all.every(c=>c===b.col || Math.abs(c.x-b.x)>10+c.r || Math.abs(c.z-b.z)>10+c.r))!;
  expect(b).toBeDefined();
  const v=m.vehicles.find(v=>v.type==='truck')!;
  m.spawn(m.player,'hq');
  m.enterVehicle(m.player,v);
  v.yaw=0;
  v.pos.set(b.x,w.terrain.heightAt(b.x,b.z+5),b.z+5);
  v.speed=12;
  let hits=0;
  m.ev.on('propBreak',q=>{if(q===b) hits++;});
  for (let i=0;i<14;i++) { v.throttle=1; m.update(.05); }
  expect(hits).toBe(1);
  expect(b.col).toBeNull();
  expect(v.pos.z).toBeLessThan(b.z-3);
  expect(v.speed).toBeGreaterThan(12);
  expect(w.col.resolveCircle({x:b.x,z:b.z},.4,b.y,1.7)).toBe(false);
  cleanup(w,m);
});

it('a gentle nudge rolls a bale, moves its cover, then sleeps and resets at its authored site',()=>{
  const {m,v,dyn,col,start,drive}=lane();
  const b=dyn.addBreakable(col,'hay',0,4,0,0,1.35,0xc9b25c);
  const count=col.count;
  let bumps=0, moves=0;
  m.ev.on('propBump',()=>bumps++);
  m.ev.on('propMove',()=>moves++);
  v.pos.z=4;
  drive(2.5,1);
  expect(v.speed).toBeGreaterThan(2);
  v.speed=v.throttle=0;
  for (let i=0;i<70;i++) m.update(.05);
  expect(bumps).toBe(1);
  expect(b.alive).toBe(true);
  expect(b.z).toBeLessThan(-1.2);
  expect(b.motion?.spin).toBeCloseTo(b.z/.7);
  expect(b.col?.z).toBe(b.z);
  expect(col.resolveCircle({x:0,z:0},.35,4,1.7)).toBe(false);
  expect(col.resolveCircle({x:b.x,z:b.z},.35,4,1.7)).toBe(true);
  const stopped=moves;
  m.update(.05);
  expect(moves).toBe(stopped);
  expect(m.nav.pending).toBe(0);
  expect(col.count).toBe(count);
  start();
  expect(b).toMatchObject({alive:true,z:0,yaw:0});
  expect(b.motion).toBeUndefined();
  expect(col.count).toBe(count);
});

it('reversing tips a barrel, which travels across grid cells and stops against a wall',()=>{
  const {m,v,dyn,col,nav,terrain,start,drive}=lane();
  const b=dyn.addBreakable(col,'barrel',0,4,7,0,0,0x9c3d2e);
  col.addBox(0,11,5,.2,0,4,8);
  v.pos.z=3.35;
  drive(-6,1);
  expect(b.motion?.vz).toBeGreaterThan(0);
  v.speed=v.throttle=0;
  for (let i=0;i<70;i++) m.update(.05);
  expect(b.alive).toBe(true);
  expect(b.motion?.tip).toBeCloseTo(Math.PI/2);
  expect(b.z).toBeGreaterThan(8.8);
  expect(b.z+b.col!.r).toBeLessThanOrEqual(10.8+1e-5);
  expect(b.col!.y1).toBeCloseTo(4.8);
  expect(col.near(0,7,.1,[])).not.toContain(b.col);
  expect(col.near(0,b.z,.1,[])).toContain(b.col);
  m.breakProp(b);
  const damage=captureDamage(m,intact());
  start();
  expect(b.z).toBe(7);
  expect(b.alive).toBe(true);
  applyDamage(damage,dyn,col,nav,terrain);
  expect(b.alive).toBe(false);
});

it('mass, approach angle, height and damage settings govern contact with timber',()=>{
  for (const [type,speed,breaks] of [['atv',8,false],['truck',2,false],['truck',8,true],['tank',4,true]] as const) {
    const {m,v,dyn,col,drive}=lane(type);
    const crate=dyn.section(col,'crate',0,4,0,.2,1,1,1,0x785541);
    const above=dyn.addBreakable(col,'fence',0,9,0,0,3,0);
    const parallel=dyn.addBreakable(col,'fence',v.spec.hx+.5,4,1,Math.PI/2,5,0);
    v.pos.z=v.spec.hz*.55+v.spec.hx+.8;
    drive(speed,1);
    expect(crate.stage===3).toBe(breaks);
    expect(parallel.alive && above.alive).toBe(true);
    expect(m.smokes).toHaveLength(0);
  }
  const {v,dyn,col,drive}=lane('truck',false);
  const b=dyn.addBreakable(col,'hay',0,4,0,0,1.35,0);
  drive(14,15);
  expect(b.motion).toBeUndefined();
  expect(b.alive).toBe(true);
  expect(v.pos.z).toBeGreaterThan(3.8);
});

it('a heavy vehicle fells a marked pine in its direction of travel and stops at masonry',()=>{
  const {v,dyn,col,drive}=lane('tank');
  const pine=dyn.section(col,'pine',0,4,0,.26,.6,6,.6,0);
  const stone=dyn.section(col,'wall',0,4,-3,0,5,2,.4,0);
  drive(9,25);
  expect(pine.stage).toBe(3);
  expect(pine.fallYaw).toBeCloseTo(Math.PI/2);
  expect(pine.yaw).toBe(.26);
  expect(stone.stage).toBe(0);
  expect(v.pos.z).toBeGreaterThan(1);
});

function buildingLane(kind:Shell['kind'],destruction=true) {
  const laneData=lane('tank',destruction),{m,v,col,dyn}=laneData;
  const tower=kind==='tower', material=tower?MAT_WOOD:MAT_STONE;
  const solids=(tower?[-1.3,1.3]:[0]).map(x=>col.addBox(x,0,tower?.2:3,.2,0,4,9,material));
  const shell:Shell={id:0,kind,x:0,y:4,z:0,yaw:0,w:6,h:5,d:.4,material,wall:0,roof:0,stage:0,
    solids,nav:[],sections:[],panes:[],doors:[],ladders:[],ladderIndex:0};
  dyn.addShell(shell);
  const radius=v.spec.hx+.15;
  const contact=(vx:number,vz:number,x=1.3)=>m.props.resolve(v,{x,z:radius+.1},radius,.6,vx,vz);
  v.pos.set(-1.3,4,v.spec.hz*.55+radius+.21);
  return {...laneData,shell,contact,hp:()=>m.destruction.remaining(shell)};
}

it.each(['house','tower'] as const)('a %s counts one heavy ram across contacts and clears the lane only on collapse',kind=>{
  const {m,v,drive,shell,hp,contact}=buildingLane(kind);
  const full=hp();
  expect(contact(0,-2)).toBe(true); // gentle nudge
  expect(contact(8.9,-1)).toBe(true); // fast scrape along the face
  expect(hp()).toBe(full);
  drive(v.spec.maxSpeed,1,1/60);
  const damaged=hp();
  expect(damaged).toBeLessThan(full);
  expect(damaged).toBeGreaterThan(0);
  expect(m.destruction.focus?.shell).toBe(shell);
  expect(contact(0,-9)).toBe(true); // same tick, opposite support
  expect(contact(0,-9,-1.3)).toBe(true);
  expect(hp()).toBe(damaged);
  for(let i=0;i<5 && shell.stage<3;i++){
    m.time+=.7;
    const before=hp(),blocked=contact(0,-9);
    expect(hp()).toBeLessThan(before);
    expect(blocked).toBe(shell.stage<3);
  }
  expect(shell.stage).toBe(3);
  expect(contact(0,-9,-1.3)).toBe(false);
});

it('disabling destruction keeps the building solid and intact under a heavy ram',()=>{
  const {v,drive,hp,contact,shell}=buildingLane('tower',false);
  const full=hp();
  drive(v.spec.maxSpeed,1,1/60);
  expect(v.speed).toBeLessThan(v.spec.maxSpeed);
  expect(contact(0,-9)).toBe(true);
  expect(hp()).toBe(full);
  expect(shell.stage).toBe(0);
});

it('the fastest scout crosses a thin fence at both low and high frame rates',()=>{
  for (const dt of [.05,1/120]) {
    const {v,dyn,col,drive}=lane('atv');
    const fence=dyn.addBreakable(col,'fence',0,4,0,0,3,0);
    v.pos.z=1.7;
    drive(26,Math.round(.2/dt),dt);
    expect(fence.alive).toBe(false);
    expect(v.pos.z).toBeLessThan(-1.8);
  }
});

it('a grazing hit only transfers momentum along the contact normal',()=>{
  function hit(nx:number,nz:number) {
    const {m,v,dyn,col}=lane();
    const b=dyn.addBreakable(col,'hay',0,4,0,0,1.35,0);
    const r=v.spec.hx+.15, d=r+b.col!.r-.01;
    v.speed=12;
    const point={x:nx*d,z:nz*d};
    expect(m.props.resolve(v,point,r,.6,0,-12)).toBe(false);
    expect(b.alive).toBe(false);
    return 12-v.speed;
  }
  const direct=hit(0,1);
  expect(direct).toBeGreaterThan(0);
  expect(hit(.8,.6)).toBeCloseTo(direct*.6**2);
});

it.each([4,7])('barrels stay on their support at elevation %i and only block ground routes at ground level',y=>{
  const {v,dyn,col,nav,m,drive}=lane();
  if(y>4) col.addBox(0,0,6,18,0,y-.5,y);
  const b=dyn.addBreakable(col,'barrel',0,y,0,0,0,0);
  v.pos.set(0,y,3.75);
  drive(8,1);
  expect(nav.vehicleBlocked(0,0)).toBe(y===4);
  v.throttle=v.speed=0;
  for(let i=0;i<75;i++) m.update(.05);
  expect(b.z).toBeLessThan(-4);
  expect(b.y).toBe(y);
  expect(b.col?.y1).toBeCloseTo(y+.8);
  expect(nav.pending).toBe(0);
  expect(nav.vehicleBlocked(0,0)).toBe(false);
  expect(nav.vehicleBlocked(0,b.z)).toBe(y===4);
});
