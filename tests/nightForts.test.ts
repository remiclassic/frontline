import {afterEach,beforeEach,expect,test} from 'vitest';
import {Scene} from 'three/webgpu';
import {world,run,sane,seed} from './harness';
import {Match} from '../src/sim/Match';
import {nightBattle} from '../src/sim/ZombieSurvival';
import {type FortSite,plankCount} from '../src/sim/NightForts';
import {NightFortView} from '../src/render/NightForts';
import type {Game} from '../src/Game';
import type {Soldier} from '../src/sim/Soldier';

let m:Match,front:FortSite,back:FortSite;
const random=Math.random;
beforeEach(()=>{
  const w=world('mourning');
  seed(436);
  m=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'leader',training:false,
    battle:nightBattle(),zombies:'normal'},w.builder.vehicleSpawns,w.builder.dyn);
  m.deployPlayer('hq');
  const sites=m.zombies!.forts.sites;
  front=sites.find(s=>!s.rear && s.room.rear?.stage===3 && Math.hypot(s.x+86,s.z+8)<30)!;
  back=sites.find(s=>s.rear && s.room===front.room)!;
});
afterEach(()=>{m.disposeBattleObjects();Math.random=random;});

function position(s:Soldier,site:FortSite,d:number){
  s.pos.set(site.x+site.sin*d,site.y+.06,site.z+site.cos*d);
  s.yaw=site.yaw+(d<0?Math.PI:0);
}

function board(site:FortSite,count=3){
  position(m.player,site,1.55);
  const f=m.zombies!.forts;
  for(let i=0;i<count;i++){
    expect(f.action(m.player,m.player.yaw)?.site).toBe(site);
    expect(f.build(site)).toBe(true);
    expect(f.build(site)).toBe(false);
    m.time+=.34;
  }
}

test('Printer Street offers a walkable two-sided refuge with a limited repair budget',()=>{
  const p=m.player,f=m.zombies!.forts;
  expect(f.marker()?.label).toContain('Board up');
  expect(f.build(front)).toBe(false);
  expect(front.room.door?.col).toBeNull();
  expect(front.room.rear?.col).toBeNull();
  expect(back.width).toBeGreaterThan(2);
  board(front);
  expect(f.action(p,p.yaw)?.prompt).toContain('3/3');
  expect(f.action(p,p.yaw+Math.PI)).toBeUndefined();
  expect(f.build(front)).toBe(false);
  board(back);
  expect(f.planks).toBe(0);
  expect(plankCount(front)).toBe(3);
  expect(plankCount(back)).toBe(3);
  position(p,front,-1.2);
  const route=m.dyn.indoor.route(p.pos,front.room,front.y,m.time);
  expect(route?.target).toBe(front.room);
  expect(m.reachableSupply(p,front.x+front.sin,front.y,front.z+front.cos,3)).toBeLessThan(3);
  m.ev.emit('nightBreak');
  expect(f.planks).toBe(4);
  for(let i=0;i<4;i++)m.ev.emit('nightBreak');
  expect(f.planks).toBe(10);
});

test('a board absorbs real pursuit strikes, can be repaired and eventually splinters',()=>{
  const p=m.player,n=m.zombies!,f=n.forts;
  run(m,5.5);
  const s=m.teams[1].find(s=>s.state==='alive')!;
  for(const ally of m.squad)if(ally!==p)m.kill(ally);
  board(front,1);
  position(s,front,-1);
  s.zombie='brute';
  s.cooldown=s.windup=s.zombieRise=0;
  let breaches=0;
  m.ev.on('nightBreach',()=>breaches++);
  expect(n.pursue(s,.05)).toBe(0);
  expect(s.windup).toBeGreaterThan(0);
  n.pursue(s,1);
  expect(front.hp).toBeGreaterThan(0);
  expect(front.hp).toBeLessThan(90);
  expect(f.action(p,p.yaw)?.prompt).toContain('Repair');
  expect(f.build(front)).toBe(true);
  expect(plankCount(front)).toBe(2);
  for(let i=0;i<2;i++){
    s.cooldown=0;
    n.pursue(s,.05);n.pursue(s,1);
  }
  expect([p.hp,front.hp,breaches]).toEqual([100,0,1]);
  expect(n.pursue(s,.6)).toBeGreaterThan(0);
});

test('a sweeping blow only hits allies on the exposed side of a barricade',()=>{
  const p=m.player,n=m.zombies!;
  run(m,5.5);
  const s=m.teams[1].find(s=>s.state==='alive')!;
  const ally=m.squad.find(s=>s!==p && s.state==='alive')!;
  board(front,1);
  position(p,front,.6);
  position(s,front,-1.5);
  position(ally,front,-.6);
  s.zombie='brute';
  s.cooldown=s.windup=s.zombieRise=0;
  expect(n.forts.screens(s,p)).toBe(true);
  expect(n.forts.screens(s,ally)).toBe(false);
  expect(n.pursue(s,.05)).toBe(0);
  n.pursue(s,1);
  expect(ally.hp).toBeLessThan(100);
  expect(p.hp).toBe(100);
});

test('a brute follows the indoor route, breaks down the rails and enters',()=>{
  const p=m.player;
  run(m,5.5);
  const s=m.teams[1].find(s=>s.state==='alive')!;
  for(const ally of m.squad)if(ally!==p)m.kill(ally);
  board(front,1);
  position(p,front,4);
  position(s,front,-6);
  s.zombie='brute';
  s.cooldown=s.windup=s.zombieRise=0;
  let hits=0;
  m.ev.on('nightBash',()=>hits++);
  for(let i=0;i<180 && m.dyn.indoor.at(s.pos.x,s.pos.z,s.pos.y)!==front.room;i++){
    m.update(.05);
    if(front.hp)expect((s.pos.x-front.x)*front.sin+(s.pos.z-front.z)*front.cos).toBeLessThan(0);
  }
  expect(hits).toBeGreaterThan(0);
  expect(front.hp).toBe(0);
  expect(m.dyn.indoor.at(s.pos.x,s.pos.z,s.pos.y)).toBe(front.room);
  expect(sane(m)).toBe('');
});

test('forts release every match-specific door, yard, mesh and light',()=>{
  const scene=new Scene(),g={gr:{scene},settings:{data:{reducedMotion:true}},
    audio:{build(){},play(){}},ui:{note(){}}} as unknown as Game;
  const view=new NightFortView(g,m);
  board(front);
  view.update();
  const model=scene.children[0];
  expect(model.children).toHaveLength(4);
  expect((model.children[3] as {count?:number}).count).toBe(3);
  view.dispose();
  m.disposeBattleObjects();
  expect(scene.children).toHaveLength(0);
  expect(front.room.door?.broken).toBe(false);
  expect(front.room.rear?.stage).toBe(0);
  expect(front.room.rear?.col).toBeTruthy();
});

test('a collapsed refuge cannot leave a floating barricade or invisible attack screen',()=>{
  const f=m.zombies!.forts;
  const site=f.sites.find(q=>!q.rear && !!q.room.door && m.dyn.shellByPart.has(q.room.door))!;
  board(site,1);
  const house=m.dyn.shellByPart.get(site.room.door!)!;
  for(let i=0;i<3;i++)m.destruction.blast(house.x,house.y+1,house.z,2,205,m.player,false);
  expect(house.stage).toBe(3);
  expect(f.sites.some(q=>q.room===site.room)).toBe(false);
  expect(f.action(m.player,m.player.yaw)).toBeUndefined();
  const other=m.teams[1][0];
  position(other,site,-1);
  expect(f.screens(m.player,other)).toBe(false);
  m.disposeBattleObjects();
  expect(site.room.door?.col).toBeNull();
});
