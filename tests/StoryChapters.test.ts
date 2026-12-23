import { expect, test } from 'vitest';
import { DIFFICULTY_IDS } from '../src/config';
import { storyChapters, storyPhases, type StoryPhase } from '../src/core/StoryChapters';
import { chapterIds, reportIds } from '../src/core/StorySave';
import { MAP_IDS, MAPS } from '../src/world/maps';
import { pickLayer } from '../src/world/Layers';
import { maritime, pearlSound } from '../src/sim/Journey';
import { Match } from '../src/sim/Match';
import { checkAgainstMap, validateScenario } from '../src/sim/Scenario';
import { run, sane, seed, world } from './harness';

test('story covers each battlefield with a valid deployment at each difficulty',()=>{
  expect(storyChapters.map(c=>c.id)).toEqual([...chapterIds,...reportIds]);
  expect(storyChapters.map(c=>c.map).sort()).toEqual([...MAP_IDS].sort());
  for(const c of storyChapters)for(const difficulty of DIFFICULTY_IDS){
    const phases=storyPhases(c.id,{},difficulty);
    expect(phases).toHaveLength(c.id==='08'||c.id==='D02'?2:1);
    for(const {battle,scenario,hunt,frontier,objective} of phases){
      const map=MAPS[c.map];
      expect(battle.map).toBe(c.map);
      expect(battle.difficulty).toBe(difficulty);
      expect(map.modes,c.id).toContain(battle.mode);
      expect(pickLayer(map,battle.layer,battle.mode).id,c.id).toBe(battle.layer||'standard');
      expect(objective.length).toBeGreaterThan(20);
      expect([scenario,hunt,frontier].filter(Boolean).length).toBeLessThanOrEqual(1);
    }
  }
});

test('orders change later battles without changing a previous deployment',()=>{
  for(const id of ['06','10','13','15','16']){
    const one=storyPhases(id,{train:'millwrights',repair:'mast',seal:'public'},'normal')[0];
    const two=storyPhases(id,{train:'printers',repair:'span',seal:'council'},'normal')[0];
    expect(one.objective).not.toBe(two.objective);
    expect([one.battle,one.scenario]).not.toEqual([two.battle,two.scenario]);
  }
  const first=storyPhases('04',{},'normal')[0];
  first.scenario!.goals[0].text='changed';
  first.battle.weather='fog';
  const second=storyPhases('04',{},'normal')[0];
  expect(second.scenario!.goals[0].text).not.toBe('changed');
  expect(second.battle.weather).not.toBe('fog');
  // Staging and special actions are reserved for authored missions.
  const imported=validateScenario(first.scenario).sc!;
  expect(imported.openingRide).toBeUndefined();
  expect(imported.squads[1][0].opening).toBeUndefined();
  expect(imported.goals.some(g=>g.kind==='checkin'||g.kind==='outpost')).toBe(false);
});

// Rotate two disposable slots rather than keeping 28 full field meshes in the harness.
let slot=0;
function deploy(phase:StoryPhase){
  const {battle,scenario,frontier,hunt}=phase;
  const def=MAPS[battle.map];
  const w=world('bell-'+(slot++%2),maritime(scenario)?pearlSound(def):def,true);
  const m=new Match(w.terrain,w.col,w.nav,{battle,scenario,playerClass:'leader',playerTeam:0,
    training:false,hunt:hunt?.id,frontier},w.builder.vehicleSpawns,w.builder.dyn);
  expect(m.deployPlayer('hq')).toBe(true);
  return m;
}

for(const c of storyChapters)test('deploy '+c.id+' · '+c.title,()=>{
  seed(43);
  for(const phase of storyPhases(c.id,{},'normal')){
    const m=deploy(phase);
    try {
      const sc=phase.scenario;
      expect(m.battle.mode).toBe(phase.battle.mode);
      expect(m.playerSummary().spawnCount).toBe(1);
      if(sc?.openingRide){
        const ride=m.player.vehicle!;
        expect(ride).toBeTruthy();
        expect([ride.type,ride.variant]).toContain(sc.openingRide);
        expect(ride.reserved).toBe(true);
        if(ride.spec.move==='air')expect(m.nav.isBlocked(ride.pos.x,ride.pos.z)).toBe(false);
      }
      if(sc){
        expect(m.scenario?.verdict()).toBeNull();
        expect(checkAgainstMap(sc,m.objectives.map(o=>o.def.id))).toEqual([]);
      }
      if(phase.hunt)expect(m.hunt?.id).toBe(phase.hunt.id);
      if(phase.frontier)expect(m.frontier?.order.mode).toBe(phase.frontier.mode);
      if(c.id==='03')expect(m.drop?.launch()).toBe(true);
      if(c.id==='16')expect(m.colossus).toBeTruthy();
      if(c.id==='D08')expect(m.scenario?.journey?.carrier).toBe(true);
      if(c.id==='D09')expect(m.survival?.waves).toBe(4);
      if(m.convoy)expect(m.convoy.total).toBeGreaterThan(100);
      run(m,.5);
      expect(m.over).toBe(false);
      expect(sane(m)).toBe('');
      if(c.id==='01'){
        run(m,1.5);
        expect(m.squadMembers(1,0).every(s=>s.spawnCount===1&&s.pos.x < -120)).toBe(true);
        expect(m.squadMembers(1,1).every(s=>!s.spawnCount)).toBe(true);
      }
      if(c.id==='13'){
        const van=m.vehicles.find(v=>v.type==='medic' && v.team===0 && v.requested)!;
        expect(van.mob).toBe(0);
        expect(m.scenario!.marker()?.label).toBe('Restore the Haven');
        const o=m.objectives.find(q=>q.def.id==='D')!;
        o.owner=0;
        m.player.pos.set(o.def.x,m.terrain.heightAt(o.def.x,o.def.z),o.def.z);
        m.scenario!.tick(.1);
        expect(m.scenario!.goals[1].done).toBe(false);
        van.hp=van.spec.hp;
        van.mob=1;
        m.scenario!.tick(.1);
        expect(m.scenario!.verdict()?.winner).toBe(0);
      }
      if(sc?.openingRide==='train'||sc?.openingRide==='boat'){
        const v=m.player.vehicle!;
        v.throttle=1;
        run(m,v.railLength?24:6);
        expect(m.scenario!.goals[0].done).toBe(true);
      }
      if(sc?.openingRide==='heli'){
        const v=m.player.vehicle!;
        v.lift=1;
        run(m,4);
        expect(v.alt).toBeGreaterThan(12);
      }
      if(c.id==='D12'){
        expect(m.duration).toBe(Infinity);
        m.exitVehicle(m.player);
        for(const id of ['A','D','F']){
          const o=m.objectives.find(q=>q.def.id===id)!;
          m.player.pos.set(o.def.x,m.terrain.heightAt(o.def.x,o.def.z),o.def.z);
          m.scenario!.tick(.1);
        }
        expect(m.scenario!.verdict()).toBeNull();
        run(m,18);
        expect(m.winner).toBe(0);
      }
    } finally {m.disposeBattleObjects();}
  }
},30000);
