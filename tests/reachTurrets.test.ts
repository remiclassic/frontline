import { expect, onTestFinished, test } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { Settings } from '../src/core/Settings';
import type { Input } from '../src/core/Input';
import { flagshipBattle } from '../src/core/Battlefields';
import { yawTo } from '../src/core/math';
import { PlayerController } from '../src/player/PlayerController';
import { PARTS } from '../src/sim/Colossus';
import { cleanup, match, seed, world } from './harness';

function battle(cls:'leader'|'medic'|'rifleman'='leader'){
  const w=world('titans-reach');
  seed(32);
  const m=match(w,flagshipBattle(true),{cls});
  onTestFinished(()=>cleanup(w,m));
  const c=m.colossus!,u=c.units[0],a=c.assault!,t=a.turrets,p=m.player;
  const hits=new Set<string>();
  const input={active:true,buttons:[false,false,false],btnPressed:[false,false,false],mouseDX:0,mouseDY:0,
    moveX:0,moveY:0,down:()=>false,hit:(k:string)=>hits.has(k)};
  const camera=new PerspectiveCamera(70,16/9);
  const pc=new PlayerController(m,input as unknown as Input,new Settings(),camera);
  expect(m.deployPlayer('hq')).toBe(true);
  const step=(seconds:number)=>{
    for(let i=0;i<Math.round(seconds*60);i++){
      m.time+=1/60;
      t.tick(1/60);
    }
  };
  const frame=(key?:string)=>{
    if(key)hits.add(key);
    pc.update(1/60);
    hits.clear();input.btnPressed.fill(false);
    step(1/60);
  };
  const aim=(q:Vector3,cable=false,fire=false)=>{
    const d=q.clone().sub(t.eye);
    t.control(yawTo(d.x,d.z),Math.atan2(d.y,Math.hypot(d.x,d.z)),fire,cable);
  };
  const hook=(label:string)=>{
    const dest=t.targets.find(x=>x.label===label)!;
    expect(dest,label).toBeDefined();
    aim(dest.pos,true);
    expect(t.reeling).toBe(dest);
  };
  step(.1);
  return {m,p,c,a,t,u,pc,camera,input,step,frame,aim,hook};
}

for(const role of ['leader','rifleman','medic'] as const)
test(role+' can enter at spawn, ride the cable, wake the Colossus and operate the deck seat',()=>{
  const {m,p,c,u,t,pc,camera,frame,input}=battle(role);
  frame();
  expect(pc.prompt).toContain('Enter sky turret');
  frame('KeyE');
  expect(t.seated).toBe(true);
  expect(t.aimed?.kind).toBe('board');
  expect(camera.position.distanceTo(t.eye)).toBeLessThan(.01);
  input.btnPressed[2]=true;
  frame();
  expect(t.boarding).toBe(true);
  for(let i=0;i<1200 && m.objectives[0].owner!==0;i++){
    m.update(1/60);
    pc.update(1/60);
  }
  expect(u.active).toBe(true);
  expect(m.objectives[0].owner).toBe(0);
  expect(c.platforms.riders.get(p)?.surface).toBe('deck');
  expect(t.near()?.deck).toBe(true);
  frame('KeyE');
  expect(t.station?.deck).toBe(true);
  u.pos.x+=9;u.deck.x+=9;
  for(let i=0;i<50;i++)frame();
  expect(p.pos.distanceTo(t.station!.pos)).toBeLessThan(.001);
  expect(p.pos.y-u.deck.y).toBeCloseTo(3.5);
  const outside=p.pos.clone();
  const incoming=()=>m.trace(1,outside.x,outside.y+1.1,outside.z+24,0,0,-1,27,null);
  expect(incoming().type).toBe('colossus');
  expect(PARTS[incoming().part]).toBe('deck');
  const y=t.station!.yaw,ammo=p.slot.ammo;
  input.mouseDX=110;input.buttons[0]=true;
  frame();
  expect(t.station!.yaw).toBeLessThan(y);
  expect(p.slot.ammo).toBe(ammo);
  expect(t.shots.length).toBe(1);
  input.mouseDX=0;input.buttons[0]=false;
  frame('KeyE');
  expect(t.seated).toBe(false);
  expect(p.pos.y).toBeCloseTo(u.deck.y);
  expect(p.pos.x-u.pos.x).toBeCloseTo(10,1);
  expect(c.riding(p)).toBe(true);
  expect(incoming().type).not.toBe('colossus');
});

test('cancelling a zip, being downed, and respawning cannot strand the player or keep a trigger held',()=>{
  const {m,p,c,t,step,hook}=battle();
  const start=p.pos.clone();
  for(const reason of ['exit','down','respawn']){
    expect(t.enter()).toBe(true);
    hook('Board deck');
    step(.95);
    expect(p.pos.y).toBeGreaterThan(start.y+4);
    if(reason==='exit')t.leave();
    if(reason==='down')m.ev.emit('down',{target:p,attacker:null});
    if(reason==='respawn'){
      p.spawnCount++;
      p.pos.set(-565,32,0);
      m.ev.emit('spawn',p);
      expect(p.pos.x).toBe(-565);
    }else expect(p.pos.distanceTo(start)).toBeLessThan(.01);
    expect(t.seated || c.riding(p) || t.boarding).toBe(false);
    expect(t.lines.length).toBe(0);
  }
});

test('an expired ankle cable resets, two different ankles trip the carrier exactly once and clear its wing',()=>{
  const {p,t,u,step,hook}=battle();
  t.enter();
  hook('Front ankle');
  step(.7);
  expect(t.targets.some(q=>q.label==='Front ankle')).toBe(false);
  expect(t.lines[0].kind).toBe('trip');
  step(12.1);
  expect(t.tripLeft).toBe(0);
  expect(t.trips).toBe(0);
  u.power=25;
  hook('Rear ankle');
  step(.7);
  hook('Front ankle');
  step(.7);
  expect(t.raid.incoming).toBe(0);
  expect(t.raid.bolts.length).toBe(0);
  expect(t.trips).toBe(1);
  expect(t.raid.kills).toBe(0);
  expect(u.power).toBe(100);
  expect(p.score).toBeGreaterThanOrEqual(200);
  step(1.5);
  expect(t.rival.fall).toBe(1);
  expect(t.targets.some(q=>q.kind==='trip')).toBe(false);
  u.target=3;step(.1);
  expect(t.rival.active).toBe(false);
  u.target=4;step(.1);
  expect(t.rival.fallen).toBe(false);
  expect(t.rival.unit.hp.sensor).toBe(100);
});

test('tracking a moving aircraft counts one takedown and sustained fire overheats and cools',()=>{
  const {t,step,aim}=battle();
  t.enter();step(.55);
  const kite=t.raid.craft[0];
  for(let i=0;i<50 && !kite.falling;i++){aim(kite.pos,false,true);step(1/60);}
  expect(kite.falling).toBe(true);
  expect(t.raid.kills).toBe(1);
  t.control(0,1.3,true,false);
  step(1.6);
  expect(t.overheated).toBe(true);
  const last=t.lastShot;
  t.control(0,1.3,false,false);
  step(2.3);
  expect(t.lastShot).toBe(last);
  expect(t.overheated).toBe(false);
  expect(t.heat).toBe(0);
  expect(t.shots.length).toBe(0);
});

test('deck turret saves both wrists before the deadline without spending a ward',()=>{
  const {m,c,u,t,p,a,step,hook}=battle();
  u.active=true;u.target=2;u.completed.add('bridge');
  u.pos.set(-254,32,-12);u.deck.set(-254,74,-12);
  u.palms[0].set(-225,40,-24);u.palms[1].set(-225,40,14);
  c.platforms.attach(p,u,'deck');
  step(.1);
  p.pos.copy(t.stations[1].pos);c.constrain(p);
  expect(t.enter()).toBe(true);
  a.chains.tick(8);step(.1);
  for(const key of ['Free shield','Free palm']){
    hook(key);step(1.05);a.chains.tick(1.05);
  }
  expect(a.chains.phase).toBe('resolved');
  expect(a.chains.liftLost || a.chains.shieldLost).toBe(false);
  expect(u.wardAt).toBe(-Infinity);
  m.over=true;step(.1);
  expect(t.seated).toBe(false);
});

test('every roadside station is walkable and can be left without a residual passenger',()=>{
  const {m,p,t,c}=battle();
  expect(t.stations.length).toBe(8);
  for(const seat of t.stations.filter(s=>!s.deck)){
    p.pos.copy(seat.pos);
    expect(m.nav.isBlocked(p.pos.x,p.pos.z),JSON.stringify(seat.pos)).toBe(false);
    expect(m.col.resolveCircle({x:p.pos.x,z:p.pos.z},.45,p.pos.y,1.8),JSON.stringify(seat.pos)).toBe(false);
    expect(t.enter()).toBe(true);
    t.leave();
    expect(c.riding(p)).toBe(false);
  }
});
