import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import type { Game } from '../src/Game';
import { DEFAULT_LOOK } from '../src/core/Career';
import { Settings } from '../src/core/Settings';
import { ColliderWorld } from '../src/world/Colliders';
import { CampActor, Walker } from '../src/warcamp/Walker';

function fixture() {
  const game = {
    choice: { cls: 'leader' },
    career: { data: { look: DEFAULT_LOOK } },
    gr: {
      scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(75, 16/9),
      removeViewmodel() { game.gr.viewmodel = undefined; }
    },
    terrain: { heightAt: () => 4, raycast: () => Infinity },
    col: new ColliderWorld(), settings: new Settings(), audio: { step() {}, land() {} }
  } as unknown as Game;
  return {game, walker:new Walker(game)};
}

describe('Warcamp locomotion', () => {
  it('interrupts the establishing shot, walks relative to the camera and normalises diagonals', () => {
    const {game, walker:w} = fixture();
    expect(w.intro).toBe(true);
    for(let i=0;i<60;i++) w.tick(1/60,1,1,i?0:Math.PI/2,0,false,false);
    expect(w.intro).toBe(false);
    expect(w.x).toBeGreaterThan(3);
    expect(w.z-27).toBeCloseTo(w.x);
    expect(Math.hypot(w.x,w.z-27)).toBeLessThan(4.61);
    game.settings.data.invertY = true;
    const pitch = w.pitch;
    w.tick(1/60,0,0,0,.1,false,false);
    expect(w.pitch).toBeGreaterThan(pitch);
    w.dispose();
  });
  it('shortens the chase camera at a wall and cannot sprint through that wall', () => {
    const {game, walker:w} = fixture();
    game.col.addBox(0,28,8,.1,0,4,10);
    w.skip();
    for(let i=0;i<20;i++) w.tick(.1,0,-1,0,0,true,false);
    expect(w.z).toBeCloseTo(27.56);
    expect(game.gr.camera.position.z).toBeLessThan(27.9);
    expect(w.actor.soldier.speed).toBeCloseTo(0);
    w.teleport(5,2,0);
    w.tick(.1,0,0,0,0,false,true);
    expect(w.y).toBeGreaterThan(4);
    for(let i=0;i<10;i++) w.tick(.1,0,0,0,0,false,false);
    expect(w.y).toBe(4);
    expect(w.x).toBe(5);
    expect(w.z).toBe(2);
    w.dispose();
  });
  it('uses a solid crossing and stops at deep water', () => {
    const {game, walker:w} = fixture();
    game.terrain.heightAt = (_x,z) => z<26 && z>20 ? -2 : 4;
    for(let i=0;i<20;i++) w.tick(.1,0,1,0,0,false,false);
    expect(w.z).toBeGreaterThanOrEqual(26);
    game.col.addBox(0,23,2,3.5,0,3.9,4.05);
    for(let i=0;i<20;i++) w.tick(.1,0,1,0,0,false,false);
    expect(w.z).toBeLessThan(20);
    w.dispose();
  });
  it('keeps poses finite, swaps species in both lenses and frees the independent layer', () => {
    const {game,walker:w}=fixture();
    game.settings.data.reducedMotion = true;
    w.toggle();
    w.tick(.016,0,0,0,0,false,false);
    expect(w.actor.root.visible).toBe(false);
    expect(game.gr.viewmodel?.arms[0].id).toBe('fox');
    w.appearance('medic');
    w.tick(.016,0,0,0,0,false,false);
    expect(game.gr.viewmodel?.arms[0].id).toBe('rabbit');
    const other = new CampActor(game,4,'crewman');
    for (const name of ['wave','point','cheer','sit'] as const) {
      w.emote(name);
      w.tick(.1,0,0,0,0,false,false);
      other.tick(.1,w.x,w.z,0);
      expect(w.actor.root.visible).toBe(true);
      expect(game.gr.viewmodel?.root.visible).toBe(false);
      game.gr.scene.updateMatrixWorld(true);
      game.gr.scene.traverse(obj => expect(obj.matrixWorld.elements.every(Number.isFinite)).toBe(true));
    }
    expect(game.col.count).toBe(0);
    w.tick(.1,0,1,0,0,false,false);
    expect(w.actor.emoteName).toBe('idle');
    other.dispose();
    w.dispose();
    expect(game.gr.scene.children).toHaveLength(0);
    expect(game.gr.viewmodel).toBeUndefined();
  });
});
