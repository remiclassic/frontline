import {afterEach,expect,onTestFinished,test,vi} from 'vitest';
import {InstancedMesh,Scene} from 'three/webgpu';
import type {Game} from '../src/Game';
import {HollowNight} from '../src/core/HollowNight';
import {InfantryBar} from '../src/player/InfantryBar';
import {CrownEffects} from '../src/render/CrownEffects';
import {CrownPowers,emberCost,emberLimit} from '../src/sim/CrownPowers';
import {Match} from '../src/sim/Match';
import type {ZombieKind} from '../src/sim/Soldier';
import {SovereignFight} from '../src/sim/SovereignFight';
import {nightBattle} from '../src/sim/ZombieSurvival';
import {cleanup,seed,world} from './harness';

const random=Math.random;
afterEach(()=>{Math.random=random;vi.restoreAllMocks();});

function start(){
  seed(1187);
  const w=world('mourning');
  const m=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'leader',training:false,
    battle:nightBattle(),zombies:'normal'},w.builder.vehicleSpawns,w.builder.dyn);
  onTestFinished(()=>cleanup(w,m));
  m.deployPlayer('hq');
  const n=m.zombies!,p=m.player,bar=new InfantryBar();
  p.yaw=p.pitch=0;
  let slot=0;
  function raise(kind:ZombieKind,d=6,x=0){
    const e=m.teams[1][slot++];
    e.zombie=kind;
    e.state='alive';
    e.pos.copy(p.pos);e.pos.z-=d;e.pos.x+=x;e.hp=200;
    return e;
  }
  n.phase='wave';
  return {m,n,p,raise,bar};
}

function owner(){
  const game=start(),{m,n}=game;
  const crown=n.crown=new CrownPowers(m);
  const advance=(dt:number)=>{m.time+=dt;crown.tick(dt);};
  return {...game,crown,advance};
}

test('touch automation never spends borrowed embers or triggers the Crown bar',()=>{
  const {m,p,bar,crown,raise}=owner();
  raise('runner');
  p.suppress=.9;
  p.lastHurtT=m.time;
  bar.handle(m,{hit:()=>false},true);
  expect(crown.embers).toBe(emberCost);
  expect(m.powers).toEqual({});
  expect(m.signature).toBeUndefined();
  bar.handle(m,{hit:k=>k==='Equal'},true);
  expect(crown.embers).toBe(0);
});

test.each([['nightmare',true,true],['nightmare',false,false],['normal',true,false]] as const)(
  '%s escape and taking the powers (%s) yields the chosen loadout', (level,borrow,active)=>{
    const {m,n,bar}=start();
    const h=new HollowNight({getItem:()=>JSON.stringify({powers:3,escapes:[level],equipped:false}),setItem:()=>{}});
    const old=bar.slots(m).map(s=>s.id);
    h.bind(m,borrow);
    expect(!!n.crown).toBe(active);
    expect(bar.slots(m).map(s=>s.id)).toEqual(active?['cinderfall','hollowCrown',old[2]]:old);
    expect(h.equipped).toBe(false);
  }
);

test('a miss costs nothing, and neither blocked casts nor empty time between waves grant charge',()=>{
  const {p,n,crown,advance,raise}=owner();
  const e=raise('husk',-4);
  expect(crown.activate('cinderfall')).toBe(false);
  e.pos.z=p.pos.z-33;
  expect(crown.activate('cinderfall')).toBe(false);
  p.airborne=true;
  expect(crown.activate('hollowCrown')).toBe(false);
  p.airborne=false;
  n.phase='break';advance(50);
  expect(crown.activate('hollowCrown')).toBe(false);
  expect(crown.embers).toBe(emberCost);
  expect(crown.uses).toEqual({});
});

test('Cinderfall locks its position, respects sight and walls, hits four times, and cannot charge itself',()=>{
  const {m,p,crown,advance,raise,bar}=owner();
  const e=raise('skitter'),near=raise('brute',6,1),far=raise('blight',14),blocked=raise('runner',6,-2);
  e.hp=34;
  p.pitch=Math.atan2(e.eye-p.eye,6); // A level reticle looks over the skitter at the taller blight.
  const ray=vi.spyOn(m.col,'raycast').mockReturnValue(true);
  expect(crown.activate('cinderfall')).toBe(false);
  ray.mockRestore();
  const reach=m.reachableSupply.bind(m);
  vi.spyOn(m,'reachableSupply').mockImplementation((s,x,y,z,d)=>s===blocked?Infinity:reach(s,x,y,z,d));
  const before=p.kills;
  bar.handle(m,{hit:key=>key==='Minus'});
  expect(crown.uses.cinderfall?.pos).toEqual(e.pos);
  expect(crown.embers).toBe(0);
  expect(crown.activate('hollowCrown')).toBe(false);
  advance(.25);
  expect(p.kills).toBe(before+1);
  expect(crown.embers).toBeCloseTo(.25/14);
  expect(near.hp).toBe(152);
  advance(1.5);
  expect([near.hp,far.hp,blocked.hp]).toEqual([68,200,200]);
  advance(1);
  expect(near.hp).toBe(68);
});

test('Hollow Crown breaks casts up close, protects only its owner and cannot cancel boss or giant specials',()=>{
  const {m,n,p,crown,advance,raise,bar}=owner();
  const howl=raise('howler'),r=raise('runner'),f=raise('runner',12),g=raise('colossus'),boss=raise('brute');
  expect(n.field.windUp(raise('blight'),p,6)).toBe(true);
  n.boss=new SovereignFight(m,boss,()=>[],()=>{});
  howl.howling=r.windup=f.windup=g.howling=boss.windup=1;
  bar.handle(m,{hit:key=>key==='Equal'});
  expect([howl.howling,r.windup,f.windup,g.howling,boss.windup]).toEqual([0,0,1,1,1]);
  expect([howl.taggedFor,r.taggedFor,f.taggedFor,g.taggedFor,boss.taggedFor]).toEqual([3,3,0,1.5,0]);
  n.field.tick(.01,1);
  expect(n.field.zones).toHaveLength(0);
  m.damage(m.squad[1],40,g);
  expect(m.squad[1].hp).toBe(60);
  m.damage(p,19,r);
  expect(p.hp).toBe(100);
  expect(crown.state('hollowCrown').shield).toBe(11);
  m.damage(p,17,r);
  expect(p.hp).toBe(94);
  expect(crown.state('hollowCrown').activeFor).toBe(0);
  advance(16);
  expect(crown.state('hollowCrown').readyIn).toBe(2);
});

test('only the player earns kill or boss charge, with a cap and independent cooldowns',()=>{
  const {m,n,p,crown,advance,raise}=owner();
  const boss=raise('brute');
  n.boss=new SovereignFight(m,boss,()=>[],()=>{});
  m.damage(raise('husk'),1000,m.squad[1]);
  expect(crown.embers).toBe(3);
  m.damage(raise('husk'),1000,p);
  m.damage(boss,450,p);
  expect(crown.embers).toBe(4.5);
  advance(42);
  expect(crown.embers).toBe(emberLimit);
  expect(crown.activate('hollowCrown')).toBe(true);
  expect(crown.activate('hollowCrown')).toBe(false);
  expect(crown.activate('cinderfall')).toBe(true);
  expect(crown.embers).toBe(0);
  advance(4.1);
  expect(crown.absorb(10)).toBe(10);
});

test('both seals overlap with bounded geometry, support reduced motion, and leave the scene clean',()=>{
  const {m,crown,advance,raise}=owner();
  const scene=new Scene(),data={reducedMotion:false};
  const effects=new CrownEffects({terrain:m.terrain,gr:{scene},settings:{data},pc:{thirdPerson:true},
    audio:{play:vi.fn()},effects:{accent:vi.fn()},access:{caption:vi.fn()}} as unknown as Game,m);
  raise('husk');
  advance(42);
  crown.activate('hollowCrown');crown.activate('cinderfall');
  const group=scene.getObjectByName('Borrowed crown')!;
  const shards=group.children.find(c=>c instanceof InstancedMesh)! as InstancedMesh;
  for(let step=0;step<60;step++){
    advance(.01);
    effects.update();
    expect(shards.count).toBeGreaterThan(0);
    expect(shards.count).toBeLessThanOrEqual(shards.instanceMatrix.count);
  }
  data.reducedMotion=true;
  effects.update();
  expect(shards.visible).toBe(false);
  expect(group.children.filter(c=>c.visible).length).toBe(2);
  advance(4);
  effects.update();
  expect(group.children.some(c=>c.visible)).toBe(false);
  effects.dispose();
  expect(scene.children).toHaveLength(0);
});
