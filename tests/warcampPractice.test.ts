import { expect, test, vi, afterEach, beforeEach } from 'vitest';
import * as THREE from 'three/webgpu';
import type { Game } from '../src/Game';
import type { Walker } from '../src/warcamp/Walker';
import { Practice } from '../src/warcamp/Practice';

beforeEach(() => {
  vi.stubGlobal('document',{
    createElement: () => ({style:{}, dataset:{}, classList:{contains:()=>false}, querySelectorAll:()=>[], append:vi.fn(), remove:vi.fn()}),
    body:{append:vi.fn()},
  });
  const saves = new Map<string,string>();
  vi.stubGlobal('localStorage',{
    getItem:(k:string) => saves.get(k) ?? null,
    setItem:(k:string,v:string) => saves.set(k,v),
  });
});
afterEach(() => vi.unstubAllGlobals());

function range() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  camera.position.set(-42,5.62,-7);
  const game = { settings:{data:{reducedMotion:false}},
    gr:{camera,scene},
    choice:{cls:'rifleman'},
    input:{buttons:[false],btnPressed:[false]},
    audio:{shot:vi.fn(),play:vi.fn(),hit:vi.fn(),award:vi.fn(),switchWeapon:vi.fn()},
  };
  const w = {
    x:0,z:0,yaw:0,first:false,item:'optic',
    teleport(x:number,z:number,yaw:number) { Object.assign(this,{x,z,yaw}); },
    poseFirst(first:boolean) { this.first = first; },
  };
  const trial = new Practice(game as unknown as Game, w as unknown as Walker);
  return {game,trial,w,scene,camera};
}

test('only live discs score and equipment preferences survive a target trial', () => {
  const {trial,game,w,scene,camera} = range();
  trial.start('range');
  expect(trial.aiming && w.first).toBe(true);
  expect(trial.tick(1)).toContain('Click to start');
  game.input.btnPressed[0] = true;
  expect(trial.tick(.1)).toContain('15 pts');
  expect(trial.tick(.25)).toContain('15 pts');
  trial.key('KeyR');
  expect(w.item).not.toBe('rifle');
  trial.key('Digit1');
  expect(w.item).toBe('rifle');
  camera.lookAt(-45 + 2.14*Math.sin(.25*1.45),7.5,-27.27);
  expect(trial.tick(.25)).toContain('40 pts');
  expect(trial.tick(30)).toContain('2/3 hits');
  expect(trial.tick(4)).toBe('');
  expect(trial.active || w.first).toBe(false);
  expect(w.item).toBe('optic');
  trial.dispose();
  expect(scene.children).toHaveLength(0);
  expect(range().trial.panel()).toContain('Best 40 pts');
});

test('the slalom requires gates in order, records a time and returns to the station', () => {
  const {trial,w} = range();
  trial.start('race');
  const visit = (x:number,z:number) => { w.x=x; w.z=z; return trial.tick(1); };
  expect(visit(-47,-18)).toContain('Gate 1/9');
  expect(visit(-42,-13)).toContain('Gate 2/9');
  for (const [x,z] of [[-47,-18],[-42,-23],[-46,-29],[-39,-31],[-36.5,-25],[-39,-19],[-36.5,-14]]) visit(x,z);
  expect(visit(-42,-10)).toContain('Personal best');
  trial.tick(4);
  expect(w.z).toBe(-7);
  expect(range().trial.panel()).toContain('Best 9.00 s');
});

test('aborting or leaving practice cannot submit a record', () => {
  const {trial,w,game} = range();
  trial.start('range');
  game.input.btnPressed[0] = true;
  trial.tick(.05);
  trial.key('Escape');
  expect(trial.active || w.first).toBe(false);
  expect(trial.panel()).toContain('Best 0 pts');
  trial.start('race');
  w.z=0;
  expect(trial.tick(.05)).toContain('Left');
  expect(trial.active).toBe(false);
  expect(game.audio.award).not.toHaveBeenCalled();
});
