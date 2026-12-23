import { expect, onTestFinished, test } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { Settings } from '../src/core/Settings';
import type { Input } from '../src/core/Input';
import { flagshipBattle } from '../src/core/Battlefields';
import { yawTo } from '../src/core/math';
import { PlayerController } from '../src/player/PlayerController';
import { cleanup, match, seed, world } from './harness';

function sortie(deck=false){
  const w=world('titans-reach');
  seed(32);
  const m=match(w,flagshipBattle(true));
  onTestFinished(()=>cleanup(w,m));
  const c=m.colossus!,u=c.units[0],a=c.assault!,t=a.turrets,p=m.player,f=t.flight;
  const hits=new Set<string>(),keys=new Set<string>();
  const input={active:true,buttons:[false,false,false],btnPressed:[false,false,false],mouseDX:0,mouseDY:0,
    moveX:0,moveY:0,down:(k:string)=>keys.has(k),hit:(k:string)=>hits.has(k)};
  const cam=new PerspectiveCamera(70,16/9);
  const pc=new PlayerController(m,input as unknown as Input,new Settings(),cam);
  expect(m.deployPlayer('hq')).toBe(true);
  const step=(n=1,full=false)=>{
    for(let i=0;i<n;i++){
      if(full)m.update(1/60);
      else {m.time+=1/60;c.platforms.update(1/60);t.tick(1/60);}
      pc.update(1/60);
      hits.clear();
      input.btnPressed.fill(false);
    }
  };
  const tap=(k:string)=>{hits.add(k);step();};
  const aim=(q:Vector3)=>{
    const d=q.clone().sub(f.pos);
    f.aimYaw=yawTo(d.x,d.z);
    f.aimPitch=Math.atan2(d.y,Math.hypot(d.x,d.z));
  };
  const latch=()=>{
    expect(t.aimed?.kind).toBe('trip');
    input.btnPressed[2]=true;
    step(42);
    expect(f.circle).toBe(true);
  };
  step(3);
  if(deck){
    c.platforms.attach(p,u,'deck');
    p.pos.copy(t.stations[1].pos);
    c.constrain(p);
  }
  const start=p.pos.clone();
  tap('KeyE');
  expect(t.station?.deck).toBe(deck);
  tap('Space');
  expect(f.phase).toBe('launch');
  expect(c.riding(p)).toBe(false);
  step(85);
  expect(f.phase).toBe('flying');
  expect(p.pos.distanceTo(f.pos)).toBeLessThan(.01);
  expect(t.targets.some(q=>q.kind==='board')).toBe(false);
  expect(cam.position.distanceTo(t.eye)).toBeLessThan(.001);
  return {m,c,u,t,p,a,f,pc,cam,input,keys,step,tap,latch,aim,start};
}

for(const dir of ['KeyA','KeyD'])test('one ankle plus a half-turn '+dir+' trips once and wakes the escort',()=>{
  const {m,f,t,u,p,step,keys,latch}=sortie();
  const score=p.score;
  latch();
  keys.add(dir);
  step(110,true);
  expect(t.orbit).toBeGreaterThan(.25);
  expect(t.orbit).toBeLessThan(.65);
  expect(t.lines.some(l=>l.wrap)).toBe(true);
  expect(t.lines.at(-1)!.from.distanceTo(f.pos)).toBeLessThan(3);
  for(let i=0;i<250 && !t.airTrips;i++)step(1,true);
  expect(t.airTrips).toBe(1);
  expect(t.lastAirTrip).toBeCloseTo(m.time);
  expect(p.score-score).toBeGreaterThanOrEqual(400);
  keys.clear();
  step(390,true);
  expect(u.active).toBe(true);
  for(let i=0;i<1200 && m.objectives[0].owner!==0;i++)step(1,true);
  expect(m.objectives[0].owner).toBe(0);
  expect(t.rival.fall).toBe(1);
  expect(f.circle).toBe(false);
  expect(t.trips).toBe(1);
  expect(t.tripLeft).toBe(0);
  expect(t.lines.length).toBe(0);
});

test('reversing unwinds the orbit, and timeout frees the controls',()=>{
  const {t,f,step,latch,input}=sortie();
  latch();
  input.moveX=1;step(100);
  const first=t.orbit;
  input.moveX=-1;step(95);
  expect(t.orbit).toBeLessThan(first*.6);
  input.moveX=0;step(900);
  expect(t.airTrips).toBe(0);
  expect(f.circle).toBe(false);
  expect(t.lines).toHaveLength(0);
});

test('aerial shots use both wings, and a second ankle is still a valid trip',()=>{
  const {t,f,step,aim,input,latch,p}=sortie();
  const ammo=p.slot.ammo,kite=t.raid.craft[0];
  input.buttons[0]=true;
  for(let i=0;i<90 && !kite.falling;i++){aim(kite.pos);step();}
  input.buttons[0]=false;
  expect(t.raid.kills).toBe(1);
  expect(t.shots.length).toBeGreaterThanOrEqual(2);
  expect(t.shots.at(-1)!.from.distanceTo(f.pos)).toBeCloseTo(3.23,1);
  expect(p.slot.ammo).toBe(ammo);
  aim(t.rival.ankles[0]);step(2);
  latch();
  aim(t.rival.ankles[1]);
  input.btnPressed[2]=true;step(50);
  expect(t.airTrips).toBe(1);
  expect(t.rival.fallen).toBe(true);
});

for(const deck of [true,false])test('pilot returns to the original '+(deck?'moving deck':'road')+' seat and exits safely',()=>{
  const {t,f,step,tap,p,c,u,start,keys}=sortie(deck);
  keys.add('KeyW');keys.add('ShiftLeft');keys.add('Space');
  step(90);keys.clear();
  expect(f.boosting).toBe(true);
  expect(f.speed).toBeGreaterThan(55);
  tap('KeyE');
  expect(f.phase).toBe('return');
  if(deck){u.pos.x+=32;u.deck.x+=32;start.x+=32;}
  tap('KeyE');
  expect(f.phase).toBe('return');
  step(260);
  expect(f.active).toBe(false);
  expect(p.airborne).toBe(false);
  expect(c.riding(p)).toBe(deck);
  expect(p.pos.distanceTo(t.station!.pos)).toBeLessThan(.01);
  tap('KeyE');
  expect(t.seated).toBe(false);
  expect(p.pos.distanceTo(start)).toBeLessThan(.1);
});

test('recall releases the cable immediately and a new spawn keeps its position',()=>{
  const {m,p,t,f,step,tap,latch}=sortie();
  latch();
  tap('KeyE');
  expect(f.circle).toBe(false);
  expect(t.lines).toHaveLength(0);
  expect(t.tripLeft).toBe(0);
  p.spawnCount++;p.pos.set(-555,32,-12);
  m.ev.emit('spawn',p);
  step(12);
  expect(t.seated || f.active).toBe(false);
  expect(p.pos.x).toBe(-555);
});
