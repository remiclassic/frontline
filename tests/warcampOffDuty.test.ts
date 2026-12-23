import { ActorBatch, ActorLayer } from '../src/render/ActorBatch';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import type { Game } from '../src/Game';
import { DEFAULT_LOOK } from '../src/core/Career';
import { Settings } from '../src/core/Settings';
import { ColliderWorld } from '../src/world/Colliders';
import { Brawl, Piano, tunes, Workout } from '../src/warcamp/OffDutyGames';
import { Walker } from '../src/warcamp/Walker';
import { TavernStage } from '../src/warcamp/TavernStage';
import { site } from '../src/warcamp/Places';
import { nearest } from '../src/warcamp/Guide';

function fixture(){
  return {
    choice:{cls:'leader'},career:{data:{look:DEFAULT_LOOK}},
    gr:{scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(75,16/9)},
    terrain:{heightAt:()=>4,raycast:()=>Infinity},col:new ColliderWorld(),
    settings:new Settings(),audio:{step(){},land(){},hiccup(){}},
  } as unknown as Game;
}

describe('Copper Acorn',()=>{
  it('remains usable at the door, the bar and the gym entrance',()=>{
    expect(nearest(17,9)).toBe(site('tavern'));
    expect(nearest(23,9)).toBe(site('tavern'));
    expect(nearest(-43,11)).toBe(site('gym'));
  });
  it('plays every request exactly once and scores only the player’s response',()=>{
    const p=new Piano();
    for(const [n,tune] of tunes.entries()){
      p.request(n);
      const demo=[];
      for(let i=0;i<150;i++){
        const key=p.tick(.05);
        if(key!==undefined)demo.push(key);
      }
      expect(demo).toEqual(tune.keys);
      expect(p.cursor).toBe(0);
      expect(p.note).toBe(-1);
      p.strike((demo[0]+1)%8);
      expect(p.misses).toBe(1);
      for(const key of demo)p.strike(key);
      expect(p.complete).toBe(true);
    }
    p.request(0);
    p.strike(0);
    expect(p.playing).toBe(false);
    p.request(-1);
    expect(p.strike(7)).toBe(7);
    expect(p.cursor).toBe(0);
  });
  it('times out, ignores extra blows and permits untimed brawling with reduced motion',()=>{
    const b=new Brawl();
    b.begin();
    for(let i=0;i<5;i++){
      expect(b.tick(2,false)).toBe(true);
      expect(b.respond(b.cue)).toBe(false);
      b.tick(1,false);
    }
    expect(b.phase).toBe('over');
    expect(b.won).toBe(false);
    b.begin();
    for(let i=0;i<5;i++){
      b.tick(30,true);
      expect(b.respond(b.cue)).toBe(true);
      expect(b.respond(b.cue)).toBe(false);
      b.tick(1,true);
    }
    expect(b.phase).toBe('over');
    expect(b.won).toBe(true);
    expect(b.biscuit).toBe(0);
  });
  it('stages the cast, brawl and musician without moving the external camera or changing the world scene',()=>{
    const game=fixture(), stage=new TavernStage(game), b=new Brawl();
    b.begin();
    for(const view of ['home','piano','bar','poker','brawl'] as const){
      for(let i=0;i<10;i++)stage.tick(.05,view,b,i%8,'Nell','Pip');
      stage.scene.updateMatrixWorld(true);
      for(const name of ['Forte','Pip','Biscuit','Tess','Nell','You']){
        const guest=stage.scene.getObjectByName(name)!;
        expect(guest.matrixWorld.elements.every(Number.isFinite)).toBe(true);
      }
    }
    expect(game.gr.scene.children).toHaveLength(0);
    expect(game.gr.camera.position.length()).toBe(0);
    stage.dispose();
    expect(stage.scene.children).toHaveLength(0);
  });
  it('reuses one company, seats the player and releases the integrated room',()=>{
    const game=fixture(),stage=new TavernStage(game,true),fight=new Brawl();
    const count=stage.scene.children.length;
    for(let i=0;i<4;i++){
      stage.visit();
      for(const view of ['home','poker','dice','blackjack','piano','bar','brawl'] as const){
        stage.tick(.05,view,fight,2,'Nell','Berry',view==='home');
        expect(stage.scene.children.length).toBe(count);
        expect(stage.camera.position.x).toBeGreaterThan(17);
        expect(stage.camera.position.x).toBeLessThan(26);
        expect(stage.scene.getObjectsByProperty('name','Pip')).toHaveLength(1);
        if(['poker','dice','blackjack'].includes(view)){
          const hero=stage.scene.getObjectByName('You')!;
          expect(hero.visible).toBe(true);
          expect(hero.position.y).toBeCloseTo(.56);
        }
      }
    }
    expect(game.gr.scene.children).toHaveLength(1);
    stage.dispose();
    expect(game.gr.scene.children).toHaveLength(0);
  });
  it('keeps every guest in the WebGL crowd through walking, camera changes and disposal',()=>{
    const game=fixture(),layer=new ActorLayer(),fight=new Brawl();
    game.gr.scene.add(layer);
    const batch=new ActorBatch(game.gr.scene,layer,10,'camp');
    const room=new TavernStage(game,true,{layer,batch});
    const guests=['Nell','Tess','Forte','Pip','Berry','Mallow','Oak','Larkspur','Fennel','Biscuit'];
    room.tick(.05,'home',fight,-1,'Nell','Pip',true);
    batch.sync();
    for(const name of guests){
      const guest=room.scene.getObjectByName(name)!;
      expect(guest.visible,name).toBe(true);
      let parts=0;
      guest.traverseVisible(o=>{if(o instanceof THREE.Mesh&&o.layers.isEnabled(5))parts++});
      expect(parts,name).toBeGreaterThan(0);
    }
    const count=batch.count;
    room.scene.visible=false;
    batch.sync();
    expect(batch.shown).toBe(0);
    room.scene.visible=true;
    for(const cls of ['support','leader'] as const){
      game.choice.cls=cls;
      room.visit();
      room.tick(.05,'dice',fight,-1,'Nell','Pip');
      batch.sync();
      expect(batch.shown).toBeGreaterThan(0);
      expect(room.scene.getObjectsByProperty('name','You')).toHaveLength(1);
    }
    expect(batch.count).toBe(count);
    room.dispose();
    expect(batch.count).toBe(0);
    batch.dispose();
    expect(layer.children).toHaveLength(0);
  });
  it('never slides a stationary walker, wobbles during a stride, clears with water and expires',()=>{
    const game=fixture(),w=new Walker(game);
    w.teleport(0,27,0);
    w.drink(true);
    for(let i=0;i<10;i++)w.tick(.05,0,0,0,0,false,false);
    expect([w.x,w.z]).toEqual([0,27]);
    expect(Math.abs(game.gr.camera.rotation.z)).toBeGreaterThan(.001);
    for(let i=0;i<5;i++)w.tick(.05,0,1,0,0,false,false);
    expect(Math.abs(w.x)).toBeGreaterThan(.03);
    w.drink(false);
    w.tick(.05,0,0,0,0,false,false);
    expect(w.tipsy).toBe(0);
    expect(game.gr.camera.rotation.z).toBeCloseTo(0);
    game.settings.data.reducedMotion=true;
    w.teleport(0,27,0);
    w.drink(true);
    for(let i=0;i<202;i++){
      w.tick(.1,0,i<5?1:0,0,0,false,false);
      expect(game.gr.camera.rotation.z).toBeCloseTo(0);
    }
    expect(w.x).toBeCloseTo(0);
    expect(w.tipsy).toBe(0);
    w.dispose();
  });
});

describe('Anaflow’s class',()=>{
  it.each([false,true])('scores a maximum of eight reps, counting misses and rest periods (fast = %s)',quick=>{
    const w=new Workout(quick);
    w.start();
    for(let i=0;i<8;i++){
      if(i===0)expect(w.tick(3)).toBe(false);
      else{
        w.tick(w.target*w.duration);
        expect(w.lift()).toBe(true);
      }
      expect(w.lift()).toBeUndefined();
      w.tick(.8);
    }
    expect(w.phase).toBe('over');
    expect(w.hits).toBe(7);
    expect(w.streak).toBe(7);
    w.start();
    expect(w.reps).toBe(0);
  });
});
