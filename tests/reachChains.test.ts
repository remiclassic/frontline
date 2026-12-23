import { Vector3 } from 'three/webgpu';
import { expect, onTestFinished, test } from 'vitest';
import { flagshipBattle } from '../src/core/Battlefields';
import { cleanup, match, seed, world } from './harness';

/** Stage one approach using the real terrain, traces, interactions and riders.
 * Tick the escort separately so random battles cannot decide who reaches a hand. */
function approach(id: 'B'|'C'|'F'|'G') {
  const w = world('titans-reach');
  seed(136);
  const m = match(w,flagshipBattle(true));
  onTestFinished(()=>cleanup(w,m));
  const c = m.colossus!, u = c.units[0], a = c.assault!, chains = a.chains;
  const p = m.player, objective = m.objectives.find(o=>o.def.id===id)!;
  m.spawn(p,'hq');
  for (const o of m.objectives) if (o.idx<objective.idx || id==='G') o.owner = 0;
  u.active = true;
  u.target = objective.idx;
  u.kneel = 0;
  if (id === 'B') u.pos.set(-470,32,-38);
  if (id === 'C') u.pos.set(-254,32,-12);
  if (id === 'F') u.pos.set(326,59,-12);
  if (id === 'G') u.pos.set(582,59,-15);
  u.deck.copy(u.pos).y += 42;
  u.palms[0].copy(u.pos).add(new Vector3(25,10,-21));
  u.palms[1].copy(u.pos).add(new Vector3(25,10,21));
  p.pos.copy(u.pos);
  if (id === 'C') {
    u.completed.add('bridge');
    m.dyn.reach!.open('bridge');
    u.palms[1].set(-245,32.15,0);
  }
  if (id === 'G') {
    u.palms[1].set(598.25,103.8,0);
    p.pos.set(610,59,0);
    a.capture(objective);
    a.tick(objective,11.25);
  }
  const advance = (seconds: number)=>{
    for(let i=0;i<Math.round(seconds*20);i++) {
      m.time+=.05;
      c.update(.05);
      a.tick(objective,.05);
    }
  };
  return {m,c,u,p,chains,a,objective,advance};
}

test('the trench squad takes cover, then detours until a late release or capture',()=>{
  const {m,u,p,chains,objective,c} = approach('B');
  const mate = m.teams[0][1];
  m.spawn(mate,'hq');
  mate.pos.set(-430,32,0);
  chains.tick(2);
  expect(c.protect(p)).toBeLessThan(1);
  expect(chains.release(0,'hit')).toBe(false);
  chains.tick(2);
  expect(chains.blocked).toBe(true);
  expect(chains.focus(mate)?.x).toBeLessThan(mate.pos.x);
  u.shieldUntil = 100;
  expect(c.protect(p)).toBe(1);
  chains.tick(10);
  expect(chains.blocked).toBe(false);
  expect(chains.focus(mate)?.x).toBeGreaterThan(mate.pos.x);
  expect(chains.release(0,'hit')).toBe(true);
  expect(c.protect(p)).toBeLessThan(1);
  expect(chains.focus(mate)).toBeNull();
  chains.capture(objective);
  expect(chains.phase).toBe('quiet');
  expect(chains.release(0,'hit')).toBe(false);
});

test('an existing ramp finishes before the first warning and pre-emptive orders cannot skip a catch',()=>{
  const {p,c,u,chains,advance} = approach('B');
  expect(c.command(p,'crossing')).toBe(false);
  expect(c.command(p,'breach')).toBe(false);
  expect(c.command(p,'ramp')).toBe(true);
  advance(9);
  expect(u.trip?.kind).toBe('ramp');
  expect(chains.phase).toBe('quiet');
  advance(17);
  expect(c.platforms.riders.get(p)?.surface).toBe('deck');
  expect(chains.phase).toBe('snared');
  expect(c.command(p,'ramp')).toBe(false);
});

test('the two Divide chains catch three seconds apart, then threaten the wheel for thirty seconds',()=>{
  const {m,chains,c,objective} = approach('C');
  chains.tick(4);
  expect(chains.sides[0].active).toBe(true);
  expect(chains.sides[1].winding).toBe(true);
  expect(chains.release(1,'hit')).toBe(false);
  chains.tick(3);
  expect(chains.sides[1].active).toBe(true);
  expect(chains.remaining).toBeCloseTo(9);
  chains.tick(9);
  expect(chains.phase).toBe('slipping');
  expect(c.ready(0,objective.idx)).toBe(false);
  expect(chains.remaining).toBe(30);
  chains.tick(15);
  expect(chains.slip).toBeCloseTo(.5);
  expect(m.mode.verdict(m)).toBeNull();
  chains.tick(15);
  expect(m.mode.verdict(m)?.winner).toBe(1);
  expect(chains.release(1,'hit')).toBe(false);
});

test('after a death a late lever release saves the wheel but only one arm',()=>{
  const {m,c,p,chains,objective} = approach('C');
  expect(c.command(p,'pickup')).toBe(false);
  chains.tick(17);
  m.kill(p);
  expect(p.respawnT).toBeLessThanOrEqual(5);
  expect(chains.release(1,'hit')).toBe(false);
  chains.tick(20);
  const camp = m.spawnPoints(0)[0];
  expect(camp.x).toBeLessThan(-235);
  expect(Math.hypot(camp.x-chains.sides[0].lever.x,camp.z-chains.sides[0].lever.z)).toBeLessThan(30);
  m.spawn(p,'hq');
  p.pos.copy(chains.sides[0].lever).y-=1.2;
  p.pos.x-=5.1;
  expect(chains.leverAt(p)).toBeUndefined();
  p.pos.x+=.2;
  expect(c.interaction(p)).toBe('Pull chain release');
  expect(c.interact(p)).toBe(true);
  expect(chains.slip).toBe(0);
  expect(chains.phase).toBe('resolved');
  expect(chains.liftLost).toBe(true);
  expect(chains.shieldLost).toBe(false);
  expect(chains.release(1,'lever')).toBe(false);
  expect(c.available(p,'pickup')).toBe(false);
  chains.capture(objective);
  expect(chains.liftLost).toBe(false);
});

test('a ward frees its own side and a player hit can still save the other',()=>{
  const {m,c,u,p,chains} = approach('C');
  chains.tick(7);
  c.platforms.attach(p,u,'deck');
  const r = c.platforms.riders.get(p)!;
  r.x = -5; r.z = -6;
  c.platforms.update(.05);
  const power = u.power;
  expect(c.interact(p)).toBe(true);
  expect(u.power).toBe(power-12);
  expect(chains.sides[0].active).toBe(false);
  r.x = 5;
  c.platforms.update(.05);
  expect(c.interact(p)).toBe(false);
  const eye = p.pos.clone(); eye.y+=p.eye;
  const aim = chains.sides[1].lock.clone().sub(eye).normalize();
  m.fireGun(p,eye.x,eye.y,eye.z,aim.x,aim.y,aim.z);
  expect(chains.phase).toBe('resolved');
  expect(chains.shieldLost || chains.liftLost).toBe(false);
  expect(chains.boarding).toBe(true);
});

for (const id of ['B','C','F','G'] as const) {
  test(id+' levers stand on walkable ground and each lock is visible from both deck and ground',()=>{
    const {m,u,p,chains,advance} = approach(id);
    advance(8);
    expect(chains.stage).toBe(id);
    for (const hand of [0,1] as const) {
      const side = chains.sides[hand];
      if (!side.active) continue;
      const {x,y,z} = side.lever;
      expect(m.nav.isBlocked(x,z)).toBe(false);
      expect(m.col.resolveCircle({x,z},.45,y-1.2,1.8)).toBe(false);
      const eyes = [side.lever,u.deck.clone().add(new Vector3(10,p.eye,hand ? 5 : -5))];
      if (id==='C') eyes.push(u.palms[1].clone().add(new Vector3(0,p.eye,0)));
      for (const eye of eyes) {
        const v = side.lock.clone().sub(eye).normalize();
        const shot = m.trace(0,eye.x,eye.y,eye.z,v.x,v.y,v.z,200,null,p);
        expect(shot.type,hand+' at '+eye.toArray()).toBe('chain');
        expect(shot.part).toBe(hand);
      }
    }
  });
}

function board() {
  const field = approach('C');
  const {m,p,c,u,advance,chains} = field;
  const mate = m.teams[0][1];
  m.spawn(mate,'hq');
  mate.pos.set(-245,32,0);
  p.pos.set(-245,32,2);
  advance(8);
  expect(chains.volunteer).toBe(mate);
  expect(u.trip?.phase).toBe('board');
  expect(c.riding(mate)).toBe(true);
  expect(c.riding(p)).toBe(false);
  expect(c.interact(p)).toBe(true);
  expect(c.riding(p)).toBe(true);
  return {...field,mate};
}

test('saving both arms delivers the boarding party together and earns a post at touchdown',()=>{
  const {c,a,p,mate,chains,advance} = board();
  chains.release(0,'hit');
  chains.release(1,'hit');
  advance(7);
  expect(c.riding(p)).toBe(true);
  expect(a.post).toBeUndefined();
  advance(5);
  expect(c.riding(p)).toBe(false);
  expect(p.pos.x).toBeGreaterThan(-175);
  expect(mate.pos.x).toBeGreaterThan(-175);
  expect(chains.banner).toBe('secured');
  expect(a.post).toEqual({x:-160,z:36});
});

test('a volunteer can replace a casualty before the hand leaves the near bank',()=>{
  const {m,a,c,mate,chains,advance} = board();
  m.kill(mate);
  const replacement = m.teams[0][2];
  m.spawn(replacement,'hq');
  replacement.pos.set(-245,32,0);
  advance(1);
  expect(c.riding(replacement)).toBe(true);
  chains.release(0,'hit');
  chains.release(1,'hit');
  advance(12);
  expect(chains.banner).toBe('secured');
  expect(a.post).toBeDefined();
});

test('a shield-only crossing puts passengers back safely on the near bank',()=>{
  const {p,mate,u,c,chains,advance,a} = board();
  chains.release(0,'hit');
  advance(12);
  expect(c.riding(p)).toBe(false);
  expect(c.riding(mate)).toBe(false);
  expect(p.pos.x).toBeLessThan(-235);
  expect(mate.pos.x).toBeLessThan(-235);
  expect(u.transported).toBe(0);
  expect(chains.banner).toBe('lost');
  expect(a.post).toBeUndefined();
});

for (const saved of [false,true]) {
  test('an exposed party '+(saved?'survives to raise its banner':'cannot raise the banner after a respawn'),()=>{
    const {m,mate,chains,advance,a} = board();
    chains.release(1,'hit');
    advance(21);
    expect(chains.banner).toBe('raising');
    expect(chains.bannerProgress).toBeGreaterThan(0);
    expect(a.post).toBeUndefined();
    if (!saved) {
      m.kill(mate);
      m.spawn(mate,'hq');
      mate.pos.set(-165,32,0);
    }
    advance(7);
    expect(chains.banner).toBe(saved?'secured':'lost');
    expect(!!a.post).toBe(saved);
  });
}

test('a pinned breaching arm halts the gate operation and resumes once released',()=>{
  const {m,chains,advance} = approach('F');
  advance(30);
  expect(m.dyn.reach?.isOpen('gate')).toBe(false);
  expect(chains.release(1,'hit')).toBe(true);
  advance(20);
  expect(m.dyn.reach?.isOpen('gate')).toBe(true);
});

test('the last wrist catch pauses the gears even for a deck rider, preserving work when freed',()=>{
  const {m,p,a,u,c,chains,advance} = approach('G');
  c.platforms.attach(p,u,'deck');
  advance(30);
  expect(a.holdProgress).toBeCloseTo(.45);
  expect(m.mode.verdict(m)).toBeNull();
  expect(chains.release(1,'hit')).toBe(true);
  advance(14);
  expect(a.complete).toBe(true);
  advance(6);
  expect(m.mode.verdict(m)?.winner).toBe(0);
});
