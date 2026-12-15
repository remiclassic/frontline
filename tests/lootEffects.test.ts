import {expect, onTestFinished, test} from 'vitest';
import {DEFAULT_BATTLE,WEAPONS,type ClassId} from '../src/config';
import {DEFAULT_MECH} from '../src/core/Mechs';
import {buildStats,weaponStats} from '../src/loot/Build';
import {scoreOf} from '../src/loot/Catalog';
import {applySupply,checkSupply,equipLoot} from '../src/loot/Effects';
import {acquire,applyAction,platformBuild,roll} from '../src/loot/Economy';
import {FieldDrops,SERVICE_CAP} from '../src/loot/FieldDrops';
import {LOCKER_KEY,newProfile,readProfile,validProfile} from '../src/loot/Store';
import type {Profile,RollOptions} from '../src/loot/Types';
import {InfantryBar} from '../src/player/InfantryBar';
import {Match} from '../src/sim/Match';
import {activatePower,powerRadius,powerState,updatePowers} from '../src/sim/Powers';
import {Vehicle} from '../src/sim/Vehicle';
import {cleanup,run,sane,seed,world} from './harness';

function build(...picks:Partial<RollOptions>[]) {
  const p=newProfile('field');
  for (const options of picks) {
    const item=roll(p,'Field test','pick-'+p.next,{rarity:2,...options});
    item.upgrade=3;
    item.score=scoreOf(item);
    acquire(p,item);
    applyAction(p,item.kind==='mod'?{type:'install',id:item.id,weapon:p.equipped.primary!}:{type:'equip',id:item.id});
  }
  expect(validProfile(p)).toBe(true);
  return p;
}

function field(profile:Profile,options:{competitive?:boolean;training?:boolean;hunt?:boolean;cls?:ClassId;kit?:string;size?:number}={}) {
  const w=world('valley');
  seed(875);
  const m=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:options.cls??'rifleman',
    training:!!options.training,hunt:options.hunt?'thornback':undefined,mech:DEFAULT_MECH,
    battle:{...DEFAULT_BATTLE,map:'valley',teamSize:options.size??8,switching:'squad',events:false}
  },w.builder.vehicleSpawns,w.builder.dyn);
  onTestFinished(()=>cleanup(w,m));
  equipLoot(m,profile,!!options.competitive);
  m.player.kit=options.kit??'standard';
  expect(m.deployPlayer('hq')).toBe(true);
  return m;
}

test('issued hands match the preview, retain class tools, follow control and do not refill on shop swaps',()=>{
  const p=build({baseId:'vanguard'},{baseId:'magazine'},{baseId:'sabre'},{slot:'boots'},{slot:'gloves'},{baseId:'silverclaw'});
  const stock=structuredClone(WEAPONS.vanguard);
  const m=field(p),first=m.player,mate=m.squad[1], hands=first.slots,def=hands[0].def;
  expect(def).toEqual(weaponStats(p.items.find(i=>i.id===p.equipped.primary)!,buildStats(p)));
  expect(def.mag).toBeGreaterThan(stock.mag);
  expect(hands[1].def.id).toBe('silverclaw');
  expect(hands[2].def.kind).toBe('grenade');
  expect(hands[3].def.id).toBe('sabre');
  expect(first.classSpeed).toBeGreaterThan(1);
  first.cur=3;
  expect(m.loot!.held).toEqual(buildStats(p,{weapon:'melee'}));
  first.cur=1;
  expect(m.loot!.held).toEqual(buildStats(p,{weapon:'secondary'}));
  first.cur=0;
  first.slot.ammo=3;
  expect(m.shop.buy('carbine')).toBeUndefined();
  expect(m.player.slot.def.id).toBe('carbine');
  expect(m.shop.buy(def.id)).toBeUndefined();
  expect(first.slot.ammo).toBe(3);
  expect(m.control.take(mate)).toBe('');
  expect(first.loot).toBeUndefined();
  expect(first.slot.def.id).toBe('rifle');
  expect(first.slots.map(s=>s.def.id)).toEqual(['rifle','pistol','grenade']);
  expect(mate.slots.at(-1)!.def.id).toBe('sabre');
  expect(mate.slot.ammo).toBe(3);
  expect(m.control.take(first)).toBe('');
  expect(first.slot.ammo).toBe(3);
  expect(mate.loot).toBeUndefined();
  expect(WEAPONS.vanguard).toEqual(stock);
  const alternate=field(p,{cls:'medic',kit:'evac'});
  expect(alternate.player.slots.slice(1).map(s=>s.def.id)).toEqual(['optic','medkit','sabre']);
});

test('locker melee overrides a kit blade and transfers before a temporary cache without replacing tools',()=>{
  const p=build({baseId:'sabre'});
  const m=field(p,{cls:'engineer',kit:'standard.carbine.pistol..briar'}),first=m.player,mate=m.squad[1];
  const ids=()=>first.slots.map(s=>s.def.id);
  expect(ids()).toEqual(['carbine','pistol','repair','sandbag','sabre']);
  const cache={def:WEAPONS.emberwake,ammo:3,reserve:0,mode:0};
  mate.slots.push(cache);
  expect(m.control.take(mate)).toBe('');
  expect(ids().at(-1)).toBe('briar');
  expect(mate.slots.at(-1)).toBe(cache);
  mate.cur=mate.slots.length-2;
  expect(mate.slot.def.id).toBe('sabre');
  expect(m.loot!.held).toEqual(buildStats(p,{weapon:'melee'}));
  expect(m.control.take(first)).toBe('');
  expect(mate.cur).toBe(0);
  expect(mate.slots.at(-1)).toBe(cache);
  expect(mate.slots.some(s=>s.def.id==='sabre')).toBe(false);
  expect(ids()).toEqual(['carbine','pistol','repair','sandbag','sabre']);
});

test('competitive matches keep archetypes without power while training keeps the original loadout',()=>{
  const p=build({named:'stormcaller'},{slot:'mask'},{slot:'skill1',baseId:'mending',rarity:3});
  const m=field(p,{competitive:true});
  expect(m.player.slot.def.dmg).toBe(WEAPONS.starfall.dmg);
  for(let i=0;i<5;i++)m.ev.emit('hit',{attacker:m.player,target:m.teams[1][0]});
  expect(m.loot!.shield).toBe(0);
  expect(powerState(m,'mending').maxCharges).toBe(1);
  expect(m.player.loot!.variant('mending')).toBe(false);
  m.player.hp=50;
  expect(applySupply(m,'medical')).toBe(false);
  const drill=field(p,{training:true});
  expect(drill.loot).toBeUndefined();
  expect(drill.player.slot.def).toBe(WEAPONS.rifle);
});

test('Epic powers change the actual HUD, effect radius, cooldown, second charge and healing',()=>{
  const p=build({slot:'skill1',baseId:'mending',rarity:3},{slot:'skill2',baseId:'bramble',rarity:3},{slot:'tech2'});
  const m=field(p),bar=new InfantryBar(),actor=m.player;
  expect(bar.slots(m).map(s=>s.id)).toEqual(['mending','bramble','rifleman']);
  expect(powerRadius(m,'mending')).toBeGreaterThan(6);
  actor.hp=10;
  const shield=m.loot!.shield;
  bar.handle(m,{hit:k=>k==='Minus'});
  const use=m.powers.mending!;
  expect(m.loot!.shield-shield).toBe(12);
  expect(powerState(m,'mending').charges).toBe(1);
  updatePowers(m,1);
  const stats=buildStats(p,{weapon:null,power:'mending'});
  expect(actor.hp).toBeCloseTo(10+4*(1+stats.healing/100)*(1+stats.skillPower/100));
  expect(activatePower(m,'mending')).toBe(false);
  m.time=use.until;
  expect(activatePower(m,'mending')).toBe(true);
  expect(powerState(m,'mending').charges).toBe(0);
  m.time=38*(1-stats.cooldown/100);
  expect(powerState(m,'mending').charges).toBe(1);
  expect(activatePower(m,'mending')).toBe(true);
  const ally=m.squad[1];
  ally.hp=30;
  ally.pos.copy(actor.pos);
  m.powers.mending=undefined;
  expect(activatePower(m,'bramble')).toBe(true);
  updatePowers(m,1);
  expect([actor.hp<100,ally.hp]).toEqual([true,33]);
});

test('pulse variants mark and impede AI without affecting squadmates',()=>{
  const m=field(build({slot:'skill1',baseId:'echo',rarity:3},{slot:'skill2',baseId:'roots',rarity:3}));
  const enemy=m.teams[1][0];
  m.spawn(enemy,'hq');
  enemy.pos.copy(m.player.pos);
  expect(activatePower(m,'echo')).toBe(true);
  expect(enemy.taggedFor).toBe(2);
  m.marks.length=0;
  expect(activatePower(m,'roots')).toBe(true);
  expect(m.marks.some(mark=>mark.soldier===enemy)).toBe(true);
  expect(enemy.taggedFor).toBe(powerState(m,'roots').duration);
  expect(m.squad.every(s=>s.taggedFor===0)).toBe(true);
});

test('Ironfang rewards large beast kills, hunt-only items leave regular kits alone',()=>{
  const hunt=build({baseId:'beastbreaker'});
  expect(field(hunt).player.slot.def.id).toBe('rifle');
  expect(field(hunt,{hunt:true}).player.slot.def.id).toBe('beastbreaker');
  const m=field(build({named:'ironfang'}),{hunt:true}), b=m.hunt!,s=m.player;
  s.slot.ammo=1;
  b.hp=1;
  b.hit(s,100,0);
  expect(s.slot.ammo).toBe(1+Math.ceil(.3*s.slot.def.mag));
  m.loot!.held.crit=0;
  expect(m.loot!.strike(false)).toBeCloseTo(1.15);
  m.time+=10;
  expect(m.loot!.strike(false)).toBe(1);
});

test('damage, recovery and shield talents trigger only on the correct recipient or action',()=>{
  const m=field(build({named:'mercy'},{named:'laststand'},{named:'mountain'},{slot:'mask'}));
  const [p,ally,other]=m.squad,loot=m.loot!;
  ally.pos.copy(p.pos);
  other.pos.copy(p.pos);
  m.damage(ally,10,null);
  expect(ally.hp).toBe(91);
  const start=loot.shield;
  m.damage(p,50,null);
  expect(p.hp).toBeCloseTo(100+start-50*.9*(1-loot.base.armor/100));
  expect(loot.shield).toBe(0);
  ally.state='down';
  other.hp=10;
  m.revive(ally,p);
  expect([ally.hp,other.hp]).toEqual([60,20]);
  const charge=field(build({named:'stormcaller'}));
  for(let i=0;i<20;i++)charge.ev.emit('hit',{attacker:charge.player,target:charge.teams[1][0]});
  expect(charge.loot!.shield).toBe(24);
});

test('vehicle and mech bonuses follow their operator, consumables check the live field state',()=>{
  const m=field(build({slot:'vehicleEngine'},{slot:'vehicleArmor'},{named:'worldbreaker'},{slot:'mechArmor'}));
  const s=m.player,loot=m.loot!,v=m.vehicles.find(q=>!q.mech && !q.convoy)!;
  expect(checkSupply(m,'repair')).not.toBe('');
  expect(applySupply(m,'ammo')).toBe(false);
  s.slot.reserve=0;
  expect(applySupply(m,'ammo')).toBe(true);
  expect(s.slot.reserve).toBe(Math.ceil(s.slot.def.reserve/2));
  s.hp=20;s.bleed=2;
  expect(applySupply(m,'medical')).toBe(true);
  expect([s.hp,s.bleed]).toEqual([60,0]);
  v.seats[0]=s;s.vehicle=v;
  expect(v.mobF).toBeGreaterThan(1);
  m.damageVehicle(v,5,null);
  expect(v.hp).toBeCloseTo(v.spec.hp-5*(1-loot.base.vehicleArmor/100));
  expect(applySupply(m,'repair')).toBe(true);
  expect(v.hp).toBe(v.spec.hp);
  v.seats[0]=null;
  expect(v.mobF).toBe(1);
  const mech=m.mechs!.personal;
  mech.seats[0]=s;s.vehicle=mech;mech.alive=true;mech.hp=mech.spec.hp/2;
  expect(loot.vehiclePower(mech)).toBeGreaterThan(1);
  expect(loot.vehicleArmor(mech)).toBeLessThan(1);
  const hit=()=>m.ev.emit('hit',{attacker:s,target:m.teams[1][0]});
  hit();hit();
  expect(mech.hp/mech.spec.hp).toBeCloseTo(.55);
  m.time+=12;hit();
  expect(mech.hp/mech.spec.hp).toBeCloseTo(.6);
});

test('specific frame fittings replace all three defaults, retain Worldbreaker only on the fitted frame and normalize in competition',()=>{
  const p=build({slot:'vehicleEngine'},{slot:'vehicleSystem'},{slot:'mechEngine'},{named:'worldbreaker'});
  applyAction(p,{type:'assign',id:'rover'});
  applyAction(p,{type:'assign',id:'assault'});
  const roverStats=buildStats(platformBuild(p,'rover'),{weapon:null});
  const assaultStats=buildStats(platformBuild(p,'assault'),{weapon:null});
  // The same part is currently the global and the per-platform selection.
  const first=field(p), rover=new Vehicle(500,{team:0,type:'rover',x:0,z:0,yaw:0});
  rover.seats[0]=first.player;
  expect(rover.mobF).toBeCloseTo(1+roverStats.vehicleSpeed/100);
  for (const slot of ['vehicleEngine','vehicleSystem','mechEngine','mechSystem'] as const) applyAction(p,{type:'unequip',slot});
  for(const slot of ['vehicleArmor','mechArmor'] as const) {
    const part=roll(p,'Workshop',slot,{slot,rarity:0});
    acquire(p,part);
    applyAction(p,{type:'equip',id:part.id});
  }
  expect(validProfile(p)).toBe(true);
  const m=field(p), pilot=m.player, loot=m.loot!, mech=m.mechs!.personal;
  rover.seats[0]=pilot;
  const truck=new Vehicle(501,{team:0,type:'truck',x:0,z:0,yaw:0});
  truck.seats[0]=pilot;
  expect(rover.mobF).toBeCloseTo(1+roverStats.vehicleSpeed/100);
  expect(loot.vehicleArmor(rover)).toBeCloseTo(1-roverStats.vehicleArmor/100);
  expect(loot.vehiclePower(rover)).toBeCloseTo(1+roverStats.vehiclePower/100);
  expect(loot.vehicleArmor(truck)).toBeCloseTo(1-loot.base.vehicleArmor/100);
  expect(truck.mobF).toBeCloseTo(1+loot.base.vehicleSpeed/100);
  expect(loot.vehicleSpeed(mech)).toBeCloseTo(1+assaultStats.mechSpeed/100);
  expect(loot.vehicleArmor(mech)).toBeCloseTo(1-assaultStats.mechArmor/100);
  expect(loot.vehiclePower(mech)).toBeCloseTo(1+assaultStats.mechPower/100);
  mech.seats[0]=pilot;pilot.vehicle=mech;mech.alive=true;mech.hp=mech.spec.hp/2;
  const hit=()=>m.ev.emit('hit',{attacker:pilot,target:m.teams[1][0]});
  hit();
  expect(mech.hp/mech.spec.hp).toBeCloseTo(.55);
  mech.mech={...DEFAULT_MECH,frame:'siege'};
  m.time+=15;hit();
  expect(mech.hp/mech.spec.hp).toBeCloseTo(.55);
  expect(loot.vehiclePower(mech)).toBeCloseTo(1+loot.base.mechPower/100);
  const competitive=field(p,{competitive:true}).loot!;
  mech.mech={...DEFAULT_MECH};
  expect(competitive.vehicleSpeed(rover)).toBe(1);
  expect(competitive.vehiclePower(mech)).toBe(1);
  applyAction(p,{type:'unassign',id:'rover'});
  expect(loot.vehicleSpeed(rover)).toBeCloseTo(1+roverStats.vehicleSpeed/100);
  expect(field(p).loot!.vehicleSpeed(rover)).toBeCloseTo(truck.mobF);
});

test('loaded gear stays finite through a large live AI simulation',()=>{
  const p=build({named:'ironfang'},{slot:'gloves',set:'ghost'},{slot:'boots',set:'ghost'},{slot:'skill1',baseId:'veil',rarity:3});
  const m=field(p,{size:64});
  m.player.suppress=.7;
  expect(activatePower(m,'veil')).toBe(true);
  expect(m.player.suppress).toBe(0);
  run(m,3);
  expect(m.soldiers.length).toBeGreaterThanOrEqual(100);
  expect(sane(m)).toBe('');
  expect(m.soldiers.filter(s=>s.loot)).toEqual([m.player]);
});

test.each([false,true])('service XP counts net friendly care and repairs and caps prolonged farming (%s)',grind=>{
  const p=build(),m=field(p,{cls:'medic'}),[me,friend,medic]=m.squad;
  const saves=new Map([[LOCKER_KEY,JSON.stringify(p)]]);
  const store={getItem:(key:string)=>saves.get(key)??null,setItem:(key:string,value:string)=>saves.set(key,value)};
  const prizes:number[]=[];
  new FieldDrops(m,p,r=>{expect(r.ok).toBe(true);prizes.push(r.prize!.xp);},false,store);
  me.hp=10;
  m.kitHeal(me,me,100); // Self-care earns no service.
  friend.hp=10;
  m.kitHeal(medic,friend,100); // Neither does an AI medic.
  friend.hp=64;
  for(let i=0;i<36;i++)m.kitHeal(me,friend,1);
  friend.pos.copy(me.pos);
  friend.hp=96;
  expect(activatePower(m,'mending')).toBe(true);
  updatePowers(m,2); // Only four of eight possible health restored.
  const v=m.vehicles.find(q=>q.team===me.team && !q.mech && q.alive && q.spec.hp>160)!;
  for(let i=0;i<(grind?24:1);i++){
    v.hp=v.spec.hp-160;
    m.repairVehicle(v,500,true,me);
    m.repairVehicle(v,500,true,me);
  }
  expect(prizes).toEqual([]);
  m.ev.emit('matchEnd');
  m.ev.emit('matchEnd');
  const support=grind?SERVICE_CAP:2;
  expect(prizes).toEqual([45+support*15]);
  expect(readProfile(store).weekly.support).toBe(support);
});
