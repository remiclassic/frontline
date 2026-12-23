import { afterEach, describe, expect, it } from 'vitest';
import { PerspectiveCamera, Scene, type InstancedMesh } from 'three/webgpu';
import { WEAPONS } from '../src/config';
import { BattleFilm } from '../src/core/BattleFilm';
import { flagshipBattle } from '../src/core/Battlefields';
import { Effects } from '../src/render/Effects';
import type { GameRenderer } from '../src/render/Renderer';
import { siteObstacle } from '../src/sim/BuildSites';
import { cacheNear, takeCache, type FieldWeapon } from '../src/sim/FieldCaches';
import type { Match } from '../src/sim/Match';
import type { Soldier } from '../src/sim/Soldier';
import { match, seed, world } from './harness';

let active:Match;
afterEach(()=>active?.disposeBattleObjects());

function setup(){
  const w=world('valley');
  seed(223);
  const m=active=match(w,{teamSize:6,vehicles:false,events:false,weather:'clear'});
  m.deployPlayer('hq');
  const p=m.player;
  const equip=(id:FieldWeapon)=>{
    const c=m.caches.find(c=>c.id===id)!;
    p.pos.set(c.x,c.y,c.z);
    expect(takeCache(m,c)).toBe(true);
    return c;
  };
  const tower=m.dyn.shells.find(s=>s.kind==='tower' && s.x===-66)!;
  const house=m.dyn.shells.find(s=>s.kind==='house' && s.doors.length && s.panes.length)!;
  const hitPost=()=>{
    const post=tower.solids.find(c=>c.y0<=tower.y+.1)!;
    m.fireGun(p,post.x,tower.y+1.3,post.z-2,0,0,1);
  };
  return {m,p,tower,house,equip,hitPost};
}

describe('Field equipment',()=>{
  it('leaves an accessible cache on both supply aprons in the opening assault',()=>{
    const m=active=match(world('titans-reach'),flagshipBattle(true));
    m.deployPlayer('hq');
    expect(m.caches.map(c=>c.id)).toEqual(['emberwake','shatterbell']);
    for(const [i,c] of m.caches.entries()){
      const sector=m.objectives[i*2].def;
      expect(Math.hypot(sector.x-c.x,sector.z-c.z)).toBeLessThan(sector.r);
      expect(m.nav.isBlocked(c.x,c.z)).toBe(false);
      expect(m.col.resolveCircle({x:c.x,z:c.z},1.4,c.y,1.8)).toBe(false);
      m.player.pos.set(c.x+.8,c.y,c.z);
      expect(takeCache(m,c)).toBe(true);
    }
  });

  it('requires a clear approach, protects the issued kit and leaves one temporary slot',()=>{
    const {m,p,equip}=setup();
    const original=p.slots.slice(), c=m.caches.find(c=>c.id==='emberwake')!;
    expect(m.caches).toHaveLength(2);
    expect(takeCache(m,c)).toBe(false);
    p.pos.set(c.x-1.3,c.y,c.z);
    const wall=m.col.addBox(c.x-.7,c.z,.1,1,0,c.y,c.y+2);
    try{expect(cacheNear(m)).toBeUndefined();}finally{m.col.remove(wall);}
    p.reloadT=1; p.burstLeft=2;
    expect(takeCache(m,c)).toBe(true);
    expect([p.reloadT,p.burstLeft,p.cur,p.slot.ammo]).toEqual([0,0,original.length,80]);
    expect(siteObstacle(m,c.x,c.z,c.yaw)).toContain('field cache');
    expect(takeCache(m,c)).toBe(false);
    equip('shatterbell');
    expect(p.slots.slice(0,-1)).toEqual(original);
    p.slot.ammo=0;
    m.resupply(p);
    expect([p.slot.ammo,p.slot.reserve]).toEqual([0,0]);
    p.cooldown=0;
    m.update(1/60);
    expect(p.slots).toEqual(original);
    expect(p.cur).toBe(0);
    m.time=c.readyAt;
    equip('emberwake');
    p.equip();
    expect(p.slots.map(s=>s.def.id)).toEqual(original.map(s=>s.def.id));
  });

  it('stops each tongue at cover, hits a given foe once, respects range and avoids friendly damage',()=>{
    const {m,p,equip}=setup();
    equip('emberwake');
    const [a,b,far]=m.teams[1],friend=m.teams[0].find(s=>s!==p)!;
    const place=(s:Soldier,x:number,z:number)=>{s.pos.set(x,130,z);s.state='alive';s.vehicle=null;};
    place(p,0,0);place(a,5,0);place(b,8,.81);place(far,15,0);place(friend,3,0);
    const fire=()=>m.fireGun(p,0,131.22,0,1,0,0);
    const wall=m.col.addBox(3,0,.1,2,0,130,134);
    try{fire();}finally{m.col.remove(wall);}
    expect([a.hp,b.hp,friend.hp]).toEqual([100,100,100]);
    fire();
    expect([a.hp,b.hp,friend.hp,p.slot.ammo]).toEqual([90,90,100,78]);
    a.state=b.state='dead';
    fire();
    expect(far.hp).toBe(100);
    m.battle.friendlyFire=true;
    fire();
    expect(friend.hp).toBeLessThan(100);
  });

  it('draws a connected, time-limited stream and clears the effect on reset',()=>{
    const {m,p,equip}=setup();
    equip('emberwake');
    const scene=new Scene(),cam=new PerspectiveCamera();
    const fx=new Effects(scene,{ambientK:1,particleScale:1} as GameRenderer,[]);
    fx.bind(m);
    const jet=scene.getObjectByName('Emberwake stream') as InstancedMesh;
    m.fireGun(p,0,130,0,1,0,0);
    fx.update(1/60,cam,m);
    expect(jet.count).toBeGreaterThan(20);
    expect(jet.count).toBeLessThanOrEqual(jet.instanceMatrix.count);
    for(let i=0;i<12;i++)fx.update(1/60,cam,m);
    expect(jet.count).toBe(0);
    fx.clearFilm();
    expect(jet.count).toBe(0);
  });
});

describe('Building integrity and fire',()=>{
  it('takes only a small chip from a regular shot and survives the burn from a single heavy hit',()=>{
    const {m,p,tower,house,hitPost}=setup();
    const hp=m.destruction.remaining(tower);
    hitPost();
    expect(m.destruction.remaining(tower)).toBeLessThan(hp);
    expect(m.destruction.remaining(tower)).toBeGreaterThan(hp*.95);
    expect(tower.stage).toBe(0);
    expect(m.destruction.fires.size).toBe(0);
    m.destruction.blast(house.x,house.y+1,house.z,3,999,p);
    m.destruction.update(6);
    expect(house.stage).toBeGreaterThan(0);
    expect(house.stage).toBeLessThan(3);
    expect(m.destruction.fires.size).toBe(0);
  });

  it('heats up under sustained contact, burns after release, and dies down faster in rain',()=>{
    const {m,tower,hitPost,equip}=setup();
    equip('emberwake');
    hitPost();
    expect(m.destruction.fires.size).toBe(0);
    expect(m.destruction.remaining(tower)).toBe(275-14);
    for(let i=0;i<3;i++){m.time+=.1;hitPost();}
    expect(m.destruction.fires.has(tower)).toBe(true);
    const scene=new Scene(),cam=new PerspectiveCamera();
    cam.position.set(tower.x,tower.y+1,tower.z+10);
    const fx=new Effects(scene,{ambientK:1,particleScale:1} as GameRenderer,[]);
    fx.bind(m);
    fx.update(1/60,cam,m);
    const fire=scene.getObjectByName('Burning cover') as InstancedMesh;
    expect(fire.count).toBeGreaterThan(5);
    const before=m.destruction.remaining(tower);
    m.destruction.update(3);
    expect(m.destruction.remaining(tower)).toBeLessThan(before);
    expect(tower.stage).toBe(1);
    expect(m.destruction.fires.has(tower)).toBe(true);
    m.battle.weather='rain';hitPost();
    m.destruction.update(3);
    expect(m.destruction.fires.size).toBe(0);
    fx.update(1/60,cam,m);
    expect(fire.count).toBe(0);
    expect(tower.stage).toBeLessThan(3);
  });

  it('lets repeated siege pulses fell the watchtower and end a climb, then restores it for the next match',()=>{
    const {m,p,tower,hitPost,equip}=setup();
    equip('shatterbell');
    const ladder=tower.ladders[0],film=new BattleFilm(m);
    p.ladder=ladder;p.climbing=true;
    hitPost();
    expect(tower.stage).toBe(1);
    expect(m.destruction.remaining(tower)).toBe(110);
    expect(m.dyn.ladders).toContain(ladder);
    hitPost();
    expect(tower.stage).toBe(3);
    expect(p.climbing).toBe(false);
    expect(m.dyn.ladders).not.toContain(ladder);
    expect(tower.solids.every(c=>!m.col.all.includes(c))).toBe(true);
    expect(m.destruction.fires.size).toBe(0);
    m.time=1;film.record();
    expect(film.sample(0).shells[tower.id]).toBe(0);
    expect(film.sample(1).shells[tower.id]).toBe(3);
    m.disposeBattleObjects();
    const next=active=match(world('valley'),{teamSize:6});
    expect(tower.stage).toBe(0);
    expect(next.dyn.ladders).toContain(ladder);
    expect(tower.solids.every(c=>next.col.all.includes(c))).toBe(true);
    expect(next.caches.every(c=>c.readyAt===0)).toBe(true);
  });

  it('separates a local breach from a house collapse and honors disabled structural damage',()=>{
    const {m,p,house,tower,hitPost,equip}=setup();
    const rear=house.sections[0];
    m.damageSection(rear,3);
    expect(house.stage).toBe(0);
    const blast=()=>m.explode(house.x,house.y+1,house.z,6,230,p,'Test',false);
    blast();
    expect(house.stage).toBe(1);
    expect(m.destruction.fires.has(house)).toBe(true);
    blast();
    expect(house.stage).toBe(2);
    m.destruction.update(1.25);
    expect(house.stage).toBe(3);
    expect(house.room?.demolished).toBe(true);
    expect(house.doors.every(d=>d.broken&&!d.col)).toBe(true);
    expect(house.panes.every(d=>d.broken)).toBe(true);
    equip('emberwake');
    m.battle.destruction=false;
    for(let i=0;i<10;i++)hitPost();
    m.explode(tower.x,tower.y+1,tower.z,8,200,p,'Test',false);
    expect(m.destruction.remaining(tower)).toBe(275);
    expect(m.destruction.fires.has(tower)).toBe(false);
    expect(p.slot.ammo).toBe(WEAPONS.emberwake.mag-10);
  });
});
