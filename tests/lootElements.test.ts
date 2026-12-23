import { expect, onTestFinished, test, vi } from 'vitest';
import { DEFAULT_BATTLE } from '../src/config';
import { buildStats } from '../src/loot/Build';
import { canRoll, MAKERS, scoreOf, statCap, validItem, type Stat } from '../src/loot/Catalog';
import { equipLoot } from '../src/loot/Effects';
import { acquire, applyAction, roll } from '../src/loot/Economy';
import { decodeProfile, newProfile, validProfile } from '../src/loot/Store';
import type { Profile } from '../src/loot/Types';
import { PARTS } from '../src/sim/Colossus';
import { Match } from '../src/sim/Match';
import { cleanup, match, world } from './harness';

/** Fix the relevant rolls at their actual tier caps. The maker, slot, set,
 * extras and ownership still go through the live catalogue and store. */
function fit(p:Profile,baseId:string,...stats:Stat[]) {
  for(let seed=1;seed<100;seed++){
    const item=roll(p,'Workshop','drop',{baseId,seed,rarity:stats.length===4?5:stats.length});
    if(!stats.every(s=>canRoll(item,s)))continue;
    item.affixes=stats.map(stat=>({stat,value:statCap(item,stat)}));
    item.score=scoreOf(item);
    acquire(p,item);
    applyAction(p,item.kind==='mod'?{type:'install',id:item.id,weapon:p.equipped.primary!}:{type:'equip',id:item.id});
    expect(validProfile(p)).toBe(true);
    return item;
  }
  throw Error('No compatible maker');
}
function deploy(p:Profile,competitive=false,hunt=false){
  const w=world('valley');
  const m=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'rifleman',training:false,
    hunt:hunt?'thornback':undefined,battle:{...DEFAULT_BATTLE,map:'valley',teamSize:8,events:false}
  },w.builder.vehicleSpawns,w.builder.dyn);
  onTestFinished(()=>cleanup(w,m));
  equipLoot(m,p,competitive);
  expect(m.deployPlayer('hq')).toBe(true);
  return m;
}
function forceChance(value:number) {
  const random=vi.spyOn(Math,'random').mockReturnValue(value);
  onTestFinished(()=>random.mockRestore());
}

test('Rare gear inherits one maker affinity, compatible cells combine elements without rewriting old rolls',()=>{
  const p=newProfile('elements');
  const before=structuredClone(p.items);
  const weapon=fit(p,'rifle','ember','critPower','penetration','crit');
  fit(p,'module','frost','armorDamage','shieldDamage');
  expect(MAKERS[weapon.maker].element).toBe('ember');
  expect(canRoll(weapon,'shock')).toBe(false);
  expect(canRoll(before[0],'ember')).toBe(false);
  expect(validItem({...weapon,affixes:[{stat:'shock',value:1},...weapon.affixes.slice(1)]})).toBe(false);
  const stats=buildStats(p);
  expect(stats.ember*stats.frost).toBeGreaterThan(0);
  expect(buildStats(p,{weapon:null}).frost).toBe(0);
  const old=fit(p,'mask','stamina','shield');
  old.calibrated=0;
  expect(decodeProfile(JSON.stringify(p))).toEqual(p);
  expect(p.items.slice(0,before.length)).toEqual(before);
});

test.each(['ember','frost','shock'] as const)('a rolled %s rifle triggers combat visuals through normal soldier damage',element=>{
  const p=newProfile('field-magic');
  for(let seed=1;seed<=500;seed++){
    const item=roll(p,'Workshop','rifle-'+seed,{baseId:'rifle',rarity:2,seed});
    if(!item.affixes.some(a=>a.stat===element))continue;
    acquire(p,item);
    applyAction(p,{type:'equip',id:item.id});
    break;
  }
  const m=deploy(p),enemy=m.teams[1][0];
  expect(m.loot!.held[element]).toBeGreaterThan(0);
  m.spawn(enemy,'hq');
  const impacts:string[]=[];
  m.ev.on('elementImpact',e=>{if(e.target===enemy)impacts.push(e.element);});
  forceChance(element==='ember'?.99:0);
  const speed=enemy.classSpeed,hp=enemy.hp;
  m.hitSoldier(m.player,enemy,10,false);
  const first=hp-enemy.hp;
  expect(first).toBeGreaterThan(0);
  if(element==='shock'){
    expect(impacts).toEqual(['shock']);
    expect(enemy.suppress).toBeGreaterThan(0);
    expect(m.marks.find(mark=>mark.soldier===enemy)?.life).toBe(4);
    const marker=m.addMark(m.player.team,'infantry',0,0,0,m.player.name,'Echo',6,enemy);
    m.time+=1;
    m.hitSoldier(m.player,enemy,5,false);
    expect(marker.t0+marker.life-m.time).toBeCloseTo(5);
    m.time+=2;
    m.hitSoldier(m.player,enemy,5,false);
    expect(marker.t0+marker.life-m.time).toBeCloseTo(4);
  }else if(element==='frost'){
    expect(impacts).toEqual(['frost']);
    expect(enemy.classSpeed).toBeCloseTo(speed*.55);
  }else{
    m.hitSoldier(m.player,enemy,10,false);
    expect(impacts).toEqual(['ember','scorch']);
    expect(hp-enemy.hp).toBeGreaterThan(2*first);
  }
});

test('ember follows only confirmed hits on the same life, frost respects longer snares and critical power scales crits',()=>{
  const p=newProfile('ember');
  fit(p,'rifle','ember','crit','critPower');
  fit(p,'module','frost','armorDamage');
  const m=deploy(p), a=m.player, enemy=m.teams[1][0], loot=m.loot!, stats=loot.held;
  m.spawn(enemy,'hq');
  forceChance(0);
  const crit=1.5+stats.critPower/100;
  const strike=()=>loot.strike(false,false,enemy);
  const hit={attacker:a,target:enemy,damaging:true,killed:false};
  m.ev.emit('hit',{...hit,damaging:false});
  m.ev.emit('hit',{...hit,attacker:m.squad[1]});
  m.ev.emit('hit',{...hit,target:m.squad[1]});
  expect(strike()).toBeCloseTo(crit);
  expect([enemy.taggedFor,m.squad[1].taggedFor]).toEqual([0,0]);
  m.ev.emit('hit',hit);
  expect(enemy.taggedFor).toBe(2);
  expect(strike()).toBeCloseTo(crit*(1+stats.ember/100));
  enemy.taggedFor=6;
  m.time+=2;
  m.ev.emit('hit',hit);
  expect(enemy.taggedFor).toBe(6);
  m.time+=2;
  expect(strike()).toBeGreaterThan(crit);
  m.time+=1;
  expect(strike()).toBeCloseTo(crit);
  m.ev.emit('hit',hit);
  enemy.spawnCount++;
  expect(strike()).toBeCloseTo(crit);
});

test('shock suppresses and marks enemies and competitive deployment disables all RPG effects',()=>{
  const p=newProfile('shock');
  fit(p,'rifle','shock','penetration');
  fit(p,'pack','carry','reserve');
  const active=deploy(p), fair=deploy(p,true);
  forceChance(0);
  for(const m of [active,fair]){
    const enemy=m.teams[1][0];
    enemy.state='alive';
    m.ev.emit('hit',{attacker:m.player,target:enemy,damaging:true,killed:false});
    expect(enemy.suppress>0).toBe(m===active);
    expect(m.marks.some(t=>t.soldier===enemy&&t.life===4)).toBe(m===active);
    expect(m.loot!.plating()>1).toBe(m===active);
    expect(m.loot!.base.carry>0).toBe(m===active);
  }
});

test('health applies after shields and wildlife resistance applies only to hazards',()=>{
  const p=newProfile('health');
  fit(p,'mask','environment','shield');
  fit(p,'legs','health','stamina');
  const m=deploy(p), loot=m.loot!, stats=loot.base;
  const hit=40*(1-stats.armor/100), life=1+stats.health/100;
  const initial=loot.shield;
  m.damage(m.player,40,null);
  expect(m.player.hp).toBeCloseTo(100-(hit*(1-stats.environment/100)-initial)/life);
  expect(loot.shield).toBe(0);
  expect(loot.absorb(m.player,40)).toBeCloseTo(hit/life);
});

test('plated hits in a hunt include penetration, with direct frost distinct from blast damage',()=>{
  const p=newProfile('plate');
  fit(p,'rifle','armorDamage','penetration','frost');
  const m=deploy(p,false,true), b=m.hunt!, stats=m.loot!.held;
  forceChance(0);
  b.hit(m.player,1,-1,false);
  expect(b.snaredUntil).toBe(0);
  const health=b.hp;
  b.hit(m.player,10,0);
  const factor=(1+stats.beast/100)*(stats.crit?1.5:1);
  expect(b.hp).toBeCloseTo(health-10*.55*factor*(1+(stats.armorDamage+stats.penetration)/100));
  expect(b.snaredUntil).toBe(m.time+2);
});

test('the Colossus resolves shield and armor separately and grants protection to nearby defenders',()=>{
  const p=newProfile('colossus');
  fit(p,'rifle','armorDamage','penetration','shieldDamage');
  const w=world('titans-reach'), m=match(w,{mode:'duel',vehicles:false,events:false,teamSize:12});
  onTestFinished(()=>cleanup(w,m));
  equipLoot(m,p,false);
  m.spawn(m.player,'hq');
  const c=m.colossus!, enemy=c.units.find(u=>u.team!==m.player.team)!, loot=m.loot!, stats=loot.held;
  const part=enemy.team*PARTS.length+PARTS.indexOf('armor');
  m.time=10;
  const health=enemy.hp.armor;
  c.hit(part,100,m.player);
  expect(health-enemy.hp.armor).toBeCloseTo(8.5*(1+(stats.armorDamage+stats.penetration)/100));
  const before=enemy.hp.armor;
  enemy.shieldUntil=m.time+5;
  c.hit(part,100,m.player);
  expect(before-enemy.hp.armor).toBeCloseTo(8.5*.65*(1+(stats.shieldDamage+stats.penetration)/100));
  const defender=m.teams[enemy.team][0];
  defender.pos.copy(enemy.pos);
  forceChance(.999);
  expect(loot.strike(false,false,defender)).toBeCloseTo(loot.plating(true));
});
