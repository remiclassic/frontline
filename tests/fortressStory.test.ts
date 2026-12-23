import { expect, test } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import { Settings } from '../src/core/Settings';
import type { Input } from '../src/core/Input';
import { storyPhases } from '../src/core/StoryChapters';
import { PlayerController } from '../src/player/PlayerController';
import { Match } from '../src/sim/Match';
import { world, match, seed } from './harness';

test.each(['gate','seal','stone'])('Bell Day requires a real opening and a visit to B via the %s', route=>{
  seed(19);
  const w=world('oakheart'),{scenario,battle}=storyPhases('01',{},'normal')[0];
  const m=new Match(w.terrain,w.col,w.nav,{battle,scenario,playerClass:'leader',playerTeam:0,training:false},
    w.builder.vehicleSpawns,w.builder.dyn);
  try {
    const {gate,walls}=m.curtains.lines[0],sc=m.scenario!;
    const part=route==='gate'?gate:walls.find(q=>q.stage===(route==='seal'?2:0))!;
    const [village,grounds]=m.objectives;
    const keys=new Set<string>();
    const input={active:true,buttons:[],btnPressed:[],mouseDX:0,mouseDY:0,moveX:0,moveY:0,
      hit:()=>false,down:(k:string)=>keys.has(k)};
    const pc=new PlayerController(m,input as unknown as Input,new Settings(),new PerspectiveCamera());
    expect(m.deployPlayer('hq')).toBe(true);
    const stand=({x,z}:{x:number;z:number})=>m.player.pos.set(x,m.terrain.heightAt(x,z),z);
    village.owner=0;
    stand(village.def);
    expect(sc.hudGoals(0)[0]).toContain('Outer Village');
    sc.tick(25);
    expect(sc.goals[0].done).toBe(true);
    expect(sc.hudGoals(0)[0]).toContain('Breach');
    stand(grounds.def);
    sc.tick(.1);
    expect(sc.verdict()).toBeNull();
    stand({x:part.x-2.6,z:part.z});
    pc.yaw=-Math.PI/2;
    const advance=(frames:number)=>{for(let i=0;i<frames;i++){pc.update(.05);m.time+=.05;}};
    advance(1);
    expect(pc.prompt).toContain('Breach');
    keys.add('KeyE');
    advance(10);
    keys.clear();
    advance(1);
    expect(part.stage).toBe(part.initial??0);
    keys.add('KeyE');
    advance(10);
    expect(part.stage).toBe(part.initial??0);
    advance(route==='seal'?6:route==='gate'?45:70);
    expect(part.stage).toBe(3);
    expect(sc.hudGoals(0)[0]).toContain('Enter Castle Grounds B');
    expect(m.dyn.bridges[0].down).toBe(route==='gate');
    sc.tick(.1);
    expect(sc.verdict()).toBeNull();
    keys.clear();keys.add('KeyW');
    advance(30);
    expect(m.player.pos.x).toBeGreaterThan(gate.x+1);
    stand(grounds.def);
    sc.tick(.1);
    expect(sc.verdict()?.winner).toBe(0);
  } finally {m.disposeBattleObjects();}
});

test('disabling destruction still lowers each bridge in banner order',()=>{
  const m=match(world('kingsfall'),{mode:'siege',layer:'signature',destruction:false});
  try {
    for (const [i,deck] of m.dyn.bridges.entries()) {
      expect(deck.down).toBe(false);
      const obj=m.objectives[i];
      obj.owner=0;
      m.ev.emit('capture',{team:0,obj,prev:1});
      expect(deck.down).toBe(true);
      expect(deck.gate!.raised).toBe(true);
    }
  } finally {m.disposeBattleObjects();}
});
