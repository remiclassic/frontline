import { afterEach, describe, expect, test } from 'vitest';
import { Match } from '../src/sim/Match';
import { defaultFrontier, frontierBattle, OPERATIONS, regionsFor, type FrontierMode, type FrontierOrder } from '../src/sim/FrontierRules';
import { WATER_Y } from '../src/world/Layout';
import { cargoMass, cargoValue, GOODS } from '../src/core/FrontierGoods';
import { seed, world, run, sane } from './harness';

let active:Match;
function start(options:Partial<FrontierOrder>={},n=5241) {
  const order={...defaultFrontier,...options},w=world(order.map);
  seed(n);
  const m=active=new Match(w.terrain,w.col,w.nav,{playerClass:'rifleman',playerTeam:order.team,training:false,
    battle:{...frontierBattle(order),seed:n},frontier:order},w.builder.vehicleSpawns,w.builder.dyn);
  expect(m.deployPlayer('hq')).toBe(true);
  const f=m.frontier!,p=m.player;
  return {m,f,p,q:f.sites[4*p.team],hq:f.exits[4*p.team]};
}
afterEach(()=>active?.disposeBattleObjects());

describe('Wild Frontiers · expeditions',()=>{
  const cases={
    resource:['tusk',100],titan:['fragment',450],crystal:['amber',165],
    relic:['pearl',180],infestation:['silk',90],lost:['herbs',50],
    salvage:['parts',125],hold:['timber',5],siege:['bark',135],
    leviathan:['heart',3000],night:['hide',150],royal:['crystal',75]
  } as const;
  test.each(Object.keys(OPERATIONS) as FrontierMode[])('%s banks the right premium and finishes on the final ride',mode=>{
    const {m,f,p,hq}=start({mode,map:regionsFor(mode)[0]});
    m.ai.update=()=>{};f.wild.update=()=>{};f.wild.beasts.length=0;
    expect(f.contracts).toHaveLength(4);
    expect(f.exits.filter(e=>e.active)).toHaveLength(4);
    let dark=0;m.ev.on('nightfall',()=>dark++);
    if(mode==='night')expect(f.value({hide:1})).toBe(50);
    m.time=m.duration*.45;run(m,.25);
    expect(dark).toBe(Number(mode==='night'));
    const [key,points]=cases[mode];
    f.cargo(p)[key]=1;p.pos.copy(hq.pos);
    if(mode==='hold')f.keeps[0]=55;
    run(m,4.25);
    expect(f.banks[0]).toEqual({[key]:1});
    expect(f.scores).toEqual([points,0]);
    if(mode==='hold')expect(f.keeps[0]).toBe(63);
    if(mode==='royal'){
      Object.assign(f.cargo(p),{relic:1,fragment:1});run(m,4.3);
      expect(f.scores[0]).toBe(2225);
      f.cargo(p).relic=1;run(m,4.3);expect(f.scores[0]).toBe(2725);
    }
    m.time=m.duration-25;run(m,16);
    expect(f.exits.every(e=>e.active)).toBe(true);
    expect(f.extracted).toBe(true);
    expect(m.over).toBe(true);
    expect(m.winner).toBe(0);
    expect(f.xp).toBeGreaterThanOrEqual(25);
  },20000);
  test('both keeps can be lost even with a clear lead in banked value',()=>{
    const {f,m}=start({mode:'hold',map:'oakheart'});
    f.scores[0]=3000;f.keeps.fill(0);m.time=m.duration;
    expect(f.verdict()).toEqual({winner:-1,reason:'Both keeps fell'});
  });
  test('objective markers and extraction pads are dry and walkable on every region',()=>{
    for(const map of new Set([...regionsFor('resource'),...regionsFor('hold')])){
      const mode=regionsFor('hold').includes(map)?'hold':map==='coast'?'leviathan':'resource';
      const {m,f}=start({mode,map});
      for(const q of [...f.sites,...f.exits]){
        const {x,y,z}=q.pos;
        expect(y,map+' '+q.kind+' '+x+','+z).toBeGreaterThan(WATER_Y);
        expect(m.nav.isBlocked(x,z),map+' '+q.kind+' '+x+','+z).toBe(false);
      }
      m.disposeBattleObjects();
    }
  },45000);
});

describe('Wild Frontiers · shared expedition',()=>{
  test('harvest, interruption, cargo handoff and early extraction on either side',()=>{
    for(const team of [0,1]){
      const {m,f,p,q,hq}=start({team});
      m.ai.update=()=>{};
      f.wild.update=()=>{};
      p.pos.copy(q.pos);
      expect(f.interact(true)).toContain('Gather');
      run(m,.45);
      p.pos.copy(hq.pos);run(m,1);
      expect(f.load(p)).toBe(0);
      p.pos.copy(q.pos);f.interact(true);run(m,1.3);
      const value=f.load(p);
      expect(value).toBeGreaterThan(0);
      expect(cargoMass(f.cargo(p))).toBeLessThanOrEqual(f.capacity(p));
      expect(f.scores[team]).toBe(0);
      p.pos.copy(hq.pos);run(m,2);
      expect(f.progress(p)).toBeGreaterThan(0);
      p.pos.copy(q.pos);run(m,.1);
      expect(f.progress(p)).toBe(0);
      p.pos.copy(hq.pos);run(m,4.2);
      expect(f.personal).toBe(value);
      expect(f.scores[team]).toBeGreaterThanOrEqual(value);
      expect(f.load(p)).toBe(0);
      expect(f.interact(true)).toContain('final extraction');
      expect(f.phase).toBe(4);
      expect(f.evac).toBe(true);
      run(m,7);
      expect(m.over).toBe(false);
      p.pos.copy(q.pos);run(m,.1);expect(f.boarding).toBe(0);
      p.pos.copy(hq.pos);run(m,16);
      expect(m.over).toBe(true);expect(f.extracted).toBe(true);
      expect(m.winner).toBe(team);
      expect(f.xp).toBeGreaterThan(0);
      m.disposeBattleObjects();
    }
  });
  test('a rival stops the winch, and the deadline burns all unsecured loot',()=>{
    const {m,p,f,hq}=start();
    f.wild.update=()=>{};m.ai.update=()=>{};
    const enemy=m.teams[1][0];m.spawn(enemy,'hq');
    f.cargo(p).heart=1;p.kills=100;
    p.pos.copy(hq.pos);enemy.pos.copy(hq.pos);
    const enemyPad=f.exits[4];
    const courier=m.teams[1][1];m.spawn(courier,'hq');courier.pos.copy(enemyPad.pos);
    f.cargo(courier).timber=1;
    m.time=m.duration-8;run(m,9);
    expect(f.phase).toBe(4);
    expect(m.over).toBe(true);
    expect(m.winner).toBe(1);
    expect(f.scores).toEqual([0,GOODS.timber.value]);
    expect(f.extracted).toBe(false);expect(f.xp).toBe(0);
    expect(f.interact(true)).toBe('');
  });
  test('cargo follows the driver into transport, then spills at the wreck exactly once',()=>{
    const {m,p,f}=start();
    const rover=m.vehicles.find(v=>v.type==='rover'&&v.team===0)!;
    f.cargo(p).relic=2;
    expect(m.enterVehicle(p,rover)).toBe(true);
    expect(cargoMass(f.cargo(p))).toBe(0);
    expect(cargoMass(f.cargo(rover))).toBe(16);
    m.damageVehicle(rover,1e5,null);
    expect(cargoValue(f.cargo(rover))).toBe(0);
    expect(f.sites.filter(q=>q.kind==='drop'&&q.good==='relic').map(q=>q.count)).toEqual([2]);
    expect(f.scores).toEqual([0,0]);
  });
  test('the heart beacon follows the cargo through transport, recovery on a pad and delivery',()=>{
    const {m,f,p,hq}=start();
    f.wild.update=()=>{};m.ai.update=()=>{};
    const rover=m.vehicles.find(v=>v.type==='rover'&&v.team===0)!;
    f.personal=60;
    f.cargo(p).heart=1;
    expect(f.heartCarrier()).toBe(p);
    expect(m.enterVehicle(p,rover)).toBe(true);
    expect(f.heartCarrier()).toBe(rover);
    rover.pos.copy(hq.pos);
    m.exitVehicle(p);f.spill(rover);
    expect(f.heartCarrier()).toBeUndefined();
    p.pos.copy(hq.pos);
    expect(f.interact(true)).toContain('Gather');
    run(m,.5);expect(f.heartCarrier()).toBe(p);
    expect(f.evac).toBe(false);
    run(m,4.5);expect(f.heartCarrier()).toBeUndefined();
    expect(f.banks[0]).toEqual({heart:1});
  });
  test('deep-water salvage washes up on reachable shore',()=>{
    const {m,f,p}=start({mode:'leviathan',map:'coast'});
    p.pos.set(15,WATER_Y,282);f.cargo(p).fragment=2;f.spill(p);
    const {x,y,z}=f.sites.find(q=>q.kind==='drop'&&q.good==='fragment')!.pos;
    expect(y).toBeGreaterThan(WATER_Y);
    expect(m.nav.isBlocked(x,z)).toBe(false);
  });
  test('a fallen carrier leaves one recoverable pack, a downed ally keeps theirs',()=>{
    const {m,p,f,q}=start();p.pos.copy(q.pos);
    f.cargo(p).heart=1;
    m.damage(p,200,null);
    expect(p.state).toBe('down');
    expect(f.load(p)).toBe(1000);
    m.kill(p);m.kill(p);
    expect(f.load(p)).toBe(0);
    const drops=f.sites.filter(s=>s.good==='heart');
    expect(drops.length).toBe(1);
    m.spawn(p,'hq');p.pos.copy(drops[0].pos);
    f.interact(true);run(m,.55);
    expect(f.load(p)).toBe(1000);
    expect(drops[0].count).toBe(0);
  });
  test('AI on both sides extracts real goods without player help',()=>{
    const {m,f}=start({minutes:3});
    run(m,182);
    expect(sane(m)).toBe('');
    expect(m.over).toBe(true);
    expect(f.scores.every(s=>s>0)).toBe(true);
    expect(f.scores).toEqual(f.banks.map(cargoValue));
    expect(m.winner).toEqual(f.scores[0]===f.scores[1]?-1:f.scores[0]>f.scores[1]?0:1);
    expect(f.freight[0]+f.freight[1]).toBeGreaterThan(0);
  },30000);
});
