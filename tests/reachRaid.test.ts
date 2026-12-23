import { Vector3 } from 'three/webgpu';
import { expect, onTestFinished, test } from 'vitest';
import { flagshipBattle } from '../src/core/Battlefields';
import { mulberry32 } from '../src/core/math';
import { MAX_REACH_BOLTS, MAX_REACH_FLIERS, ReachRaid, flierPoint } from '../src/sim/ReachRaid';
import { cleanup, match, seed, world } from './harness';

/** Tick just the airborne actors, holding the escort in place while testing
 * visibility, approach times, shot traces and the protected energy reserve. */
function scene() {
  const w=world('titans-reach');
  seed(376);
  const m=match(w,flagshipBattle(true));
  onTestFinished(()=>cleanup(w,m));
  const c=m.colossus!,u=c.units[0],raid=new ReachRaid(m,u);
  m.spawn(m.player,'hq');
  u.active=true;
  u.deck.copy(u.pos).y+=42;
  u.power=100;
  const advance=(seconds:number,seated=true)=>{
    for (let i=0;i<Math.round(seconds*20);i++) {
      m.time+=.05;
      raid.tick(.05,seated);
    }
  };
  return {w,m,u,raid,advance};
}

test('air to air practice before activation cannot harm the resting escort or advance the battle RNG',()=>{
  const {u,raid,advance}=scene();
  seed(223);
  u.active=false;
  advance(16,false);
  expect(raid.wave).toBe(0);
  advance(10);
  expect(raid.impacts).toBe(2);
  expect(u.power).toBe(100);
  expect(u.hp.armor).toBe(100);
  expect(Math.random()).toBe(mulberry32(223)());
});

test('the opening kite gives the camp station a clear approach before its first cast',()=>{
  const {m,u,raid,advance}=scene();
  u.active=false;
  const camp=m.colossus!.assault!.turrets.stations.find(s=>!s.deck)!;
  const eye=camp.pos.clone();
  eye.y+=2.15;
  const obstruction={t:0,nx:0,ny:1,nz:0,mat:0};
  advance(.4);
  const f=raid.craft[0];
  expect(f.pos.distanceTo(eye)).toBeLessThan(280);
  const sight=new Vector3();
  let clear=0;
  while(f.firedAt===-Infinity && f.age<6) {
    const d=f.pos.distanceTo(eye);
    sight.subVectors(f.pos,eye).normalize();
    const {x,y,z}=sight;
    if (x>.6 && Math.abs(z)<.3 &&
        !m.col.raycast(eye.x,eye.y,eye.z,x,y,z,d,obstruction) &&
        m.terrain.raycast(eye.x,eye.y,eye.z,x,y,z,d)===d &&
        raid.trace(eye.x,eye.y,eye.z,x,y,z,460)?.craft===f)clear+=.05;
    advance(.05);
  }
  expect(clear).toBeGreaterThan(4.5);
  expect(f.pos.distanceTo(eye)).toBeLessThan(145);
  expect(raid.incoming).toBe(2);
  advance(4.5);
  expect(f.pos.distanceTo(eye)).toBeLessThan(75);
});

test('taking a station after a raid passes brings fresh targets before the old wing exits',()=>{
  const {raid,advance}=scene();
  advance(13,false);
  expect(raid.wave).toBe(1);
  expect(raid.craft.every(f=>f.firedAt>0)).toBe(true);
  advance(.4);
  expect(raid.wave).toBe(2);
  expect(raid.craft.some(f=>f.firedAt===-Infinity)).toBe(true);
  advance(3.1);
  for(const f of raid.craft)raid.hit(f,100);
  expect(raid.incoming).toBe(0);
  advance(2.6);
  expect(raid.incoming).toBeGreaterThan(0);
  expect(raid.wave).toBe(3);
});

test('the first kite faces along its course and has hittable body and wing tips from either elevation',()=>{
  const {u,raid,advance}=scene();
  advance(2);
  const f=raid.craft[0];
  expect(f.kind).toBe('kite');
  const forward=flierPoint(f,new Vector3(),0,0,-7).sub(f.pos).normalize();
  expect(forward.dot(f.velocity.clone().normalize())).toBeCloseTo(1);
  for (const origin of [u.deck,u.pos]) {
    for (const x of [-7.3,0,7.3]) {
      const v=flierPoint(f,new Vector3(),x,0,1.2).sub(origin).normalize();
      const trace=(max:number)=>raid.trace(origin.x,origin.y,origin.z,v.x,v.y,v.z,max);
      const hit=trace(400)!;
      expect(hit.craft).toBe(f);
      expect(trace(hit.t-.1)).toBeUndefined();
    }
  }
});

test('destroying a charged attacker cancels the incoming bolt and scores a single falling wreck',()=>{
  const {m,u,raid,advance}=scene();
  advance(4.5);
  const f=raid.craft[0];
  expect(f.charge).toBeGreaterThan(0);
  expect(raid.warning).toBeGreaterThan(1.45);
  advance(1.3);
  expect(raid.bolts[0].source).toBe(f);
  expect(raid.warning).toBeLessThan(1.45);
  const score=m.player.score;
  expect(raid.hit(f,Number.NaN)).toBe(false);
  expect(raid.hit(f,15)).toBe(false);
  expect(f.hp).toBe(45);
  expect(raid.hit(f,45)).toBe(true);
  expect(raid.bolts.length).toBe(0);
  expect(f.falling).toBe(true);
  expect(raid.hit(f,500)).toBe(false);
  expect(raid.kills).toBe(1);
  expect(m.player.score-score).toBe(60);
  const lastY=f.pos.y;
  advance(.6);
  expect(f.pos.y).toBeLessThan(lastY);
  expect(u.power).toBe(100);
  advance(2.25);
  expect(raid.craft).not.toContain(f);
  expect(raid.impacts).toBe(0);
});

test('the ward protects the escort and ignored raids can never drain the emergency reserve',()=>{
  const {u,raid,advance}=scene();
  u.shieldUntil=8;
  advance(7.5);
  expect(raid.impacts).toBe(1);
  expect(u.power).toBe(96);
  advance(3);
  expect(raid.impacts).toBe(2);
  expect(u.power).toBe(88);
  advance(120);
  expect(u.power).toBe(36);
  expect(u.hp.armor).toBe(55);
  u.power=2;
  u.hp.armor=3;
  advance(30);
  expect(u.power).toBe(2);
  expect(u.hp.armor).toBe(3);
});

test('tripping the enemy giant scatters the wing and its bolts without crediting duplicate kills',()=>{
  const {m,raid,advance}=scene();
  advance(6);
  expect(raid.bolts.length).toBe(1);
  expect(raid.incoming).toBe(2);
  const score=m.player.score;
  raid.scatter();
  expect(raid.incoming).toBe(0);
  expect(raid.bolts.length).toBe(0);
  expect(raid.craft.every(f=>f.falling)).toBe(true);
  expect(raid.kills).toBe(0);
  expect(m.player.score).toBe(score);
  expect(raid.warning).toBe(Infinity);
  advance(5);
  expect(raid.craft.length).toBe(0);
  expect(raid.impacts).toBe(0);
  advance(2);
  expect(raid.wave).toBe(2);
  m.colossus!.assault!.chains.phase='lost';
  advance(2);
  expect(raid.craft.length).toBe(0);
});

test('repeat flights stay above the valley and remain bounded for a whole 15-minute sortie',()=>{
  const {m,u,raid,w}=scene();
  const ids=new Set<number>();
  let maxShips=0,maxBolts=0,clearance=Infinity,nearest=Infinity,heavy=false;
  for(let i=0;i<18000;i++) {
    const t=i/18000;
    u.target=Math.min(6,Math.floor(t*7));
    u.pos.x=-610+1192*t;
    u.pos.z=-22+17*Math.sin(t*21);
    u.pos.y=w.terrain.heightAt(u.pos.x,u.pos.z);
    u.deck.copy(u.pos).y+=42;
    m.time+=.05;
    raid.tick(.05,true);
    maxShips=Math.max(maxShips,raid.craft.length);
    maxBolts=Math.max(maxBolts,raid.bolts.length);
    for (const f of raid.craft) {
      ids.add(f.id);
      if(f.kind==='roc')heavy=true;
      const {x,y,z}=f.pos;
      clearance=Math.min(clearance,y-w.terrain.heightAt(x,z));
      nearest=Math.min(nearest,f.pos.distanceTo(u.deck));
      if (!Number.isFinite(f.yaw+f.pitch+f.roll+f.velocity.lengthSq())) throw Error('Nonfinite flight pose');
    }
  }
  expect(maxShips).toBeLessThanOrEqual(MAX_REACH_FLIERS);
  expect(maxBolts).toBeLessThanOrEqual(MAX_REACH_BOLTS);
  expect(ids.size).toBeGreaterThan(100);
  expect(heavy).toBe(true);
  expect(clearance).toBeGreaterThan(18);
  expect(nearest).toBeLessThan(28);
  expect(nearest).toBeGreaterThan(15);
});
