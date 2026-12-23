import {afterEach,beforeEach,expect,test} from 'vitest';
import {Match} from '../src/sim/Match';
import {nightBattle} from '../src/sim/ZombieSurvival';
import {HollowNight,hollowKey} from '../src/core/HollowNight';
import {seed,world} from './harness';

let m:Match;
const random=Math.random;
beforeEach(()=>{
  const w=world('mourning');
  seed(217);
  m=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'leader',training:false,
    battle:nightBattle(),zombies:'normal'},w.builder.vehicleSpawns,w.builder.dyn);
  m.deployPlayer('hq');
});
afterEach(()=>{m.disposeBattleObjects();Math.random=random;});

test.each([['story',true,false],['normal',true,false],['nightmare',false,false],['nightmare',true,true]] as const)(
  'the ability pair checks earned ownership (%s, opted in %s)',(level,borrow,expected)=>{
    const save=new HollowNight({getItem:key=>key===hollowKey?JSON.stringify({escapes:[level],powers:3,equipped:false}):null,setItem:()=>{}});
    save.bind(m,borrow);
    expect(!!m.zombies?.crown).toBe(expected);
    expect(save.equipped).toBe(false);
  });

test('propane can be moved, ignited and spent once, without hurting the party',()=>{
  const p=m.player,f=m.zombies!.field;
  expect(f.tanks.length).toBeGreaterThanOrEqual(5);
  const t=f.tanks[0];
  expect(f.use(t,0)).toBe(false);
  p.pos.copy(t.pos);p.pos.z+=1;
  expect(f.use(t,0)).toBe(true);
  expect(f.carried).toBe(t);
  p.pos.copy(m.zombies!.start);
  expect(f.use(t,0)).toBe(true);
  expect(f.carried).toBeUndefined();
  const {x,y,z}=t.pos;
  const foe=m.teams[1][0];
  m.spawn(foe,'hq',{x:x+1,z,yaw:0});
  const r=m.trace(0,x,y+.7,z+1.6,0,0,-1,3,null,p);
  expect(r.type).toBe('propane');
  m.fireGun(p,x,y+.7,z+1.6,0,0,-1);
  expect(t.state).toBe('lit');
  f.tick(.32,1);f.ignite(0);
  expect(foe.state).toBe('alive');
  f.tick(.37,1);
  expect([t.state,foe.state,p.hp]).toEqual(['spent','dead',100]);
  f.ignite(0);f.tick(1,1);
  expect(f.detonated).toBe(1);
  expect(m.zombies?.kills).toBe(1);
});

test('Blight and Goliath mark dodgeable sites and an interrupted windup never lands',()=>{
  const n=m.zombies!,p=m.player,f=n.field;
  const s=m.teams[1][0];
  m.spawn(s,'hq',{x:p.pos.x,z:p.pos.z-5,yaw:0});
  s.zombie='blight';
  expect(f.windUp(s,p,5)).toBe(true);
  expect(f.danger(p)?.kind).toBe('blight');
  s.howling=0;f.tick(2,1);
  expect(f.zones.length).toBe(0);
  expect(p.hp).toBe(100);
  m.time+=2;
  expect(f.windUp(s,p,5)).toBe(true);
  const site=p.pos.clone();
  p.pos.z+=5;
  f.tick(1.7,1);
  expect(p.hp).toBe(100);
  p.pos.copy(site);
  f.tick(1,1);
  expect(p.hp).toBe(93);
  f.reset();
  m.time+=3;
  s.zombie='colossus';
  expect(f.windUp(s,p,5)).toBe(true);
  f.tick(2,1);
  expect(p.hp).toBe(93);
  f.tick(.11,1);f.tick(.22,1);
  expect(p.hp).toBe(59);
});

test('low and towering creatures can be hit at visible heights',()=>{
  const s=m.teams[1][0],p=m.player;
  m.spawn(s,'hq',{x:p.pos.x,z:p.pos.z-5,yaw:0});
  const {x,y,z}=s.pos;
  const hit=(h:number)=>m.trace(0,x,y+h,z+1,0,0,-1,2,null,p);
  for(const [kind,skull,body] of [['skitter',.81,.51],['blight',1.77,1.27],['colossus',2.54,1.95]] as const){
    s.zombie=kind;
    expect(hit(skull).soldier).toBe(s);
    expect(hit(skull).head).toBe(true);
    expect(hit(body).soldier).toBe(s);
    expect(hit(body).head).toBe(false);
    expect(hit(skull+.65).soldier).not.toBe(s);
  }
});
