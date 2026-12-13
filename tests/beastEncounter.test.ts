import { afterEach, describe, expect, test } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { BEAST_IDS, BEASTS, type BeastId } from '../src/core/Hunts';
import { DEFAULT_BATTLE } from '../src/config';
import { Match } from '../src/sim/Match';
import { AIState } from '../src/sim/AI';
import type { BeastAttack, BeastEncounter } from '../src/sim/BeastEncounter';
import { MAT_STONE } from '../src/world/Colliders';
import { run, sane, seed, world, match } from './harness';

let active:Match;
function launch(id:BeastId) {
  const w=world(BEASTS[id].map);
  seed(4137);
  const m=active=new Match(w.terrain,w.col,w.nav,{
    hunt:id, training:false, playerTeam:0, playerClass:'rifleman',
    battle:{...DEFAULT_BATTLE,map:w.def.id,mode:'tdm',minutes:8,teamSize:4},
  },w.builder.vehicleSpawns,w.builder.dyn);
  expect(m.deployPlayer('hq')).toBe(true);
  return {m,p:m.player,b:m.hunt!};
}
afterEach(()=>active?.disposeBattleObjects());

function aim(m:Match, target:Vector3, fire=false) {
  const p=m.player, o=p.pos.clone().setY(p.pos.y+p.eye), d=target.clone().sub(o).normalize();
  if(fire)m.fireGun(p,o.x,o.y,o.z,d.x,d.y,d.z);
  return m.trace(p.team,o.x,o.y,o.z,d.x,d.y,d.z,200,null);
}

describe('Beast Hunts · offline encounter',()=>{
  test('crafted bonuses protect the intended party members only on hunts',()=>{
    const {m,p}=launch('thornback');
    const companion=m.teams[p.team].find(s=>s!==p&&s.state==='alive')!;
    const hp=companion.hp;
    m.provisions={armor:true,meal:'feast'};
    m.damage(p,10,null);
    m.damage(companion,10,null);
    expect(p.hp).toBeCloseTo(91);
    expect(companion.hp).toBeCloseTo(hp-8);
    m.provisions.meal='elixir';
    m.damage(p,10,null);
    expect(p.hp).toBeCloseTo(83.8);
    const normal=match(world('valley',undefined,true),{teamSize:4});
    try{
      normal.deployPlayer('hq');
      normal.provisions={armor:true,meal:'elixir'};
      normal.damage(normal.player,10,null);
      expect(normal.player.hp).toBeCloseTo(90);
    }finally{normal.disposeBattleObjects();}
  });
  test.each(BEAST_IDS)('%s starts in sight and stays peaceful until approached or hit',id=>{
    const {m,p,b}=launch(id);
    expect(m.squad.length).toBe(4);
    expect(m.teams[1]).toHaveLength(0);
    expect(m.commanders.length+m.objectives.length+m.vehicles.length).toBe(0);
    expect(m.squad.every(s=>s.state==='alive')).toBe(true);
    expect(p.pos.distanceTo(b.pos)).toBeCloseTo(30,0);
    expect(Math.atan2(p.pos.x-b.pos.x,p.pos.z-b.pos.z)).toBeCloseTo(p.yaw);
    const at=b.pos.clone().add(new Vector3(0,id==='stonemaw'?4.6:3,0));
    expect(aim(m,at).type).toBe('beast');
    const center=p.pos.clone().lerp(b.pos,.5);
    const obstruction=m.col.addBox(center.x,center.z,1,1,0,center.y,center.y+8,MAT_STONE);
    try { expect(aim(m,at,true).type).toBe('world'); expect(b.hp).toBe(b.maxHp); }
    finally {m.col.remove(obstruction);}
    run(m,6);
    expect(b.state).toBe('roam');
    expect(b.engaged).toBe(false);
    expect(b.hp).toBe(b.maxHp);
    expect(m.over).toBe(false);
    p.pos.copy(b.pos).setX(b.pos.x+12);
    run(m,.1);
    expect(b.engaged).toBe(true);
    expect(sane(m)).toBe('');
  });

  test.each(BEAST_IDS)('%s telegraphs before impact, takes part damage, retreats and needs an explicit harvest',id=>{
    const {m,p,b}=launch(id);
    const events:string[]=[], moves:BeastAttack[]=[];
    m.ev.on('beastState',(q:BeastEncounter)=>events.push(q.state));
    m.ev.on('beastImpact',(q:BeastEncounter)=>moves.push(q.attack));
    let breaks=0, wins=0;
    m.ev.on('beastBreak',()=>breaks++);
    m.ev.on('matchEnd',()=>wins++);
    const top=new Vector3(0,id==='stonemaw'?6.8:3.8,id==='stonemaw'?-1.4:-3)
      .applyAxisAngle(new Vector3(0,1,0),b.yaw).add(b.pos);
    expect(aim(m,top).part).toBe(0);
    while(b.armor[0]>0 && p.slot.ammo>0) aim(m,top,true);
    expect(b.armor).toEqual([0,1,1]);
    expect(breaks).toBe(1);
    expect(b.state).toBe('stagger');
    const health=b.hp;
    aim(m,top,true);
    expect(health-b.hp).toBeGreaterThan(p.slot.def.dmg);
    run(m,13);
    expect(events.indexOf('windup')).toBeGreaterThan(-1);
    expect(events.indexOf('attack')).toBeGreaterThan(events.indexOf('windup'));
    expect(moves[0]).toBe(id==='thornback'?'charge':id==='frostfang'?'pounce':'slam');
    expect(p.lastHurtT).toBeGreaterThan(0);
    expect(b.hp).toBeGreaterThan(b.maxHp*.5);
    b.hit(p,b.hp-b.maxHp*.3,-1);
    run(m,6);
    expect(b.phase).toBe(3);
    expect(events).toContain('retreat');
    b.hit(p,b.maxHp,-1);
    expect(b.state).toBe('fallen');
    const path=m.nav.findPath(b.camp.x,b.camp.z,b.pos.x,b.pos.z);
    expect(m.nav.lastPartial).toBe(false);
    expect(Math.hypot(path.at(-2)!-b.pos.x,path.at(-1)!-b.pos.z)).toBeLessThan(6);
    expect(m.over).toBe(false);
    expect(b.harvest()).toBe(false);
    if(p.state!=='alive') m.spawn(p,'hq');
    p.pos.copy(b.pos).setX(b.pos.x+12);
    run(m,1.4);
    expect(b.harvest()).toBe(false);
    p.pos.copy(b.pos).setX(b.pos.x+3);
    expect(b.harvest()).toBe(true);
    expect(b.harvest()).toBe(false);
    run(m,1);
    expect(wins).toBe(1);
    expect(m.winner).toBe(p.team);
    expect(sane(m)).toBe('');
  });

  test('a rush clears breakable scenery while a sidestep avoids the attack',()=>{
    const {m,p,b}=launch('thornback');
    b.hit(p,1,-1);
    for(let i=0;i<160 && b.state!=='windup';i++) m.update(.05);
    expect(b.attack).toBe('charge');
    const x=b.pos.x-8*Math.sin(b.yaw), z=b.pos.z-8*Math.cos(b.yaw);
    const tree=m.dyn.section(m.col,'pine',x,m.terrain.heightAt(x,z),z,0,.6,6,.6,0x775544);
    try {
      p.pos.x+=8*Math.cos(b.yaw);
      p.pos.z-=8*Math.sin(b.yaw);
      run(m,3.5);
      expect(tree.stage).toBe(3);
      expect(p.lastHurtT).toBeLessThan(0);
    } finally {
      if(tree.col)m.col.remove(tree.col);
      m.dyn.sections.pop();
    }
  });

  test('the party can switch from defending to following between decisions without an objective',()=>{
    const {m,p}=launch('thornback');
    run(m,2.5,1/60);
    m.giveOrder('defend',p.pos.x,p.pos.z);
    run(m,.6,1/60);
    const guard=m.squad.find(s=>s.ai?.state===AIState.Defend && s.ai.thinkT>1/60)!;
    expect(guard).toBeDefined();
    m.giveOrder('follow');
    run(m,.4,1/60);
    expect(guard.ai!.state).toBe(AIState.Follow);
    expect(m.placeRally(p)).toContain('trailhead');
    expect(m.rally).toBeNull();
  });

  test('support requires participation and an abandoned contract cannot award a victory',()=>{
    const {m,p,b}=launch('frostfang');
    b.hit(p,1,-1);
    run(m,4);
    const health=b.hp;
    expect(health).toBeLessThan(b.maxHp-1);
    run(m,20);
    expect(b.hp).toBeGreaterThan(b.maxHp*.7);
    expect(m.over).toBe(false);
    m.time=m.duration-.01;
    m.update(.05);
    expect(m.winner).toBe(1-p.team);
    expect(b.harvest()).toBe(false);
  });

  test('the trailhead still supplies an isolated hunter after the normal field boxes expire',()=>{
    const {m,p}=launch('thornback');
    expect(m.ammoBoxes[0].life).toBe(m.duration);
    for (const mate of m.squad) if (mate.ai) {
      mate.state='dead';
      mate.respawnT=Infinity;
    }
    run(m,76);
    p.slot.reserve=0;
    expect(m.points().map(q=>q.label)).toContain('Trailhead supplies');
    run(m,1.8);
    expect(p.slot.reserve).toBeGreaterThan(0);
    expect(m.points()).toHaveLength(0);
    m.kill(p);
    m.deployPlayer('hq');
    expect(m.ammoBoxes).toHaveLength(1);
  });

  test('Frostfang lands on the marked spot, and its next cone slows only once',()=>{
    const {m,p,b}=launch('frostfang');
    let slows=0;
    m.ev.on('hurt',({target})=>{if(target===p && b.attack==='frost')slows++});
    b.hit(p,1,-1);
    for (let i=0;i<180 && b.state!=='recover';i++)m.update(.05);
    expect(b.attack).toBe('pounce');
    expect(b.pos.distanceTo(b.target)).toBeLessThan(.1);
    for (let i=0;i<180 && !slows;i++)m.update(.05);
    expect(p.taggedFor).toBeCloseTo(2.8);
    run(m,1.4);
    expect(slows).toBe(1);
    expect(p.classSpeed).toBeLessThan(1);
  });

  test('Stonemaw telegraphs a second quake in the final phase and airborne hunters can avoid both',()=>{
    const {m,p,b}=launch('stonemaw');
    let quakes=0, starts=0, hits=0;
    m.ev.on('beastState',({state,attack})=>{
      if(state==='windup' && attack==='quake') { starts++; p.airborne=true; }
    });
    m.ev.on('beastImpact',({attack})=>{if(attack==='quake') quakes++});
    m.ev.on('hurt',({target})=>{if(target===p && b.attack==='quake') hits++});
    b.hit(p,b.maxHp*.66,-1);
    for(let i=0;i<720 && quakes<2;i++)m.update(.05);
    run(m,1.5);
    expect(starts).toBe(2);
    expect(quakes).toBe(2);
    expect(hits).toBe(0);
  });
});
