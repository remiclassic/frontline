import {expect, test, vi} from 'vitest';
import {cleanup, match, run, sane, seed, world} from './harness';
import {WEAPONS} from '../src/config';
import {fieldBattle} from '../src/core/Battlefields';
import {DEFAULT_MECH} from '../src/core/Mechs';
import {Match} from '../src/sim/Match';
import {mechEye} from '../src/sim/MechBay';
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

test('a scatter volley hitting the same enemy palm applies its combined damage once',()=>{
  const {m,c,p,done}=field('duel');
  try {
    const enemy=c.units[1], palm=enemy.palms[0], def=WEAPONS.downpour;
    p.slots[p.cur]={def,ammo:def.mag,reserve:def.reserve,mode:0};
    const hit=vi.spyOn(c,'hit');
    m.fireGun(p,palm.x,palm.y+10,palm.z,0,-1,0);
    expect(hit).toHaveBeenCalledTimes(1);
    expect(hit.mock.calls[0][1]).toBeCloseTo(def.dmg);
    expect(enemy.hp.left).toBeLessThan(100);
    expect(enemy.hp.right).toBe(100);
  } finally {done();}
});

test.each(['scout','assault','support','siege'] as const)('%s mech damages the Colossus once in a custom battle',frame=>{
  seed(897);
  const w=world('titans-reach');
  const battle={...fieldBattle(w.def.id,'breakthrough',true),vehicles:true};
  const m=new Match(w.terrain,w.col,w.nav,{battle,training:false,playerTeam:1,playerClass:'engineer',
    mech:{...DEFAULT_MECH,frame}},w.builder.vehicleSpawns,w.builder.dyn);
  try {
    const c=m.colossus!, enemy=c.units[0], palm=enemy.palms[0], p=m.player;
    m.spawn(p,'hq');
    expect(m.mechs!.deploy(p,{x:palm.x,z:palm.z+12,yaw:0})).toBe(true);
    const v=p.vehicle!;
    v.pos.y=palm.y-mechEye(v);
    v.turretPitch=0;
    const hit=vi.spyOn(c,'hit'), blast=vi.spyOn(c,'blast');
    expect(m.fireCannon(v,p)).toBe(true);
    expect(enemy.hp.left).toBeLessThan(100);
    expect(hit).toHaveBeenCalledTimes(frame==='siege'?0:1);
    expect(blast).toHaveBeenCalledTimes(frame==='siege'?1:0);
  } finally {cleanup(w,m);}
});

test('carriage motion never becomes a running stride or accumulated jump height',()=>{
  const {m,c,u,p,done}=field();
  try {
    const q=m.teams[0][1];m.spawn(q,'hq');
    const seats=c.platforms;
    u.active=true;
    const hand=u.palms[1];
    p.pos.copy(hand);q.pos.copy(hand);
    seats.attach(p,u,'palm');
    seats.attach(q,u,'palm');
    expect(q.pos.distanceTo(p.pos)).toBeGreaterThan(1);
    const phase=q.walkPhase;
    const offset=seats.riders.get(q)!;
    const local=[offset.x,offset.z];
    const dt=1/60;
    for(let i=0;i<180;i++) {
      q.gait.begin(q);
      u.yaw+=.008;
      hand.x+=.21;hand.y+=Math.sin(i*.03)*.23;
      seats.update(dt);
      q.gait.finish(q,dt);
      expect(q.gait.speed).toBe(0);
      expect(q.gait.vy).toBe(0);
      expect(q.walkPhase).toBe(phase);
      expect([offset.x,offset.z]).toEqual(local);
      p.crouch=i<25;
      p.prone=i>=25 && i<45;
      p.airborne=i>=60 && i<120;
      const jump=p.airborne?1.1*Math.sin(Math.PI*(i-60)/60):0;
      // A floor from a nearby roof must not become a permanent height bias.
      p.pos.y=hand.y+(p.airborne?jump:.25);
      c.constrain(p);
      expect(seats.floor(p)).toBeCloseTo(hand.y);
      expect(p.pos.y).toBeCloseTo(hand.y+jump);
    }
    q.gait.begin(q);
    hand.set(-620,32.12,0);
    seats.update(dt);
    expect(seats.disembark(q,hand)).toBe(true);
    q.gait.finish(q,dt);
    expect(q.gait.speed).toBe(0);
    expect(q.gait.vy).toBe(0);
    expect(seats.floor(q)).toBeUndefined();
    p.airborne=true;p.pos.y=hand.y+1.25;
    c.constrain(p);
    const y=p.pos.y;
    expect(seats.disembark(p,hand)).toBe(true);
    expect(p.airborne).toBe(true);
    expect(p.pos.y).toBeCloseTo(y);
    expect(c.riding(p)).toBe(false);
  } finally {done();}
});

test('deck transfers pass through the open rail and keep their lanes when another passenger falls',()=>{
  const {m,c,u,p,done}=field();
  try {
    const seats=c.platforms,q=m.teams[0][1];
    m.spawn(q,'hq');
    u.yaw=0;
    u.palms[1].copy(u.deck);u.palms[1].x+=17.5;u.palms[1].z-=13;
    seats.attach(q,u,'deck');
    seats.attach(p,u,'deck');
    p.pos.x-=5.6;p.pos.z+=14.5;
    c.constrain(p);
    const previous=p.pos.clone();
    let crossed=false;
    for(let i=0;i<=165;i++) {
      if(i===118) m.kill(q);
      seats.ramp(u,i/165,false,1);
      seats.update(.01);
      expect(seats.locked(p)).toBe(i<165);
      expect(p.pos.distanceTo(previous)).toBeLessThan(.5);
      expect(p.pos.y).toBeCloseTo(u.deck.y);
      const x=p.pos.x-u.deck.x;
      if(x>7 && x<12) {
        crossed=true;
        expect(Math.abs(p.pos.z-u.deck.z+13)).toBeLessThan(1.65);
      }
      previous.copy(p.pos);
    }
    expect(crossed).toBe(true);
    expect(c.riding(q)).toBe(false);
    expect(seats.riders.get(p)?.surface).toBe('palm');
    expect(p.pos.distanceTo(u.palms[1])).toBeLessThan(4);
  } finally {done();}
});

test('an obstructed ladder returns the soldier to the deck and a fresh deployment clears the attachment',()=>{
  const {m,c,u,p,done}=field();
  const seats=c.platforms;
  const cells=m.nav.addDynamic(u.ladder.x,u.ladder.z,9,9,0);
  try {
    seats.attach(p,u,'deck');
    seats.attach(p,u,'ladder');
    expect(seats.locked(p)).toBe(true);
    const start=p.pos.clone();
    for(let i=0;i<210;i++) {
      seats.update(.05);
      expect(p.pos.distanceTo(start)).toBeLessThan(1);
      expect(p.pos.y).toBeCloseTo(seats.floor(p)!);
      start.copy(p.pos);
    }
    expect(seats.locked(p)).toBe(false);
    expect(seats.riders.get(p)?.surface).toBe('deck');
    m.kill(p);
    expect(m.spawn(p,'hq')).toBe(true);
    const fresh=p.pos.clone();
    seats.update(.05);
    expect(p.pos.distanceTo(fresh)).toBe(0);
    expect(seats.floor(p)).toBeUndefined();
  } finally {m.nav.removeDynamic(cells);done();}
});
