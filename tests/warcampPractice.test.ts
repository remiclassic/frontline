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
    effects:{rangeShot:vi.fn()},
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

test('Ember loaner scorches only the disc hit and awards the bonus before expiry', () => {
  const {trial,game,camera}=range();
  const aim=(x:number)=>camera.lookAt(x,5.66,-20.51);
  expect(trial.panel()).toContain('Try the Ember Sentinel');
  trial.start('free','ember');
  game.input.btnPressed[0]=true;
  aim(-42);
  expect(trial.tick(.016)).toContain('30.0 damage · Scorched');
  expect(game.effects.rangeShot.mock.lastCall?.slice(2)).toEqual([true,'rifle','ember']);
  aim(-46);
  expect(trial.tick(.7)).toContain('30.0 damage · Scorched');
  aim(-42);
  expect(trial.tick(.7)).toContain('33.6 damage · Scorch bonus');
  expect(game.effects.rangeShot.mock.lastCall?.slice(2)).toEqual([true,'rifle','bonus']);
  camera.lookAt(-42,10,-20.51);
  trial.tick(.12);
  expect(game.effects.rangeShot.mock.lastCall?.slice(2)).toEqual([false,'rifle','ember']);
  game.input.btnPressed[0]=false;
  trial.tick(3);
  game.input.btnPressed[0]=true;
  aim(-42);
  expect(trial.tick(.016)).toContain('30.0 damage · Scorched');
});

test('range focus follows the same hold and toggle aim preference as battle',()=>{
  const {trial,game,w}=range();
  const walker=w as unknown as Walker;
  trial.start('range');
  game.input.buttons[2]=true;
  trial.tick(.05);
  expect(walker.rangeZoom).toBeGreaterThan(1);
  game.input.buttons[2]=false;
  trial.tick(.05);
  expect(walker.rangeZoom).toBe(1);
  Object.assign(game.settings.data,{toggleAim:true});
  game.input.btnPressed[2]=true;trial.tick(.05);
  game.input.btnPressed[2]=false;trial.tick(.05);
  expect(walker.rangeZoom).toBeGreaterThan(1);
  game.input.btnPressed[2]=true;trial.tick(.05);
  expect(walker.rangeZoom).toBe(1);
  trial.dispose();
});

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

test('all seven trials work without gear, award no stamps and restore the previous kit',()=>{
  const {trial,game,scene,w}=range();
  for(const id of ['ember','frost','roots','mending','shock','echo','bramble']){
    expect(trial.panel()).toContain('practice:free:'+id);
    trial.start('free',id);
    trial.key('KeyK');
    game.input.btnPressed[0]=true;
    trial.tick(.05);
    if(['roots','echo','bramble'].includes(id))trial.key('Space');
    trial.tick(.8);
    if(id==='ember')trial.tick(.15);
    expect(scene.getObjectByName('Range magic')?.visible).toBe(true);
    expect(trial['book'].stamps.size).toBe(0);
    trial.stop();
    expect(scene.getObjectByName('Range magic')?.visible).toBe(false);
    expect(w.item).toBe('optic');
    expect(w.first).toBe(false);
  }
  trial.dispose();
  expect(scene.getObjectByName('Range magic')).toBeUndefined();
});

test('a moving Frost target slows independently and automatic fire preserves crystal growth',()=>{
  const {trial,camera,game,scene}=range();
  trial.start('free','frost');
  camera.lookAt(-45,7.5,-17.8);
  game.input.btnPressed[0]=true;
  expect(trial.tick(.01)).toContain('45% slower');
  const mesh=scene.getObjectByName('Range magic') as THREE.Mesh;
  const first=mesh.geometry.drawRange.count;
  trial.tick(.12);
  trial.tick(.15);
  expect(mesh.geometry.drawRange.count).toBeGreaterThan(first);
  game.input.btnPressed[0]=false;
  const moving=trial['discs'].filter(d=>d.moving);
  const before=moving.map(d=>d.phase);
  trial.tick(.5);
  expect(moving[0].phase-before[0]).toBeCloseTo(.275);
  expect(moving[1].phase-before[1]).toBeCloseTo(.5);
  trial.tick(2.5);
  expect(mesh.visible).toBe(false);
  trial.dispose();
});

test('Roots slows both sliders for four seconds and Mending restores 32 practice HP in eight',()=>{
  const {trial}=range();
  trial.start('free','roots');
  trial.key('Space');
  expect(trial.tick(2)).toContain('5 targets slowed');
  trial.key('Space');
  trial.tick(3);
  for(const d of trial['discs'].filter(d=>d.moving))expect(d.phase).toBeCloseTo(3.2);
  trial.start('free','mending');
  expect(trial.tick(.01)).toContain('68 / 100');
  trial.key('Space');
  expect(trial.tick(4)).toContain('84 / 100');
  trial.key('Space');
  expect(trial.tick(4)).toContain('100 / 100');
  trial.key('Space');
  expect(trial.tick(.25)).toContain('69 / 100');
  trial.dispose();
});

test('Shock marks the struck disc for four seconds, including across a refresh',()=>{
  const {trial,game,scene}=range();
  trial.start('free','shock');
  game.input.btnPressed[0]=true;
  expect(trial.tick(.01)).toContain('4.0s');
  trial.tick(1);
  game.input.btnPressed[0]=false;
  expect(trial.tick(3)).toContain('1.0s');
  expect(scene.getObjectByName('Range magic')?.visible).toBe(true);
  trial.tick(1);
  expect(scene.getObjectByName('Range magic')?.visible).toBe(false);
  trial.dispose();
});

test('Echo reveals five shootable contacts for six seconds and hides them again',()=>{
  const {trial,game}=range();
  trial.start('free','echo');
  const visible=()=>trial['discs'].filter(d=>d.face.visible).length;
  expect(visible()).toBe(0);
  game.input.btnPressed[0]=true;
  trial.tick(.1);
  expect(trial['hits']).toBe(0);
  trial.key('Space');
  expect(trial.tick(.3)).toContain('5 contacts');
  expect(visible()).toBe(5);
  expect(trial['hits']).toBe(1);
  trial.tick(5.8);
  expect(visible()).toBe(0);
  trial.stop();
  expect(visible()).toBe(5);
  trial.dispose();
});

test('Bramble Ward blocks three hits, resets after breaking and times out when untouched',()=>{
  const {trial,game}=range();
  trial.start('free','bramble');
  trial.key('Space');
  expect(trial.tick(.1)).toContain('24 / 24');
  game.input.btnPressed[0]=true;
  expect(trial.tick(.2)).toContain('16 / 24');
  trial.key('Space');
  expect(trial.tick(.2)).toContain('8 / 24');
  expect(trial.tick(.2)).toContain('Ward broken');
  game.input.btnPressed[0]=false;
  trial.key('Space');
  expect(trial.tick(.1)).toContain('24 / 24');
  expect(trial.tick(7)).toContain('Ward expired');
  trial.dispose();
});
import { fieldSpells } from '../src/render/SpellEffects';

test.each(Object.entries(fieldSpells))('%s loaner casts, expires and can be retried', (id,spell)=>{
  const {trial,game}=range();
  trial.start('free',id);
  expect(trial.tick(.2)).toContain(spell.hint);
  trial.key('Space');
  trial.tick(.3);
  expect(trial['art']!['ink'].count).toBeGreaterThan(0);
  expect(trial.tick(spell.duration)).toContain(spell.hint);
  game.settings.data.reducedMotion=true;
  trial.key('Space');
  trial.tick(.2);
  expect(trial['art']!['ink'].count).toBeGreaterThan(0);
  trial.dispose();
});

test('firing breaks Veil and a barricade absorbs half of six practice hits',()=>{
  const {trial,game}=range();
  trial.start('free','veil');
  trial.key('Space');
  trial.tick(.2);
  expect(trial['discs'][1].face.visible).toBe(false);
  game.input.btnPressed[0]=true;
  trial.tick(.2);
  expect(trial['discs'][1].face.visible).toBe(true);
  trial.stop();
  trial.start('free','bulwark');
  trial.key('Space');
  for(let i=1;i<=6;i++){
    trial.tick(.2);
    expect(trial['shield']).toBe(60-10*i);
  }
  trial.dispose();
});
