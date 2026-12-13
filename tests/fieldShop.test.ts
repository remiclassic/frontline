import { describe, expect, test } from 'vitest';
import { CLASS_IDS, DEFAULT_BATTLE, MODE_IDS, WEAPONS, type ClassId } from '../src/config';
import { EventBus } from '../src/core/Events';
import { classKits, kitFor, setKitItem } from '../src/core/Kits';
import { FieldShop } from '../src/sim/FieldShop';
import { defaultFrontier, frontierBattle } from '../src/sim/FrontierRules';
import { Match, type MatchOpts } from '../src/sim/Match';
import { Soldier } from '../src/sim/Soldier';
import { cleanup, run, seed, world } from './harness';

const soldier=(id=1,cls:ClassId='medic',team=0)=>{
  const p=new Soldier(id,'Fox '+id,team,cls);
  p.state='alive';
  p.spawnCount=1;
  return p;
};

describe('match credits',()=>{
  test('rewards elapsed play, fractional support scores and team objectives without paying twice',()=>{
    const p=soldier(), events=new EventBus(), shop=new FieldShop(p,false,events);
    expect(shop.credits).toBe(300);
    for(let i=0;i<60;i++) shop.tick(1/60);
    expect(shop.credits).toBe(301);
    p.state='down';
    shop.tick(20);
    p.state='dead';
    shop.tick(20);
    expect(shop.credits).toBe(301);
    p.state='alive';
    for(let i=0;i<20;i++){ p.score+=.2; shop.tick(0); }
    expect(shop.credits).toBe(303);
    p.captures++; p.revives++; p.eventsDone++; p.built++;
    shop.tick(0);
    expect(shop.credits).toBe(303+35+30+50+20);
    p.score-=100;
    shop.tick(0);
    p.score+=100;
    shop.tick(0);
    shop.tick(-1);
    shop.tick(Infinity);
    events.emit('scenarioGoal',{team:1});
    expect(shop.credits).toBe(438);
    events.emit('scenarioGoal',{team:0});
    expect(shop.credits).toBe(488);
    expect(p.kills).toBe(0);
  });

  test('awards one assist per recent contribution and ignores stale, friendly or self events',()=>{
    const p=soldier(), mate=soldier(2), other=soldier(3,'medic',1);
    const events=new EventBus(), shop=new FieldShop(p,false,events);
    const contribute=(target=other)=>events.emit('hurt',{target,attacker:p,amount:1});
    const finish=(target=other,attacker=mate)=>events.emit('kill',{target,attacker});
    contribute(); contribute(); finish(); finish();
    expect(shop.credits).toBe(335);
    contribute(); finish(other,p);
    contribute(mate); finish(mate);
    contribute(); other.spawnCount++; finish();
    contribute(); shop.tick(11); finish();
    expect(shop.assists).toBe(1);
    expect(shop.credits).toBe(346);
  });

  test('hunt and frontier activities pay, but picking up the same cargo never duplicates credits',()=>{
    const events=new EventBus(), shop=new FieldShop(soldier(),true,events);
    const site={kind:'tree'};
    events.emit('wildPickup',site); events.emit('wildPickup',site);
    events.emit('wildPickup',{kind:'drop'});
    events.emit('beastBreak',{});
    expect(shop.credits).toBe(345);
  });
});

describe('field inventory',()=>{
  test('limits offers to valid primary options with additional hunt choices only in expeditions',()=>{
    const p=soldier(), shop=new FieldShop(p);
    const offers=shop.offers();
    expect(offers.filter(o=>o.issued && o.equipped && o.owned)).toHaveLength(1);
    expect(offers.some(o=>!o.owned && o.price<=shop.credits)).toBe(true);
    expect(offers.every(o=>Number.isInteger(o.price) && o.price>0)).toBe(true);
    for(const id of ['__proto__','bogus','pistol','medkit','sabre','stormwing','starfall']) {
      expect(shop.buy(id)).toBeTruthy();
    }
    expect(shop.credits).toBe(300);
    expect(shop.equipped).toBe(shop.issued);
    const hunt=new FieldShop(soldier(),true);
    expect(hunt.buy('stormwing')).toBeUndefined();
    expect(hunt.equipped).toBe('stormwing');
    expect(hunt.credits).toBe(0);
  });

  test('cycles paid and issued supplies without generating a refill, including during a pending action',()=>{
    const p=soldier(), shop=new FieldShop(p);
    const issued=p.slots[0];
    issued.ammo=3; issued.reserve=4;
    p.cur=2; p.reloadT=.9; p.cooldown=.8; p.burstLeft=2;
    expect(shop.buy('pipit')).toBeUndefined();
    expect(p.cur).toBe(0);
    expect([p.reloadT,p.cooldown,p.burstLeft]).toEqual([0,.8,0]);
    expect(shop.credits).toBe(120);
    p.slot.ammo=0; p.slot.reserve=0; p.slot.mode=1;
    expect(shop.upgrade()).toBeUndefined();
    expect(shop.credits).toBe(0);
    for(let i=0;i<4;i++){
      expect(shop.buy(shop.issued)).toBeUndefined();
      expect(p.slot).toBe(issued);
      expect([p.slot.ammo,p.slot.reserve]).toEqual([3,4]);
      expect(shop.buy('pipit')).toBeUndefined();
      shop.buy('pipit');
      shop.spawn();
      expect([p.slot.ammo,p.slot.reserve,p.slot.mode]).toEqual([0,0,1]);
      expect(shop.level).toBe(1);
    }
    p.equip(); shop.spawn();
    expect(shop.level).toBe(1);
    expect(p.slot.ammo).toBe(WEAPONS.pipit.mag);
    expect(p.slot.reserve).toBe(WEAPONS.pipit.reserve);
  });

  test('three tiers derive from the original item and never change another player or match',()=>{
    const p=soldier(), ally=soldier(2), shop=new FieldShop(p);
    const base=WEAPONS[shop.issued], before=structuredClone(base);
    p.slot.ammo=1; p.slot.reserve=2;
    p.score=720; shop.tick(0);
    expect(shop.credits).toBe(660);
    for(const [index,cost] of [120,220,320].entries()) {
      expect(shop.upgradeCost).toBe(cost);
      expect(shop.upgrade()).toBeUndefined();
      expect(shop.level).toBe(index+1);
      expect(p.slot.def.reload).toBeCloseTo(before.reload*(1-.08*shop.level));
      expect(p.slot.def.recoil).toBeCloseTo(before.recoil*(1-.08*shop.level));
      expect([p.slot.ammo,p.slot.reserve]).toEqual([1,2]);
      expect(p.slot.def.modes).not.toBe(base.modes);
      expect(base).toEqual(before);
      expect(ally.slot.def).toBe(base);
    }
    expect(shop.upgradeCost).toBeNull();
    expect(shop.upgrade()).toBeTruthy();
    expect(shop.credits).toBe(0);
    p.equip(); shop.spawn();
    expect(p.slot.def.reload).toBeCloseTo(before.reload*.76);
    const next=new FieldShop(soldier());
    expect([next.credits,next.level]).toEqual([300,0]);
  });

  test('preview and respawn preserve custom hunt choices and all role tools, without editing saved kits',()=>{
    const p=soldier();
    p.state='dead';
    const shop=new FieldShop(p,true);
    const kit=setKitItem('engineer',kitFor('engineer','technician'),'hunt','stormwing')!;
    shop.preview('engineer',kit.id);
    expect(shop.issued).toBe('stormwing');
    expect(shop.upgrade()).toBeUndefined();
    expect(p.kit).toBe('standard');
    expect(p.cls).toBe('medic');
    p.cls='engineer'; p.kit=kit.id; p.equip(true); shop.spawn();
    expect(p.slot.def.id).toBe('stormwing');
    expect(shop.level).toBe(1);
    expect(shop.buy('pipit')).toBeUndefined();
    for(const cls of CLASS_IDS) for(const preset of classKits(cls)){
      p.cls=cls; p.kit=preset.id; p.equip(true);
      const tools=p.slots.slice(1);
      shop.spawn();
      expect(p.slots[0].def.id).toBe('pipit');
      expect(p.kit).toBe(preset.id);
      expect(p.slots.slice(1)).toEqual(tools);
      expect([p.bandages,p.smokes]).toEqual([preset.dressings,preset.smoke]);
    }
    p.cls='engineer'; p.kit=kit.id; p.equip(true); shop.spawn();
    expect(shop.buy('stormwing')).toBeUndefined();
    expect(shop.level).toBe(1);
    expect(p.slots.map(s=>s.def.id)).toEqual(['stormwing','ammo','repair','sandbag']);
  });

  test('respects a reserved mission slot and restores the purchase at the next normal deployment',()=>{
    const p=soldier(), shop=new FieldShop(p);
    shop.buy('pipit');
    p.equip();
    p.slots[0].def=WEAPONS.optic;
    shop.spawn();
    expect(shop.upgrade()).toBeTruthy();
    expect(shop.buy('pipit')).toBeTruthy();
    expect(p.slot.def).toBe(WEAPONS.optic);
    expect(shop.credits).toBe(120);
    p.equip(); shop.spawn();
    expect(p.slot.def.id).toBe('pipit');
  });

  test('control follows paid inventory and leaves the prior character and their score alone',()=>{
    const p=soldier(), next=soldier(2,'engineer'), events=new EventBus(), shop=new FieldShop(p,false,events);
    const original=p.slot, other=next.slot;
    original.ammo=2; other.ammo=5;
    next.score=940; next.captures=3;
    p.score=100;
    shop.buy('pipit'); shop.upgrade();
    p.slot.ammo=7; p.slot.reserve=9;
    events.emit('control',{old:p,player:next});
    shop.tick(0);
    expect(shop.credits).toBe(50);
    expect(p.slot).toBe(original);
    expect(p.slot.ammo).toBe(2);
    expect(next.slot.def.id).toBe('pipit');
    expect([next.slot.ammo,next.slot.reserve,shop.level]).toEqual([7,9,1]);
    next.slot.ammo=1; next.score+=30;
    p.score+=400;
    shop.setPlayer(p);
    shop.setPlayer(p);
    shop.tick(0);
    expect(shop.credits).toBe(65);
    expect(next.slot).toBe(other);
    expect(next.slot.ammo).toBe(5);
    expect(p.slot.ammo).toBe(1);
    expect(shop.issued).toBe(original.def.id);
  });
});

describe('shop in live matches',()=>{
  const modes=[...MODE_IDS,'training','hunt','expedition'] as const;
  test.each(modes)('%s starts fresh, equips the deployment purchase and pauses awards in the shop',mode=>{
    const w=world('valley');
    const opts:MatchOpts={
      playerTeam:0, playerClass:'medic', training:mode==='training',
      battle:{...DEFAULT_BATTLE,mode:mode==='training'||mode==='hunt'||mode==='expedition' ? 'conquest' : mode},
    };
    if(mode==='hunt') opts.hunt='thornback';
    if(mode==='expedition') {
      opts.frontier={...defaultFrontier};
      opts.battle=frontierBattle(opts.frontier);
    }
    const random=Math.random;
    seed(106);
    let m:Match | undefined;
    try {
      m=new Match(w.terrain,w.col,w.nav,opts,w.builder.vehicleSpawns,w.builder.dyn);
      const {shop,player}=m;
      expect(shop.credits).toBe(300);
      expect(shop.offers().some(item=>item.family==='hunt')).toBe(mode==='hunt'||mode==='expedition');
      shop.preview('medic','standard');
      expect(shop.buy('pipit')).toBeUndefined();
      expect(shop.upgrade()).toBeUndefined();
      expect(m.spawn(player,'hq')).toBe(true);
      expect(player.slots[0].def.id).toBe('pipit');
      expect(player.slots[2].def.id).toBe('medkit');
      expect(shop.level).toBe(1);
      expect(shop.credits).toBe(0);
      m.shopping=true;
      run(m,2);
      expect(shop.credits).toBe(0);
      m.shopping=false;
      run(m,1.5);
      if(m.drop?.active) expect(shop.credits).toBe(0);
      else expect(shop.credits).toBeGreaterThanOrEqual(1);
    } finally {
      Math.random=random;
      if(m) cleanup(w,m);
    }
  });
});
