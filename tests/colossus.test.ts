import {expect, test} from 'vitest';
import {cleanup, match, run, sane, seed, world} from './harness';
import type {Match} from '../src/sim/Match';
import {PARTS} from '../src/sim/Colossus';

function field(mode:'breakthrough'|'duel'='breakthrough') {
  seed(897);
  const w=world('titans-reach');
  const m=match(w,{mode,vehicles:false,events:false,teamSize:12},{cls:'engineer'});
  m.spawn(m.player,'hq');
  const c=m.colossus!, u=c.units[0];
  return {w,m,c,u,p:m.player,done:()=>cleanup(w,m)};
}

/** Run only the support system so that combat and respawns cannot disturb
 * the deliberately placed passengers and blocked routes in these checks. */
function advance(m:Match,seconds:number,until?:()=>boolean) {
  const dt=.05;
  for(let step=0;step<seconds/dt && !until?.();step++) {
    m.time+=dt;
    m.colossus!.update(dt);
  }
  expect(sane(m)).toBe('');
}

test('an escorted front unlocks real routes, then resets the bridge and both obstructions',()=>{
  const {m,c,u,p,done}=field();
  try {
    expect(c.ready(0,0)).toBe(false);
    const works=m.dyn.reach!;
    const helper=m.teams[0][1];
    m.spawn(helper,'hq');
    for(const o of m.objectives) {
      const id=o.def.id;
      if(id==='C'||id==='E') {
        helper.pos.set(id==='C'?-243:188,32,0);
      } else helper.pos.set(o.def.x,m.terrain.heightAt(o.def.x,o.def.z),o.def.z);
      p.pos.copy(helper.pos); p.pos.z+=10;
      advance(m,90,()=>c.ready(0,o.idx)&&!u.trip);
      expect(c.ready(0,o.idx),id+' '+u.state).toBe(true);
      if(id==='C') {
        expect(works.isOpen('bridge')).toBe(true);
        expect(m.groundAt(-205,0,32.2)).toBeCloseTo(32.2);
        expect(m.nav.isBlocked(-205,0)).toBe(false);
      }
      if(id==='D') expect(works.isOpen('city')).toBe(true);
      if(id==='E') {
        expect(u.lifted).toBe(true);
        expect(helper.pos.y).toBeGreaterThan(53);
        expect(helper.pos.x).toBeGreaterThan(215);
      }
      if(id==='F') expect(works.isOpen('gate')).toBe(true);
      o.owner=0;
    }
    expect(u.transported).toBeGreaterThanOrEqual(2);
  } finally {done();}
  const again=field();
  try {
    expect(again.u.active).toBe(false);
    for(const key of ['bridge','gate','city'] as const) expect(again.m.dyn.reach!.isOpen(key)).toBe(false);
    expect(again.m.nav.isBlocked(-205,0)).toBe(true);
    expect(again.m.nav.isBlocked(380,0)).toBe(true);
  } finally {again.done();}
});

test('simultaneous requests share a palm, preserve walking and gun state, then release to navigable ground',()=>{
  const {m,c,u,p,done}=field();
  try {
    const q=m.teams[0][1]; m.spawn(q,'hq');
    advance(m,8);
    p.pos.set(-620,32,0);
    q.pos.set(-619,32,1);
    expect(c.command(p,'pickup')).toBe(true);
    expect(c.command(q,'pickup')).toBe(false);
    advance(m,20,()=>u.trip?.phase==='carry');
    expect(c.riding(q)).toBe(true);
    expect(c.riding(p)).toBe(true);
    const hand=u.palms[u.trip!.hand];
    expect(c.command(p,'hold')).toBe(false);
    const offset=p.pos.clone().sub(hand);
    p.crouch=true;
    const ammo=p.slot.ammo;
    m.fireGun(p,p.pos.x,p.pos.y+p.eye,p.pos.z,0,1,0);
    expect(p.slot.ammo).toBe(ammo-1);
    advance(m,1.75);
    expect(p.crouch).toBe(true);
    expect(p.pos.clone().sub(hand).distanceTo(offset)).toBeLessThan(.02);
    expect(m.infantryFloor(p)).toBeCloseTo(hand.y);
    p.pos.x+=28;c.constrain(p);
    expect(hand.distanceTo(p.pos)).toBeLessThan(6);
    u.hp.right=0;
    const pad=u.trip!.to;
    const obstruction=m.col.addBox(pad.x,pad.z,3,3,0,pad.y,pad.y+4,0);
    try {
      advance(m,15,()=>!u.trip);
      expect(p.pos.distanceTo(pad)).toBeGreaterThan(3);
      expect(q.pos.distanceTo(pad)).toBeGreaterThan(3);
    } finally {m.col.remove(obstruction);}
    for(const s of [q,p]) {
      expect(c.riding(s)).toBe(false);
      expect(s.pos.y).toBeCloseTo(m.terrain.heightAt(s.pos.x,s.pos.z));
      expect(m.nav.isBlocked(s.pos.x,s.pos.z)).toBe(false);
    }
    expect(u.transported).toBe(2);
    expect(p.score).toBeGreaterThan(0);
  } finally {done();}
});

test('infantry can join a lift already called by an autonomous squad',()=>{
  const {m,c,u,p,done}=field();
  try {
    const mate=m.teams[0][1];m.spawn(mate,'hq');
    for(const o of m.objectives.slice(0,4)) o.owner=0;
    u.pos.set(168,32,-12);
    p.pos.set(188,32,2);
    mate.pos.set(188,32,0);
    advance(m,12,()=>u.trip?.phase==='board');
    expect(c.interaction(p)).toBe('Board lowered hand');
    expect(c.interact(p)).toBe(true);
    expect(c.riding(p)).toBe(true);
    advance(m,12,()=>!u.trip);
    expect(u.transported).toBe(2);
    expect(p.pos.y).toBeGreaterThan(55);
  } finally {done();}
});

test('ramp transfers, cover station, armor climb and emergency recovery preserve crew state',()=>{
  const {m,c,u,p,done}=field();
  try {
    advance(m,8);
    expect(c.command(p,'ramp')).toBe(true);
    advance(m,30,()=>!u.trip);
    expect(c.platforms.riders.get(p)?.surface).toBe('deck');
    expect(c.command(p,'cover')).toBe(true);
    expect(c.protect(p)).toBeLessThan(1);
    expect(p.pos.y).toBeCloseTo(u.deck.y);
    expect(c.command(p,'ramp')).toBe(true);
    advance(m,20,()=>!u.trip);
    expect(c.riding(p)).toBe(false);
    p.pos.copy(u.ladder);
    expect(c.interact(p)).toBe(true);
    advance(m,5.3);
    expect(p.pos.y).toBeCloseTo(u.deck.y);
    expect(c.interact(p)).toBe(true);
    advance(m,5.3);
    expect(c.riding(p)).toBe(false);
    p.state='down';p.downT=15;
    expect(c.command(p,'evac')).toBe(true);
    advance(m,30,()=>!u.trip);
    expect(p.state).toBe('alive');
    expect(u.rescued).toBe(1);
  } finally {done();}
});

test('deck towers share power, protect riders and reveal only nearby enemies',()=>{
  const {m,c,u,p,done}=field();
  try {
    advance(m,8);
    const near=m.teams[1][0],far=m.teams[1][1];
    m.spawn(near,'hq'); m.spawn(far,'hq');
    near.pos.copy(u.pos);near.pos.x+=22;
    far.pos.copy(u.pos);far.pos.x+=80;
    c.platforms.attach(p,u,'deck');
    const r=c.platforms.riders.get(p)!;
    r.x=-5;r.z=-6;
    const charge=u.power;
    expect(c.interaction(p)).toContain('ward pulse');
    expect(c.interact(p)).toBe(true);
    expect(u.power).toBeCloseTo(charge-12);
    expect(c.protect(p)).toBeLessThan(1);
    expect(near.spottedT).toBe(m.time);
    expect(near.suppress).toBeGreaterThan(0);
    expect(far.spottedT).not.toBe(m.time);
    r.x=5;
    expect(c.interact(p)).toBe(false);
    m.time+=19;
    expect(c.interaction(p)).toContain('ward pulse');
    u.hp.shield=0;
    expect(c.interact(p)).toBe(false);
  }finally{done();}
});

test('a casualty is protected through docking but an unattended deck cannot halt the medical clock forever',()=>{
  const {m,c,u,p,done}=field();
  try {
    advance(m,8);
    expect(c.command(p,'ramp')).toBe(true);
    advance(m,20,()=>u.trip?.phase==='carry');
    expect(c.platforms.riders.get(p)?.surface).toBe('palm');
    m.damage(p,200,null);
    p.downT=1;
    const firstAid=p.stabT=m.time+2;
    run(m,.5);
    expect(p.stabT).toBe(firstAid);
    run(m,4.5);
    expect(u.trip?.phase).toBe('dock');
    expect(p.downT).toBe(1);
    run(m,.9);
    expect(c.platforms.riders.get(p)?.surface).toBe('deck');
    expect(p.state).toBe('down');
    run(m,2);
    expect(p.state).toBe('dead');
    expect(c.riding(p)).toBe(false);
  } finally {done();}
});

test('damage is localized, enemy disruption has a cooldown, and recovery cannot permanently stop a match',()=>{
  const {m,c,u,p,done}=field('duel');
  try {
    const foe=m.teams[1][1];m.spawn(foe,'hq');
    advance(m,8);
    p.pos.copy(u.pos);foe.pos.copy(u.pos);
    expect(c.command(foe,'sabotage')).toBe(true);
    expect(c.command(foe,'sabotage')).toBe(false);
    expect(u.hp.drive).toBeLessThan(100);
    const before=u.hp.drive;
    expect(c.repair(p,1)).toBe(true);
    expect(u.hp.drive).toBeGreaterThan(before);
    const palm=u.palms[0];
    const hit=m.trace(1,palm.x,palm.y+10,palm.z,0,-1,0,12,null);
    expect(hit.type).toBe('colossus');
    expect(PARTS[hit.part]).toBe('left');
    c.hit(hit.part,2000,foe);
    expect(u.hp.left).toBe(0);
    expect(u.hp.right).toBe(100);
    expect(c.units[1].hp.left).toBe(100);
    u.hp.core=0;
    advance(m,2);
    expect(u.kneel).toBeGreaterThan(.6);
    advance(m,10);
    expect(u.hp.core).toBeGreaterThan(19);
    expect(u.hp.left).toBeGreaterThan(19);
    expect(u.kneel).toBeLessThan(.2);
  } finally {done();}
});
